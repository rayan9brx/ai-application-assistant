import { Component, DestroyRef, ElementRef, HostListener, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { CvApi, CvSummary } from '../../core/cv-api';
import { I18n, LocalizePath } from '../../core/i18n';
import { CvFlow, JobTailoring, MAX_FILE_BYTES } from '../../core/cv-flow';
import { CvTemplateId } from '../../core/cv-templates';
import { Navigation } from '../../core/navigation';
import { JOB_LINK, PromptRouter } from '../../core/prompt-router';
import { ScoreTone, scoreTone } from '../../core/score-tone';
import { TailorStructure, applyTailoring, tailorStructure } from '../../core/tailor-structure';
import { UsageStore } from '../../core/usage-store';
import { CvSheet } from '../../shared/cv-sheet';
import { ScoreRing } from '../../shared/score-ring';

type Step = 'input' | 'working' | 'review' | 'saved';
type Decision = 'pending' | 'accepted' | 'rejected';
type Section = JobTailoring['changes'][number]['section'];

const UPLOAD = 'upload';
const MIN_JOB = 50;
const PROGRESS = ['tailor.work.reading', 'tailor.work.matching', 'tailor.work.rewriting'];
/** Tailored CVs always use the Classic template: preview, saved CV and PDF. */
const PREVIEW_TEMPLATE: CvTemplateId = 'classic';
const labelled = (labels: string) => new RegExp(`^(?:${labels})\\s*[:\\-–—]\\s*(.{2,120})$`, 'i');
const TITLE_LINE = labelled('job title|title|position|role|stelle|jobtitel');
const COMPANY_LINE = labelled('company|employer|organisation|organization|unternehmen|arbeitgeber');
const COMPANY_IN_TEXT = /\b(?:at|join|bei)\s+([A-Z][\w&.'’-]*(?:\s+[A-Z][\w&.'’-]*){0,3})/;

/** A best guess at the company and job title from a pasted ad; empty strings when unsure. */
export function detectJob(text: string): { company: string; jobTitle: string } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 20);
  let jobTitle = '';
  let company = '';
  for (const line of lines) {
    jobTitle ||= line.match(TITLE_LINE)?.[1] ?? '';
    company ||= line.match(COMPANY_LINE)?.[1] ?? '';
  }
  // Ads usually open with the job title: a short line that isn't a sentence or a link.
  jobTitle ||= lines.find((l) => l.length <= 80 && !/[.:!?]$/.test(l) && !/https?:|www\./i.test(l)) ?? '';
  company ||= text.slice(0, 3000).match(COMPANY_IN_TEXT)?.[1] ?? '';
  const clip = (v: string, max: number) => v.trim().replace(/[,.;]+$/, '').slice(0, max);
  return { company: clip(company, 120), jobTitle: clip(jobTitle, 160) };
}

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'title', label: 'tailor.groups.title' },
  { id: 'summary', label: 'tailor.groups.summary' },
  { id: 'bullets', label: 'tailor.groups.bullets' },
  { id: 'skills', label: 'tailor.groups.skills' },
];

/**
 * /tailor, in 3 steps: 1 paste a job ad (and pick the base CV) → 2 review the AI's changes one by
 * one next to a live Classic preview → 3 done: the result is saved as a new CV (the base CV is never
 * changed). The AI may only rephrase, reorder and emphasize; missing requirements are listed, never added.
 */
@Component({
  selector: 'app-tailor-page',
  imports: [CvSheet, LocalizePath, ScoreRing, TranslocoPipe],
  templateUrl: './tailor-page.html',
  styleUrl: './tailor-page.scss',
})
export class TailorPage {
  private readonly i18n = inject(I18n);
  private readonly transloco = inject(TranslocoService);
  private readonly api = inject(CvApi);
  private readonly flow = inject(CvFlow);
  private readonly navigation = inject(Navigation);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  readonly usage = inject(UsageStore);
  /** ?cv=<id> (the builder's "Create tailored version") preselects that CV. */
  readonly cv = input<string>();

  readonly upload = UPLOAD;
  readonly minJob = MIN_JOB;
  readonly step = signal<Step>('input');
  readonly progress = signal(0);
  readonly progressSteps = PROGRESS;
  readonly previewTemplate = PREVIEW_TEMPLATE;
  /** Stepper: 1 Job ad (also while working), 2 Review, 3 Done. */
  readonly stepNumber = computed(() => ({ input: 1, working: 1, review: 2, saved: 3 })[this.step()]);
  readonly error = signal('');

