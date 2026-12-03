import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { AuthService } from '../core/auth.service';
import { I18n } from '../core/i18n';
import { MenuItemConfig } from '../core/menu-config';

/** One tool link: title (with optional badge) and a short description. */
@Component({
  selector: 'a[app-menu-item]',
  imports: [TranslocoPipe],
  template: `
    <span class="title"
      >{{ item().title | transloco }}
      @if (item().soon) {
        <span class="badge soon">{{ 'common.soon' | transloco }}</span>
      } @else if (item().badge) {
        <span class="badge">{{ item().badge! | transloco }}</span>
      }
    </span>
    &ngsp;<span class="description">{{ item().description | transloco }}</span>
  `,
  styleUrl: './menu-item.scss',
  host: { '[attr.href]': 'href()' },
})
export class MenuItem {
  readonly item = input.required<MenuItemConfig>();
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18n);
  /** Live tools need an account; "Coming soon" and public pages stay public. */
  readonly href = computed(() => {
    const item = this.item();
    return this.i18n.path(item.soon || item.public ? item.href : this.auth.gate(item.href));
  });
}
