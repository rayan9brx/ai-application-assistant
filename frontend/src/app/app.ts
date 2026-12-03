import { Component, HostListener, computed, inject } from '@angular/core';
import { AppShell } from './layout/app-shell';
import { AuthService } from './core/auth.service';
import { RouterOutlet } from '@angular/router';
import { CvLibrary } from './core/cv-library';
import { Navbar, NavLink } from './layout/navbar';
import { Navigation } from './core/navigation';
import { Onboarding } from './features/onboarding/onboarding';
import { OnboardingDialog } from './features/onboarding/onboarding-dialog';
import { LiveHeartbeat } from './core/live-heartbeat';
import { PageViewTracker } from './core/page-view-tracker';
import { SiteFooter } from './layout/site-footer';
import { LangBanner } from './layout/lang-banner';
import { TranslocoPipe } from '@jsverse/transloco';
import { unprefixed } from './core/i18n-paths';
import { Seo } from './core/seo';
import { ThemeService } from './core/theme';

const FULL_SCREEN_PATHS = ['/login', '/signup'];
/** Pages of the logged-in app, shown in AppShell (sidebar + top bar). */
const APP_PATHS = ['/dashboard', '/tailor', '/documents', '/check', '/settings', '/admin', '/cover-letters'];

@Component({
  selector: 'app-root',
  imports: [AppShell, LangBanner, Navbar, OnboardingDialog, RouterOutlet, SiteFooter, TranslocoPipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly navigation = inject(Navigation);
  /** The path without the /de prefix, so both languages share the layout rules. */
  private readonly path = computed(() => unprefixed(this.navigation.path()));
  readonly navLinks: NavLink[] = [
    { href: '/#features', label: 'nav.features' },
    { href: '/#problem', label: 'nav.whyAts' },
    { href: '/pricing', label: 'nav.pricing' },
  ];
  /** Log-in and sign-up are full-screen pages without the site's navbar and footer. */
  readonly fullScreen = computed(() => FULL_SCREEN_PATHS.includes(this.path()));
  /** App pages, plus the tool pages (/tools/<slug>) for signed-in users. */
  readonly appLayout = computed(() => {
    const path = this.path();
    if (APP_PATHS.includes(path)) return this.auth.signedIn();
    return path.startsWith('/tools/') && this.auth.signedIn();
  });
  /** The CV builder is full-screen: no app sidebar or top bar, only its own bar. */
  readonly builder = computed(() => this.path().startsWith('/builder/') && this.auth.signedIn());
  private readonly auth = inject(AuthService);

  constructor() {
    // Listens for sign-in from the start, so a CV a guest asked to save is saved after sign-up.
    inject(CvLibrary);
    // Checks from the start whether the one-time onboarding question is due.
    inject(Onboarding);
    inject(PageViewTracker).start();
    inject(LiveHeartbeat).start();
    inject(Seo).start();
    inject(ThemeService);
  }

  @HostListener('document:click', ['$event'])
  followInternalLink(event: MouseEvent): void {
    this.navigation.handleClick(event);
  }
}
