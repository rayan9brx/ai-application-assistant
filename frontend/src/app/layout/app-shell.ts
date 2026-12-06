import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { AdminRole } from '../core/admin-role';
import { LocalizePath } from '../core/i18n';
import { unprefixed } from '../core/i18n-paths';
import { LangSwitch } from './lang-switch';
import { APP_NAV, AppNavItem, isActive } from './app-shell-config';
import { AuthService } from '../core/auth.service';
import { APP_NAME } from '../core/brand';
import { Logo } from '../shared/logo';
import { CvFlow } from '../core/cv-flow';
import { Navigation } from '../core/navigation';
import { UsageStore } from '../core/usage-store';
import { ThemeChoice, ThemeService } from '../core/theme';

const MOBILE = '(max-width: 960px)';

type Menu = 'bell' | 'account' | 'services';

/**
 * Layout of the logged-in app: a fixed sidebar (a slide-in drawer on small screens) and a top
 * bar with document tabs, notifications and the account menu. The page goes in <ng-content>.
 */
@Component({
  selector: 'app-shell',
  imports: [LangSwitch, LocalizePath, Logo, TranslocoPipe],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
})
export class AppShell {
  readonly auth = inject(AuthService);
  readonly role = inject(AdminRole);
  readonly usage = inject(UsageStore);
  readonly theme = inject(ThemeService);
  readonly themes: { id: ThemeChoice; label: string }[] = [
    { id: 'light', label: 'shell.themes.light' },
    { id: 'dark', label: 'shell.themes.dark' },
    { id: 'system', label: 'shell.themes.system' },
  ];
  private readonly navigation = inject(Navigation);
  private readonly flow = inject(CvFlow);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly bellButton = viewChild<ElementRef<HTMLButtonElement>>('bellButton');
  private readonly avatarButton = viewChild<ElementRef<HTMLButtonElement>>('avatarButton');
  private readonly servicesButton = viewChild<ElementRef<HTMLButtonElement>>('servicesButton');

  readonly nav = APP_NAV;
  readonly appName = APP_NAME;
  /** Without the /de prefix, so both languages share the checks below. */
  readonly path = computed(() => unprefixed(this.navigation.path()));
  /** /admin has no sidebar: a full-width page with a Back link and a Services menu in the top bar. */
  readonly adminLayout = computed(() => this.path().startsWith('/admin'));
  /** The Services menu on /admin: every sidebar item except Dashboard (the Back link covers it). */
  readonly services = APP_NAV.filter((item) => item.href !== '/dashboard');
  readonly drawerOpen = signal(false);
  readonly openMenu = signal<Menu | null>(null);
  readonly mobile = signal(matchMedia(MOBILE).matches);
  /** On small screens the closed drawer is off-screen, so keep it out of the tab order. */
  readonly drawerHidden = computed(() => this.mobile() && !this.drawerOpen());
  /** Desktop rail: opened (240px, over the content) while hovered or focused from the keyboard. */
  readonly railOpen = signal(false);
  private railTimer: ReturnType<typeof setTimeout> | undefined;
  private railHovered = false;
  readonly initial = computed(() => (this.auth.displayName().trim()[0] ?? '?').toUpperCase());

  constructor() {
    const query = matchMedia(MOBILE);
    const change = (event: MediaQueryListEvent) => {
      this.mobile.set(event.matches);
      if (!event.matches) this.drawerOpen.set(false);
    };
    query.addEventListener('change', change);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', change));

    // Page changes close the drawer and menus and refresh the usage numbers.
    effect(() => {
      this.path();
      this.navigation.search();
      this.drawerOpen.set(false);
      this.openMenu.set(null);
      this.setRail(false, 0);
      void this.usage.refresh();
    });
    // Scoring, fixing and tailoring use AI: refresh once each finishes.
    effect(() => {
      const phase = this.flow.phase();
      const busy = this.flow.busy();
      if (phase === 'results' && !busy) void this.usage.refresh();
    });
    // No page scroll behind the open drawer.
    effect((onCleanup) => {
      if (!this.drawerOpen()) return;
      document.body.style.overflow = 'hidden';
      onCleanup(() => (document.body.style.overflow = ''));
    });
  }

  active(item: AppNavItem): boolean {
    return isActive(item, this.path(), this.navigation.search());
  }

  /** Opens and closes the rail ~100ms after the pointer enters or leaves, so passing over it does nothing. */
  hoverRail(inside: boolean): void {
    this.railHovered = inside;
    if (inside || !this.host.nativeElement.querySelector('.sidebar')?.matches(':focus-within')) this.setRail(inside, 100);
  }

  /** Keyboard focus opens the rail, so its labels and bottom links are reachable. */
  focusRail(event: FocusEvent): void {
    if ((event.target as Element).matches(':focus-visible')) this.setRail(true, 0);
  }

  blurRail(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!this.railHovered && !(event.currentTarget as Element).contains(next)) this.setRail(false, 0);
  }

  private setRail(open: boolean, delay: number): void {
    clearTimeout(this.railTimer);
    if (this.mobile()) {
      this.railOpen.set(false);
      return;
    }
    if (delay) this.railTimer = setTimeout(() => this.railOpen.set(open), delay);
    else this.railOpen.set(open);
  }

  openDrawer(): void {
    this.drawerOpen.set(true);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('.sidebar .new-cv')?.focus());
  }

  closeDrawer(): void {
    if (!this.drawerOpen()) return;
    this.drawerOpen.set(false);
    this.menuButton()?.nativeElement.focus();
  }

  toggle(menu: Menu): void {
    this.openMenu.update((open) => (open === menu ? null : menu));
  }

  async logOut(): Promise<void> {
    this.openMenu.set(null);
    await this.auth.signOut();
    this.usage.reset();
    await this.navigation.go('/');
  }

  @HostListener('document:keydown.escape')
  escape(): void {
    const menu = this.openMenu();
    if (menu) {
      this.openMenu.set(null);
      const button = { bell: this.bellButton, account: this.avatarButton, services: this.servicesButton }[menu];
      button()?.nativeElement.focus();
    } else {
      this.closeDrawer();
    }
  }

  @HostListener('document:click', ['$event'])
  outsideClick(event: MouseEvent): void {
    if (!this.openMenu()) return;
    const target = event.target as Element;
    const wrap = target.closest?.('.menu-wrap');
    // Clicks inside the open menu keep it open, except on its links and buttons.
    if (wrap && (!target.closest('.menu') || !target.closest('a, button'))) return;
    this.openMenu.set(null);
  }
}
