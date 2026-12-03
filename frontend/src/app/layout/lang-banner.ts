import { ChangeDetectionStrategy, Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { I18n } from '../core/i18n';

const DISMISSED_KEY = 'rezumo.langBannerDismissed';

/**
 * For visitors whose browser prefers German, on an English page that has a German version: a
 * small, dismissible hint. The browser language never redirects on its own.
 */
@Component({
  selector: 'app-lang-banner',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <div class="lang-banner" role="region" lang="de" [attr.aria-label]="'langBanner.label' | transloco">
        <a [href]="i18n.alternate('de').url" hreflang="de" (click)="i18n.remember('de')">{{ 'langBanner.text' | transloco }}</a>
        <button type="button" class="close" [attr.aria-label]="'langBanner.close' | transloco" (click)="dismiss()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
    }
  `,
  styles: `
    .lang-banner { display: flex; align-items: center; justify-content: center; gap: var(--space-3); min-height: 40px; padding: 4px var(--gutter); background: var(--accent-soft); color: var(--accent-soft-text); font-size: var(--fs-small); font-weight: 500; }
    a { color: inherit; text-decoration: underline; text-underline-offset: 3px; }
    a:focus-visible, .close:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; border-radius: var(--radius-sm); }
    .close { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--radius-sm); background: none; color: inherit; }
    .close:hover { background: color-mix(in srgb, currentColor 10%, transparent); }
    svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
  `,
})
export class LangBanner {
  readonly i18n = inject(I18n);
  private readonly eligible = signal(false);
  readonly visible = computed(() => this.eligible() && this.i18n.lang() === 'en' && this.i18n.alternate('de').exact);

  constructor() {
    // Browser only: the prerendered HTML never contains the banner.
    afterNextRender(() => {
      const german = (navigator.languages ?? [navigator.language]).some((lang) => /^de\b/i.test(lang));
      this.eligible.set(german && !this.read(DISMISSED_KEY) && this.i18n.stored() !== 'en');
    });
  }

  dismiss(): void {
    this.eligible.set(false);
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // Storage blocked: it stays hidden until the next page load.
    }
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
}
