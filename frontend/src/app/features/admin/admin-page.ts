import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdminApi } from './admin-api';
import { CvFlow } from '../../core/cv-flow';
import { AdminAudit } from './admin-audit';
import { AdminCvs } from './admin-cvs';
import { AdminOnboarding } from './admin-onboarding';
import { AdminOverview } from './admin-overview';
import { AdminPrompts } from './admin-prompts';
import { AdminUsers } from './admin-users';
import { Logo } from '../../shared/logo';

type AdminTab = 'overview' | 'onboarding' | 'prompts' | 'users' | 'cvs' | 'audit';

/**
 * /admin, behind adminGuard. The guard only hides the page: every /api/admin request is checked
 * again on the server, which answers 403 to non-admins.
 */
@Component({
  selector: 'app-admin-page',
  imports: [AdminAudit, AdminCvs, AdminOnboarding, AdminOverview, AdminPrompts, AdminUsers, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="head">
      <div class="brand-row"><app-logo variant="white" [size]="22" /><p class="pill-badge">Admin</p></div>
      <h1>Admin dashboard</h1>
      <p class="muted">Cookieless analytics: no IP addresses or cookies are stored. Admin and internal accounts aren’t counted.</p>
      <div class="since">
        <p><strong>Counting since:</strong> {{ statsStart() ? date(statsStart()!) : '…' }}</p>
        <button type="button" class="small-button" (click)="confirmDialog.showModal()">Reset stats</button>
      </div>
      @if (resetError()) { <p class="error" role="alert">{{ resetError() }}</p> }
    </header>
    <dialog #confirmDialog class="dialog" aria-labelledby="reset-title">
      <h2 id="reset-title">Reset stats?</h2>
      <p class="muted">Every number, chart and list on this dashboard will start again from 0 and only count
        what happens from now on. No data is deleted.</p>
      <div class="dialog-actions">
        <button type="button" class="small-button" (click)="confirmDialog.close()">Cancel</button>
        <button type="button" class="cta cta-small" [disabled]="resetting()" (click)="reset(confirmDialog)">
          {{ resetting() ? 'Resetting…' : 'Reset stats' }}</button>
      </div>
    </dialog>
    <div class="tabs" role="tablist" aria-label="Admin sections">
      @for (t of tabs; track t.id) {
        <button type="button" role="tab" [id]="'tab-' + t.id" [attr.aria-selected]="tab() === t.id"
          [attr.aria-controls]="'panel-' + t.id" [tabIndex]="tab() === t.id ? 0 : -1" (click)="select(t.id)"
          (keydown.arrowRight)="move(1)" (keydown.arrowLeft)="move(-1)">{{ t.label }}</button>
      }
    </div>
    <!-- Tabs stay mounted once opened, so searches and pages survive switching; a reset remounts them. -->
    @for (v of [statsVersion()]; track v) {
    <section role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" [hidden]="tab() !== 'overview'">
      <app-admin-overview />
    </section>
    <section role="tabpanel" id="panel-onboarding" aria-labelledby="tab-onboarding" [hidden]="tab() !== 'onboarding'">
      @if (opened().has('onboarding')) { <app-admin-onboarding /> }
    </section>
    <section role="tabpanel" id="panel-prompts" aria-labelledby="tab-prompts" [hidden]="tab() !== 'prompts'">
      @if (opened().has('prompts')) { <app-admin-prompts /> }
    </section>
    <section role="tabpanel" id="panel-users" aria-labelledby="tab-users" [hidden]="tab() !== 'users'">
      @if (opened().has('users')) { <app-admin-users /> }
    </section>
    <section role="tabpanel" id="panel-cvs" aria-labelledby="tab-cvs" [hidden]="tab() !== 'cvs'">
      @if (opened().has('cvs')) { <app-admin-cvs (logged)="auditVersion.set(auditVersion() + 1)" /> }
    </section>
    <section role="tabpanel" id="panel-audit" aria-labelledby="tab-audit" [hidden]="tab() !== 'audit'">
      @if (opened().has('audit')) { <app-admin-audit [version]="auditVersion()" /> }
    </section>
    }
  `,
  styles: `
    :host { display: block; padding-block: var(--space-6); }
    .head { margin-bottom: var(--space-5); }
    .brand-row { display: flex; align-items: center; gap: var(--space-4); }
    .head h1 { margin: var(--space-3) 0 var(--space-1); }
    .muted { color: var(--text-secondary); font-size: var(--text-sm); }
    .tabs { display: flex; gap: var(--space-1); margin-bottom: var(--space-5); border-bottom: 1px solid var(--border); overflow-x: auto; }
    .tabs button { min-height: 42px; margin-bottom: -1px; padding: 8px 16px; border: 0; border-bottom: 2px solid transparent; border-radius: 0; background: transparent; color: var(--text-secondary); white-space: nowrap; }
    .tabs button[aria-selected='true'] { border-bottom-color: var(--accent); color: var(--text); }
    .tabs button:hover { color: var(--text); }
    .since { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); margin-top: var(--space-3); font-size: var(--text-sm); }
    .since p { margin: 0; }
    .small-button { min-height: 34px; padding: 6px 12px; background: var(--surface); color: var(--text); }
    .small-button:hover:not(:disabled) { background: var(--surface-muted); }
    .error { margin-top: var(--space-3); padding: 10px 12px; border-radius: var(--radius-sm); background: var(--danger-bg); color: var(--danger-text); font-size: var(--text-sm); }
    .dialog { width: min(440px, calc(100vw - 32px)); padding: var(--space-5); border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--text); box-shadow: var(--shadow-lg); }
    .dialog::backdrop { background: var(--overlay); }
    .dialog h2 { margin: 0 0 var(--space-2); font-size: var(--text-lg); }
    .dialog-actions { display: flex; justify-content: flex-end; gap: var(--space-3); margin-top: var(--space-4); }
  `,
})
export class AdminPage {
  readonly tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'onboarding', label: 'Onboarding' },
    { id: 'prompts', label: 'What users ask for' },
    { id: 'users', label: 'Users' },
    { id: 'cvs', label: 'CVs' },
    { id: 'audit', label: 'Audit log' },
  ];
  private readonly current = signal<AdminTab>('overview');
  readonly opened = signal(new Set<AdminTab>(['overview']));
  readonly auditVersion = signal(0);
  readonly statsVersion = signal(0);
  readonly statsStart = signal<string | null>(null);
  readonly resetting = signal(false);
  readonly resetError = signal('');
  private readonly api = inject(AdminApi);

  readonly tab = this.current.asReadonly();

  constructor() {
    this.api.settings().then(
      (s) => this.statsStart.set(s.statsStartAt),
      () => this.resetError.set('The stats start date couldn’t be loaded.'),
    );
  }

  async reset(dialog: HTMLDialogElement): Promise<void> {
    this.resetting.set(true);
    this.resetError.set('');
    try {
      const s = await this.api.resetStats();
      this.statsStart.set(s.statsStartAt);
      dialog.close();
      // Remount every tab so each one reloads from the new start.
      this.opened.set(new Set<AdminTab>([this.current()]));
      this.statsVersion.update((v) => v + 1);
    } catch (error) {
      dialog.close();
      this.resetError.set(CvFlow.message(error, 'The stats couldn’t be reset.'));
    } finally {
      this.resetting.set(false);
    }
  }

  date(value: string): string {
    return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  }

  select(id: AdminTab): void {
    this.current.set(id);
    if (!this.opened().has(id)) this.opened.update((set) => new Set(set).add(id));
  }

  move(step: number): void {
    const i = this.tabs.findIndex((t) => t.id === this.current());
    const next = this.tabs[(i + step + this.tabs.length) % this.tabs.length];
    this.select(next.id);
    document.getElementById('tab-' + next.id)?.focus();
  }
}
