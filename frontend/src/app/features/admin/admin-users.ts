import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { AdminApi, AdminPage, AdminUser, countryName, flag } from './admin-api';
import { CvFlow } from '../../core/cv-flow';

/**
 * Users tab: email search and pages of 25. By default only counted users (signed up since the
 * stats start, not internal); "Show all accounts" lists everyone so test accounts can be flagged.
 */
@Component({
  selector: 'app-admin-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toolbar">
      <input class="search" type="search" placeholder="Search by email" aria-label="Search users by email"
        [value]="query()" (input)="search(value($event))" />
      <label class="check"><input type="checkbox" [checked]="all()" (change)="showAll(checked($event))" /> Show all accounts</label>
      @if (page(); as p) { <span class="muted">{{ p.total }} {{ all() ? 'accounts' : 'counted users' }}</span> }
    </div>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Email</th><th>Signed up</th><th>Last login</th><th>Country</th><th class="num">CVs</th><th>Plan</th>
            <th>Internal / test account</th></tr>
        </thead>
        <tbody>
          @for (u of page()?.items ?? []; track u.id) {
            <tr>
              <td><span class="ellipsis" [title]="u.email ?? ''">{{ u.email ?? '–' }}</span>
                @if (u.role === 'admin') { <span class="badge admin">Admin</span> }</td>
              <td>{{ date(u.createdAt) }}</td>
              <td>{{ u.lastSignInAt ? date(u.lastSignInAt) : 'Never' }}</td>
              <td>@if (u.country) { <span aria-hidden="true">{{ flag(u.country) }}</span> {{ country(u.country) }} } @else { – }</td>
              <td class="num">{{ u.cvCount }}</td>
              <td><span class="badge">{{ u.plan }}</span></td>
              <td>
                <label class="check" [title]="u.role === 'admin' ? 'Admins always count as internal.' : ''">
                  <input type="checkbox" [checked]="u.internal" [disabled]="u.role === 'admin' || saving().has(u.id)"
                    [attr.aria-label]="'Internal / test account: ' + (u.email ?? u.id)"
                    (change)="toggleInternal(u, checked($event), $event)" />
                  {{ u.internal ? 'Internal' : 'External' }}
                </label>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="empty-row">{{ loading() ? 'Loading…' : 'No users found.' }}</td></tr>
          }
        </tbody>
      </table>
    </div>
    @if (page(); as p) {
      <div class="pager">
        <button type="button" [disabled]="p.page === 0 || loading()" (click)="load(p.page - 1)">Previous</button>
        <span>Page {{ p.page + 1 }} of {{ pages(p) }}</span>
        <button type="button" [disabled]="p.page + 1 >= pages(p) || loading()" (click)="load(p.page + 1)">Next</button>
      </div>
    }
  `,
  styleUrl: './admin.scss',
  styles: `.check { display: inline-flex; align-items: center; gap: 6px; font-size: var(--text-sm); color: var(--text-secondary); }`,
})
export class AdminUsers {
  private readonly api = inject(AdminApi);
  readonly query = signal('');
  readonly all = signal(false);
  readonly saving = signal(new Set<string>());
  readonly page = signal<AdminPage<AdminUser> | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly flag = flag;
  readonly country = countryName;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private request = 0;

  constructor() {
    void this.load(0);
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  search(q: string): void {
    this.query.set(q);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(0), 300);
  }

  async load(page: number): Promise<void> {
    const id = ++this.request;
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.api.users(this.query().trim(), page, this.all());
      if (id === this.request) this.page.set(result);
    } catch (error) {
      if (id === this.request) this.error.set(CvFlow.message(error, 'Users couldn’t be loaded.'));
    } finally {
      if (id === this.request) this.loading.set(false);
    }
  }

  showAll(all: boolean): void {
    this.all.set(all);
    void this.load(0);
  }

  async toggleInternal(user: AdminUser, internal: boolean, event: Event): Promise<void> {
    this.saving.update((set) => new Set(set).add(user.id));
    this.error.set('');
    try {
      await this.api.setInternal(user.id, internal);
      this.page.update((p) => p && {
        ...p,
        items: p.items.map((u) => (u.id === user.id ? { ...u, internal } : u)),
      });
    } catch (error) {
      (event.target as HTMLInputElement).checked = user.internal;
      this.error.set(CvFlow.message(error, 'The account couldn’t be updated.'));
    } finally {
      this.saving.update((set) => {
        const next = new Set(set);
        next.delete(user.id);
        return next;
      });
    }
  }

  checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  pages(p: AdminPage<unknown>): number {
    return Math.max(1, Math.ceil(p.total / p.pageSize));
  }

  date(value: string): string {
    return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