  // Step 1
  readonly cvs = signal<CvSummary[] | null>(null);
  readonly baseId = signal('');
  readonly file = signal<File | null>(null);
  readonly fileError = signal('');
  readonly dragging = signal(false);
  readonly hasBase = computed(() => (this.baseId() === UPLOAD ? !!this.file() : !!this.baseId()));
  readonly jobMode = signal<'text' | 'link'>('text');
  readonly jobText = signal('');
  readonly jobLink = signal('');
  readonly fetching = signal(false);
  readonly linkNote = signal('');
  readonly company = signal('');
  readonly jobTitle = signal('');
  /** Set once the user edits a chip, so detection from the text no longer overwrites it. */
  private readonly edited = { company: false, jobTitle: false };
  readonly editing = signal<'company' | 'jobTitle' | null>(null);
  readonly cvMenuOpen = signal(false);
  readonly selectedCv = computed(() => this.cvs()?.find((c) => c.id === this.baseId()) ?? null);
  readonly canTailor = computed(
    () =>
      this.jobText().trim().length >= MIN_JOB &&
      this.hasBase() &&
      this.usage.aiUsesLeft() !== 0,
  );
  /** Why the button is disabled, shown under it. */
  readonly blockedHint = computed(() => {
    const length = this.jobText().trim().length;
    if (!length) return 'tailor.blocked.paste';
    if (length < MIN_JOB) return 'tailor.blocked.more';
    if (!this.hasBase()) return 'tailor.blocked.cv';
    return '';
  });

  // Step 2

  /** Back to the job ad; the text, chips and CV stay as they were. */
  back(): void {
    this.error.set('');
    this.step.set('input');
    scrollTo({ top: 0 });
  }
  readonly result = signal<JobTailoring | null>(null);
  readonly baseText = signal('');
  readonly decisions = signal<Decision[]>([]);
  /** The base text with every accepted change applied; conflicts are changes whose line is gone. */
  /** The base CV's structure sent to the AI; its changes go into exactly their own lines. */
  readonly structure = signal<TailorStructure | null>(null);
  readonly applied = computed(() => {
    let text = this.baseText();
    const conflicts = new Set<number>();
    const decisions = this.decisions();
    const changes = this.result()?.changes ?? [];
    const structure = this.structure();
    if (structure && changes.length && changes.every((c) => c.path)) {
      return { text: applyTailoring(text, structure, changes.filter((_, i) => decisions[i] === 'accepted')), conflicts };
    }
    changes.forEach((change, i) => {
      if (decisions[i] !== 'accepted') return;
      const at = text.indexOf(change.original);
      if (at < 0) conflicts.add(i);
      else text = text.slice(0, at) + change.replacement + text.slice(at + change.original.length);
    });
    return { text, conflicts };
  });
  readonly groups = computed(() => {
    const changes = this.result()?.changes ?? [];
    return SECTIONS.map((s) => ({
      ...s,
      items: changes.map((change, index) => ({ change, index })).filter((c) => c.change.section === s.id),
    })).filter((g) => g.items.length);
  });
  readonly acceptedCount = computed(
    () => this.decisions().filter((d, i) => d === 'accepted' && !this.applied().conflicts.has(i)).length,
  );
  readonly pendingCount = computed(() => this.decisions().filter((d) => d === 'pending').length);
  /** The AI's estimate, in proportion to the changes accepted so far. */
  readonly matchNow = computed(() => {
    const r = this.result();
    if (!r) return 0;
    const total = r.changes.length;
    return total ? Math.round(r.matchBefore + ((r.matchAfter - r.matchBefore) * this.acceptedCount()) / total) : r.matchBefore;
  });
  /** Job keywords that an accepted change brings into a line where they weren't before. */
  readonly keywords = computed(() => {
    const r = this.result();
    if (!r) return { added: [], matched: [], missing: [] };
    const decisions = this.decisions();
    const lower = (s: string) => s.toLowerCase();
    const added = r.matchedKeywords.filter((k) =>
      r.changes.some(
        (c, i) =>
          decisions[i] === 'accepted' && lower(c.replacement).includes(lower(k)) && !lower(c.original).includes(lower(k)),
      ),
    );
    return { added, matched: r.matchedKeywords.filter((k) => !added.includes(k)), missing: r.missingKeywords };
  });

