import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { I18n, Lang } from '../core/i18n';

/**
 * "EN / DE" in the header and footer: links to the same page in the other language (or that
 * language's homepage when the page exists in one language only). The choice is remembered.
 */
@Component({
  selector: 'app-lang-switch',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="lang-switch" [class.compact]="compact()" role="group" [attr.aria-label]="'lang.label' | transloco">
      @for (option of options; track option.lang; let last = $last) {
        <a
          [href]="i18n.alternate(option.lang).url"
          [attr.hreflang]="option.lang"
          [attr.lang]="option.lang"
          [attr.title]="option.name"
          [attr.aria-label]="option.name"
          [attr.aria-current]="i18n.lang() === option.lang ? 'true' : null"
          [class.active]="i18n.lang() === option.lang"
          (click)="i18n.remember(option.lang)"
          >{{ option.code }}</a
        >
        @if (!last) {
          <span class="sep" aria-hidden="true">/</span>
        }
      }
    </div>
  `,
  styles: `
    .lang-switch { display: inline-flex; align-items: center; gap: 2px; color: var(--text-secondary); font-size: var(--fs-small); font-weight: 600; }
    a { display: inline-flex; align-items: center; justify-content: center; min-width: 32px; min-height: 32px; padding: 4px 6px; border-radius: var(--radius-sm); color: var(--text-secondary); text-decoration: none; }
    a:hover { color: var(--text); background: color-mix(in srgb, var(--text) 4%, transparent); }
    a.active { color: var(--text); }
    a:focus-visible { outline: 3px solid var(--focus-ring); outline-offset: 2px; }
    .sep { color: var(--border-strong); }
  `,
})
export class LangSwitch {
  readonly i18n = inject(I18n);
  /** Smaller spacing for tight places. */
  readonly compact = input(false);
  readonly options: readonly { lang: Lang; code: string; name: string }[] = [
    { lang: 'en', code: 'EN', name: 'English' },
    { lang: 'de', code: 'DE', name: 'Deutsch' },
  ];
}
