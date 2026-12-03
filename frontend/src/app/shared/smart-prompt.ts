import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { MAX_FILE_BYTES } from '../core/cv-flow';
import { PromptRouter } from '../core/prompt-router';

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** The first one is the main use: it shows first and every other turn. */
const EXAMPLES = [0, 1, 2, 3].map((i) => `smartPrompt.examples.${i}`);

const CHIPS = [
  { label: 'smartPrompt.chips.tailor.label', text: 'smartPrompt.chips.tailor.text' },
  { label: 'smartPrompt.chips.score.label', text: 'smartPrompt.chips.score.text' },
  { label: 'smartPrompt.chips.fix.label', text: 'smartPrompt.chips.fix.text' },
  { label: 'smartPrompt.chips.build.label', text: 'smartPrompt.chips.build.text' },
];

/**
 * "What do you want to do?" box: a request in plain words (and optionally a CV file) is routed
 * by keywords to the checker, the job tailoring, the builder's analyzer or a new CV.
 */
@Component({
  selector: 'app-smart-prompt',
  imports: [TranslocoPipe],
  templateUrl: './smart-prompt.html',
  styleUrl: './smart-prompt.scss',
})
export class SmartPrompt {
  private readonly transloco = inject(TranslocoService);
  readonly t = (key: string) => this.transloco.translate(key);
  private readonly router = inject(PromptRouter);
  private readonly box = viewChild.required<ElementRef<HTMLTextAreaElement>>('box');
  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');

  readonly chips = CHIPS;
  readonly accept = `.pdf,.docx,application/pdf,${DOCX}`;
  readonly text = signal('');
  readonly file = signal<File | null>(null);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly dragging = signal(false);
  readonly example = signal(0);

  constructor() {
    const reduced = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = setInterval(() => this.example.update((i) => (i + 1) % EXAMPLES.length), reduced ? 6000 : 3200);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  readonly examples = EXAMPLES;

  input(event: Event): void {
    this.text.set((event.target as HTMLTextAreaElement).value);
  }

  /** Enter sends; Shift+Enter adds a line. */
  keydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void this.go();
    }
  }

  useChip(text: string): void {
    this.text.set(text);
    const box = this.box().nativeElement;
    box.value = text;
    box.focus();
    box.setSelectionRange(text.length, text.length);
  }

  browse(): void {
    this.picker().nativeElement.click();
  }

  pick(input: HTMLInputElement): void {
    this.select(input.files?.[0]);
    input.value = '';
  }

  removeFile(): void {
    this.file.set(null);
    this.error.set('');
  }

  dragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  dragLeave(event: DragEvent): void {
    const card = event.currentTarget as HTMLElement;
    if (!card.contains(event.relatedTarget as Node | null)) this.dragging.set(false);
  }

  drop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.select(event.dataTransfer?.files[0]);
  }

  async go(): Promise<void> {
    if (this.busy()) return;
    if (!this.text().trim() && !this.file()) {
      this.box().nativeElement.focus();
      return;
    }
    this.busy.set(true);
    try {
      await this.router.submit(this.text(), this.file());
    } finally {
      this.busy.set(false);
    }
  }

  private select(file?: File): void {
    if (!file) return;
    const supported =
      file.type === 'application/pdf' || file.type === DOCX || /\.(pdf|docx)$/i.test(file.name);
    const error = !supported
      ? this.transloco.translate('errors.notPdfOrWord', { name: file.name })
      : file.size > MAX_FILE_BYTES
        ? this.transloco.translate('errors.over5mb', { name: file.name })
        : '';
    this.error.set(error);
    this.file.set(error ? null : file);
  }
}