  // Step 3
  readonly saveTitle = computed(() => {
    // "CV – Position, Company"
    const name = [this.jobTitle().trim(), this.company().trim()].filter(Boolean).join(", ");
    return (name ? this.transloco.translate('tailor.titleNamed', { name }) : this.transloco.translate('tailor.titleDefault')).slice(0, 200);
  });
  readonly saving = signal(false);
  readonly savedId = signal<string | null>(null);
  readonly downloading = signal(false);

  constructor() {
    void this.usage.refresh();
    const timer = setInterval(() => {
      if (this.step() === 'working') this.progress.update((p) => p + 1);
    }, 4000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));

    this.api.list().then(
      (cvs) => this.cvs.set([...cvs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))),
      () => this.cvs.set([]),
    );
    // Preselect ?cv=, else the most recently edited CV.
    effect(() => {
      const cvs = this.cvs();
      const wanted = this.cv();
      if (!cvs) return;
      untracked(() => {
        if (this.baseId() === UPLOAD && this.file()) return;
        const pick = cvs.find((c) => c.id === wanted) ?? cvs[0];
        this.baseId.set(pick ? pick.id : '');
      });
    });
    // A file chosen on /check ("Tailor your CV to it"): use it as the base CV.
    const handedOff = this.flow.takeHandOff();
    if (handedOff) {
      this.file.set(handedOff);
      this.baseId.set(UPLOAD);
    }
    this.applyPrompt();

    // Company and job title detected from the pasted text, unless the user edited them.
    effect(() => {
      const detected = detectJob(this.jobText());
      untracked(() => {
        if (!this.edited.company) this.company.set(detected.company);
        if (!this.edited.jobTitle) this.jobTitle.set(detected.jobTitle);
      });
    });
  }

  /** A request from the smart prompt box: a link is read, a pasted ad fills the field, a file is the base CV. */
  private applyPrompt(): void {
    const intent = inject(PromptRouter).take();
    if (!intent) return;
    if (intent.file) {
      this.baseId.set(UPLOAD);
      this.file.set(intent.file);
    }
    const link = intent.text.match(JOB_LINK)?.[0];
    if (link) {
      this.jobMode.set('link');
      this.jobLink.set(link);
      void this.loadLink();
    } else if (intent.text.length >= MIN_JOB) {
      this.jobText.set(intent.text);
    }
  }

  // Step 1

  setBase(value: string): void {
    this.baseId.set(value);
    this.error.set('');
    this.cvMenuOpen.set(false);
  }

  /** Saves an edited chip; an empty value removes it. */
  setChip(field: 'company' | 'jobTitle', value: string): void {
    if (this.editing() !== field) return;
    this.edited[field] = true;
    (field === 'company' ? this.company : this.jobTitle).set(value.trim().slice(0, field === 'company' ? 120 : 160));
    this.editing.set(null);
  }

  editChip(field: 'company' | 'jobTitle'): void {
    this.editing.set(field);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('.chip-input')?.select());
  }

  @HostListener('document:click', ['$event'])
  outsideClick(event: MouseEvent): void {
    if (this.cvMenuOpen() && !(event.target as Element).closest?.('.cv-picker')) this.cvMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  closeMenu(): void {
    if (!this.cvMenuOpen()) return;
    this.cvMenuOpen.set(false);
    this.host.nativeElement.querySelector<HTMLButtonElement>('.cv-trigger')?.focus();
  }

  pickFile(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (file) this.useFile(file);
  }

  dragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  drop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.useFile(file);
  }

  /** Checks the file, shows it as the first card and selects it. */
  private useFile(file: File): void {
    if (!/\.(pdf|docx)$/i.test(file.name)) {
      this.fileError.set(this.transloco.translate('errors.notPdfOrWord', { name: file.name }));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      this.fileError.set(this.transloco.translate('errors.over5mb', { name: file.name }));
      return;
    }
    this.fileError.set('');
    this.file.set(file);
    this.setBase(UPLOAD);
  }

  /** "2h ago", "3 days ago"… */
  ago(value: string): string {
    const seconds = Math.round((Date.parse(value) - Date.now()) / 1000);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
      ['year', 31536000],
      ['month', 2592000],
      ['week', 604800],
      ['day', 86400],
      ['hour', 3600],
      ['minute', 60],
    ];
    const format = new Intl.RelativeTimeFormat(this.i18n.lang(), { numeric: 'auto', style: 'short' });
    for (const [unit, size] of units) {
      if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
    }
    return this.transloco.translate('time.justNow');
  }

  /** Reads the ad behind the link into the text field; on failure asks to paste the text. */
  async loadLink(): Promise<void> {
    const link = this.jobLink().trim();
    if (!link || this.fetching()) return;
    this.fetching.set(true);
    this.linkNote.set('');
    try {
      const ad = await this.flow.jobAd(link);
      this.jobText.set(ad.text);
      // After the detection effect has run for the new text, so these win.
      setTimeout(() => {
        if (!this.edited.company && ad.company) this.company.set(ad.company);
        if (!this.edited.jobTitle && ad.jobTitle) this.jobTitle.set(ad.jobTitle);
      });
      this.linkNote.set('tailor.loadedLink');
    } catch (error) {
      this.linkNote.set(
        CvFlow.message(error, 'tailor.errors.link'),
      );
    } finally {
      this.fetching.set(false);
      this.jobMode.set('text');
    }
  }

  /** Loading steps tick off every few seconds; the last one stays in progress until the result is in. */
  progressState(i: number): 'done' | 'current' | 'todo' {
    const at = Math.min(this.progress(), PROGRESS.length - 1);
    return i < at ? 'done' : i === at ? 'current' : 'todo';
  }

  async tailor(): Promise<void> {
    if (!this.canTailor() || this.step() === 'working') return;
    this.error.set('');
    this.progress.set(0);
    this.step.set('working');
    scrollTo({ top: 0 });
    try {
      const text = await this.loadBase();
      const structure = tailorStructure(text);
      const result = await this.flow.tailorJob(text, this.jobText().trim(), structure.cv);
      this.baseText.set(text);
      this.structure.set(structure);
      if (!this.company().trim()) this.company.set(result.company);
      if (!this.jobTitle().trim()) this.jobTitle.set(result.jobTitle);
      this.result.set(result);
      this.decisions.set(result.changes.map(() => 'pending'));
      this.step.set('review');
      scrollTo({ top: 0 });
    } catch (error) {
      this.error.set(CvFlow.message(error, 'errors.tailorFailed'));
      this.step.set('input');
    } finally {
      void this.usage.refresh();
    }
  }

  private async loadBase(): Promise<string> {
    const file = this.file();
    if (this.baseId() === UPLOAD && file) return this.flow.extract(file);
    const saved = await this.api.get(this.baseId());
    return saved.content.text;
  }

  // Step 2

  decide(index: number, decision: Decision): void {
    this.decisions.update((all) => all.map((d, i) => (i === index ? decision : d)));
  }

  acceptAll(): void {
    this.decisions.update((all) => all.map((d) => (d === 'rejected' ? d : 'accepted')));
  }

  sectionLabel(section: Section): string {
    return SECTIONS.find((s) => s.id === section)?.label ?? section;
  }

  tone(score: number): ScoreTone {
    return scoreTone(score);
  }

  // Step 3

  /** Saves the tailored text as a new CV with the job ad; the base CV stays as it was. */
  async save(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      const saved = await this.api.create({
        title: this.saveTitle(),
        content: { text: this.applied().text },
        jobDescription: this.jobText().trim().slice(0, 15000),
        template: PREVIEW_TEMPLATE,
        tailoring: {
          company: this.company().trim().slice(0, 120) || null,
          jobTitle: this.jobTitle().trim().slice(0, 160) || null,
          matchScore: this.matchNow(),
        },
        job: {
          location: this.result()?.location || null,
          workMode: this.result()?.workMode || null,
          jobType: this.result()?.jobType || null,
          jobUrl: /^https?:\/\//i.test(this.jobLink().trim()) ? this.jobLink().trim().slice(0, 1000) : null,
        },
      });
      this.savedId.set(saved.id);
      this.step.set('saved');
      scrollTo({ top: 0 });
    } catch (error) {
      this.error.set(CvFlow.message(error, 'tailor.errors.save'));
    } finally {
      this.saving.set(false);
    }
  }

  openBuilder(): void {
    const id = this.savedId();
    if (id) void this.navigation.go(`/builder/${id}`);
  }

  async download(): Promise<void> {
    if (this.downloading()) return;
    this.downloading.set(true);
    this.error.set('');
    try {
      await this.flow.exportPdf(this.applied().text, PREVIEW_TEMPLATE);
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.downloading.set(false);
    }
  }

  startOver(): void {
    this.result.set(null);
    this.decisions.set([]);
    this.savedId.set(null);
    this.jobText.set('');
    this.jobLink.set('');
    this.company.set('');
    this.jobTitle.set('');
    this.edited.company = false;
    this.edited.jobTitle = false;
    this.editing.set(null);
    this.linkNote.set('');
    this.error.set('');
    this.step.set('input');
    scrollTo({ top: 0 });
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
  }
}
