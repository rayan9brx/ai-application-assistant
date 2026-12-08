import { DatePipe } from '@angular/common';
import { Component, ElementRef, HostListener, computed, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import {
  ApplicationInput,
  ApplicationStatus,
  ApplicationsApi,
  JOB_TYPES,
  JobApplication,
  STATUSES,
  WORK_MODES,
  valueKey,
} from '../../core/applications-api';
import { CvApi, CvSummary } from '../../core/cv-api';
import { CvFlow } from '../../core/cv-flow';
import { I18n, LocalizePath } from '../../core/i18n';
import { Navigation } from '../../core/navigation';

type Column = 'date' | 'company' | 'position' | 'location' | 'workMode' | 'jobType' | 'status' | 'cvId';
type TextColumn = 'company' | 'position' | 'location';
const COLUMNS: Column[] = ['date', 'company', 'position', 'location', 'workMode', 'jobType', 'status', 'cvId'];
const LIMITS: Record<TextColumn, number> = { company: 120, position: 160, location: 120 };

/**
 * The dashboard's application tracker: a stats row and a spreadsheet-like table with sorting,
 * search, a status filter, inline editing (click a cell), a row menu, manual rows and CSV export.
 * Rows are created by /tailor when a tailored CV is saved; on phones they become stacked cards.
 */
@Component({
  selector: 'app-applications-table',
  imports: [DatePipe, LocalizePath, TranslocoPipe],
  templateUrl: './applications-table.html',
  // Panel, menu, table and dialog styles are shared with the dashboard and My documents.
  styleUrls: ['./dashboard-page.scss', './applications-table.scss'],
})
export class ApplicationsTable {
  private readonly api = inject(ApplicationsApi);
  private readonly cvApi = inject(CvApi);
  private readonly navigation = inject(Navigation);
  private readonly transloco = inject(TranslocoService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly i18n = inject(I18n);
  private readonly detailsDialog = viewChild<ElementRef<HTMLDialogElement>>('detailsDialog');
  private readonly deleteDialog = viewChild<ElementRef<HTMLDialogElement>>('deleteDialog');

  readonly columns = COLUMNS;
  readonly statuses = STATUSES;
  readonly workModes = WORK_MODES;
  readonly jobTypes = JOB_TYPES;
  readonly key = valueKey;

  readonly rows = signal<JobApplication[] | null>(null);
  readonly cvs = signal<CvSummary[]>([]);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly query = signal('');
  readonly statusFilter = signal<ApplicationStatus | ''>('');
  readonly sortBy = signal<Column>('date');
  readonly sortDir = signal<1 | -1>(-1);
  /** The cell being edited. */
  readonly editing = signal<{ id: string; column: Column } | null>(null);
  readonly menuFor = signal<string | null>(null);
  /** The row a dialog (details, delete) is open for. */
  readonly target = signal<JobApplication | null>(null);
  readonly draftUrl = signal('');
  readonly draftNotes = signal('');

  readonly cvTitles = computed(() => new Map(this.cvs().map((cv) => [cv.id, cv.title])));

  readonly stats = computed(() => {
    const rows = this.rows() ?? [];
    const sent = rows.filter((r) => r.status !== 'Tailored').length;
    const interviews = rows.filter((r) => r.status === 'Interview' || r.status === 'Offer').length;
    const answered = rows.filter((r) => r.status === 'Interview' || r.status === 'Offer' || r.status === 'Rejected').length;
    return { total: rows.length, sent, interviews, rate: sent ? Math.round((answered / sent) * 100) : null };
  });

  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    const column = this.sortBy();
    const dir = this.sortDir();
    const titles = this.cvTitles();
    return (this.rows() ?? [])
      .filter((r) => !status || r.status === status)
      .filter(
        (r) =>
          !q ||
          [r.company, r.position, r.location, r.workMode, r.jobType, r.notes, r.cvId ? titles.get(r.cvId) : null]
            .some((v) => v?.toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        const value = (r: JobApplication) =>
          column === 'status' ? STATUSES.indexOf(r.status) : column === 'cvId' ? (r.cvId ? titles.get(r.cvId) ?? '' : '') : (r[column] ?? '');
        const x = value(a);
        const y = value(b);
        // Empty values always go last.
        if (x === '' && y !== '') return 1;
        if (y === '' && x !== '') return -1;
        const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), this.i18n.lang());
        return order * dir || b.createdAt.localeCompare(a.createdAt);
      });
  });

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.error.set('');
    try {
      const [rows, cvs] = await Promise.all([this.api.list(), this.cvApi.list().catch(() => [] as CvSummary[])]);
      this.rows.set(rows);
      this.cvs.set(cvs);
    } catch (error) {
      // The status and response (e.g. 404 from a backend started before this endpoint existed).
      console.error('GET /api/applications failed', error);
      this.error.set(CvFlow.message(error, 'dashboard.apps.errors.load'));
      this.rows.set(this.rows() ?? []);
    }
  }

  sort(column: Column): void {
    if (this.sortBy() === column) this.sortDir.update((d) => (d === 1 ? -1 : 1));
    else {
      this.sortBy.set(column);
      this.sortDir.set(column === 'date' ? -1 : 1);
    }
  }

  ariaSort(column: Column): string {
    return this.sortBy() !== column ? 'none' : this.sortDir() === 1 ? 'ascending' : 'descending';
  }

  // Inline editing

  edit(row: JobApplication, column: Column): void {
    this.menuFor.set(null);
    this.editing.set({ id: row.id, column });
    // Focus the field once it is rendered.
    setTimeout(() => {
      const field = this.host.nativeElement.querySelector<HTMLInputElement | HTMLSelectElement>('[data-editing]');
      field?.focus();
      if (field instanceof HTMLInputElement && field.type === 'text') field.select();
    });
  }

  isEditing(row: JobApplication, column: Column): boolean {
    const e = this.editing();
    return e?.id === row.id && e.column === column;
  }

  /** Saves the edited cell, or just closes it when nothing changed. */
  commit(row: JobApplication, column: Column, raw: string): void {
    if (!this.isEditing(row, column)) return;
    this.editing.set(null);
    let value: string | null = raw.trim() || null;
    if (column === 'company' || column === 'position' || column === 'location') value = value?.slice(0, LIMITS[column]) ?? null;
    if (column === 'date' && !value) return;
    if ((row[column] ?? null) === value) return;
    void this.save(row, { [column]: value } as Partial<ApplicationInput>);
  }

  cancel(): void {
    this.editing.set(null);
  }

  keydown(event: KeyboardEvent, row: JobApplication, column: Column): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.commit(row, column, (event.target as HTMLInputElement).value);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      this.cancel();
    }
  }

  setStatus(row: JobApplication, status: string): void {
    const next = STATUSES.find((s) => s === status);
    if (next && next !== row.status) void this.save(row, { status: next });
  }

  /** Updates the row right away and sends it; restores it if saving fails. */
  private async save(row: JobApplication, change: Partial<ApplicationInput>): Promise<void> {
    const updated = { ...row, ...change };
    this.replace(updated);
    this.error.set('');
    try {
      this.replace(await this.api.update(row.id, input(updated)));
    } catch (error) {
      this.replace(row);
      this.error.set(CvFlow.message(error, 'dashboard.apps.errors.save'));
    }
  }

  private replace(row: JobApplication): void {
    this.rows.update((rows) => rows?.map((r) => (r.id === row.id ? row : r)) ?? null);
  }

  // Rows

  async add(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    // Shown even when a filter or search would hide the new row.
    this.query.set('');
    this.statusFilter.set('');
    try {
      const row = await this.api.create({
        cvId: null, company: null, position: null, location: null, workMode: null, jobType: null,
        jobUrl: null, date: today(), status: 'Applied', notes: null,
      });
      this.rows.update((rows) => [row, ...(rows ?? [])]);
      this.edit(row, 'company');
    } catch (error) {
      this.error.set(CvFlow.message(error, 'dashboard.apps.errors.add'));
    } finally {
      this.busy.set(false);
    }
  }

  toggleMenu(row: JobApplication, event: Event): void {
    event.stopPropagation();
    this.menuFor.update((id) => (id === row.id ? null : row.id));
  }

  openLink(row: JobApplication): void {
    this.menuFor.set(null);
    if (row.jobUrl && /^https?:\/\//i.test(row.jobUrl)) window.open(row.jobUrl, '_blank', 'noopener,noreferrer');
  }

  async openCv(row: JobApplication): Promise<void> {
    this.menuFor.set(null);
    if (row.cvId) await this.navigation.go(`/builder/${row.cvId}`);
  }

  askDetails(row: JobApplication): void {
    this.menuFor.set(null);
    this.target.set(row);
    this.draftUrl.set(row.jobUrl ?? '');
    this.draftNotes.set(row.notes ?? '');
    this.detailsDialog()?.nativeElement.showModal();
  }

  readonly urlInvalid = computed(() => {
    const url = this.draftUrl().trim();
    return !!url && !/^https?:\/\/\S+$/i.test(url);
  });

  saveDetails(event: Event): void {
    event.preventDefault();
    const row = this.target();
    if (!row || this.urlInvalid()) return;
    this.detailsDialog()?.nativeElement.close();
    void this.save(row, {
      jobUrl: this.draftUrl().trim().slice(0, 1000) || null,
      notes: this.draftNotes().trim().slice(0, 5000) || null,
    });
  }

  askDelete(row: JobApplication): void {
    this.menuFor.set(null);
    this.target.set(row);
    this.deleteDialog()?.nativeElement.showModal();
  }

  async remove(): Promise<void> {
    const row = this.target();
    if (!row || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.remove(row.id);
      this.rows.update((rows) => rows?.filter((r) => r.id !== row.id) ?? null);
      this.deleteDialog()?.nativeElement.close();
    } catch (error) {
      this.error.set(CvFlow.message(error, 'dashboard.apps.errors.delete'));
    } finally {
      this.busy.set(false);
    }
  }

  closeDialog(dialog: HTMLDialogElement): void {
    dialog.close();
  }

  /** The visible rows as a CSV file (Excel-friendly: UTF-8 BOM, quoted cells). */
  exportCsv(): void {
    const t = (k: string) => this.transloco.translate(k);
    const titles = this.cvTitles();
    const header = [...COLUMNS.map((c) => t(`dashboard.apps.cols.${c}`)), t('dashboard.apps.jobLink'), t('dashboard.apps.notes')];
    const lines = this.visible().map((r) => [
      r.date, r.company, r.position, r.location,
      r.workMode ? t(`dashboard.apps.workMode.${valueKey(r.workMode)}`) : '',
      r.jobType ? t(`dashboard.apps.jobType.${valueKey(r.jobType)}`) : '',
      t(`dashboard.apps.status.${valueKey(r.status)}`),
      r.cvId ? titles.get(r.cvId) ?? '' : '', r.jobUrl, r.notes,
    ]);
    const csv = [header, ...lines].map((cells) => cells.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `applications-${today()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url));
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
  }

  setFilter(value: string): void {
    this.statusFilter.set(STATUSES.find((s) => s === value) ?? '');
  }

  @HostListener('document:click', ['$event'])
  closeMenu(event: MouseEvent): void {
    if (!(event.target as Element).closest?.('.row-menu')) this.menuFor.set(null);
  }

  @HostListener('document:keydown.escape')
  escape(): void {
    this.menuFor.set(null);
  }
}

function input(row: JobApplication): ApplicationInput {
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = row;
  return rest;
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Quoted, and never read as a formula by spreadsheet apps. */
function csvCell(value: string | null): string {
  let text = value ?? '';
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
