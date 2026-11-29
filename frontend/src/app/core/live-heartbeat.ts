import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { AdminRole } from './admin-role';
import { AuthService } from './auth.service';
import { browserExcluded, trackingDisabled } from './page-view-tracker';

const INTERVAL_MS = 30_000;
const SESSION_KEY = 'rezumo.liveSession';

/** A random id per tab (kept across reloads of that tab), so the admin's "Live now" count is per tab. */
function tabSession(): string {
  try {
    const known = sessionStorage.getItem(SESSION_KEY);
    if (known) return known;
    const fresh = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, fresh);
    return fresh;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * The "Live now" heartbeat: while the tab is visible, POSTs the current path every 30s (and right
 * away when the tab comes back or the page changes). The server keeps it in memory for 2 minutes.
 * Same exclusions as page views: admins, excluded browsers, development builds.
 */
@Injectable({ providedIn: 'root' })
export class LiveHeartbeat {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly role = inject(AdminRole);
  private readonly router = inject(Router);
  private readonly session = typeof window === 'undefined' ? '' : tabSession();
  private timer: ReturnType<typeof setInterval> | null = null;
  private path = '/';

  start(): void {
    if (typeof window === 'undefined' || trackingDisabled()) return;
    this.router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      const path = new URL(event.urlAfterRedirects, location.origin).pathname;
      if (path === this.path && this.timer) return;
      this.path = path;
      this.restart();
    });
    document.addEventListener('visibilitychange', () => this.restart());
  }

  /** Pings now and every 30s while visible; stops while hidden. */
  private restart(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (document.visibilityState !== 'visible') return;
    void this.ping();
    this.timer = setInterval(() => void this.ping(), INTERVAL_MS);
  }

  private async ping(): Promise<void> {
    if (browserExcluded()) return;
    await this.auth.whenReady();
    if (this.auth.signedIn() && (await this.role.check())) return;
    if (browserExcluded() || document.visibilityState !== 'visible') return;
    this.http.post('/api/live/ping', { session: this.session, path: this.path }).subscribe({ error: () => undefined });
  }
}
