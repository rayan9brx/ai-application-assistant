import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalizePath } from '../core/i18n';
import { TOOLS_HREF, itemBySlug } from '../core/menu-config';

/** Generic placeholder page for tools that are not built yet. */
@Component({
  selector: 'app-coming-soon',
  imports: [LocalizePath, TranslocoPipe],
  template: `
    <section class="coming-soon" aria-labelledby="coming-soon-title">
      <p class="pill-badge">{{ 'comingSoon.badge' | transloco }}</p>
      <h1 id="coming-soon-title">{{ 'comingSoon.heading' | transloco: { name: ((item()?.title ?? 'comingSoon.title') | transloco) } }}</h1>
      <p class="lede">
        @if (item()?.description; as description) {
          {{ description | transloco }}.
        }
        {{ 'comingSoon.text' | transloco }}
      </p>
      <div class="actions">
        <a class="cta" [href]="'/check' | lp">{{ 'comingSoon.check' | transloco }}</a>
        <a class="secondary" [href]="toolsHref | lp">{{ 'comingSoon.allTools' | transloco }}</a>
      </div>
    </section>
  `,
  styleUrl: './coming-soon.scss',
})
export class ComingSoon {
  /** The :slug route parameter. */
  readonly slug = input<string>();
  /** Route data for placeholders that aren't in the Services menu (e.g. cover letter examples). */
  readonly soonTitle = input<string>();
  readonly soonDescription = input<string>();
  readonly item = computed(() => {
    const title = this.soonTitle();
    if (title) return { title, description: this.soonDescription() ?? '' };
    return itemBySlug(this.slug() ?? '');
  });
  readonly toolsHref = TOOLS_HREF;
}
