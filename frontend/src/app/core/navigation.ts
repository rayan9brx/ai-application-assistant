import { Injectable, Injector, afterNextRender, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { langOf, localizeUrl } from './i18n-paths';

/** Build-time prerendering runs without `location`; it then starts at '/' and follows the router. */
const hasLocation = typeof location !== 'undefined';
const origin = () => (hasLocation ? location.origin : 'http://localhost');

/**
 * Lets the app's plain <a href> links navigate through the Angular router without a page
 * reload, and scrolls like a fresh page load (to the top, or to the #anchor).
 */
@Injectable({ providedIn: 'root' })
export class Navigation {
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  readonly path = signal(hasLocation ? location.pathname : '/');
  /** The query string ("?focus=job"), or ''. */
  readonly search = signal(hasLocation ? location.search : '');

  constructor() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        const url = new URL(event.urlAfterRedirects, origin());
        this.path.set(url.pathname);
        this.search.set(url.search);
      }
    });
  }

  /** Handle a click on an internal link; returns false when the browser should handle it. */
  handleClick(event: MouseEvent): boolean {
    const link = (event.target as Element | null)?.closest?.('a');
    if (!link || event.defaultPrevented || event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (link.target || link.hasAttribute('download') || link.origin !== location.origin)
      return false;
    // In-page anchors on the current page keep the browser's native scrolling.
    if (link.pathname === location.pathname && link.hash) return false;
    event.preventDefault();
    // Links with hreflang (the language switch, pages in one language) go exactly there.
    void this.go(link.pathname + link.search + link.hash, link.hasAttribute('hreflang'));
    return true;
  }

  /** Navigates to `url` in the current language (/pricing becomes /de/pricing in German) unless `exact`. */
  async go(url: string, exact = false): Promise<boolean> {
    if (!exact) url = localizeUrl(url, langOf(this.path() + this.search()));
    const target = new URL(url, location.origin);
    const done = await this.router.navigateByUrl(target.pathname + target.search + target.hash);
    if (done) {
      afterNextRender(
        () => {
          const anchor = target.hash && document.getElementById(target.hash.slice(1));
          // Jump like a fresh page load; smooth scrolling is only for in-page anchors.
          if (anchor) anchor.scrollIntoView({ behavior: 'instant' });
          else scrollTo({ top: 0, behavior: 'instant' });
        },
        { injector: this.injector },
      );
    }
    return done;
  }
}
