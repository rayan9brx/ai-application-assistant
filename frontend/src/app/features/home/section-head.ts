import { Component, input } from '@angular/core';

/** The same header above every homepage section: eyebrow → h2 → optional body-lg line. */
@Component({
  selector: 'app-section-head',
  template: `
    <p class="eyebrow">{{ pill() }}</p>
    @if (title()) {
      <h2 class="section-title" [id]="headingId()">{{ title() }}</h2>
    }
    <ng-content />
  `,
  styles: `
    :host { display: grid; justify-items: center; gap: var(--section-head-gap); margin-bottom: var(--space-7); text-align: center; }
    :host ::ng-deep p:not(.eyebrow) { max-width: var(--section-lede-width); color: var(--text-secondary); font-size: var(--fs-body-lg); line-height: 1.6; text-wrap: pretty; }
    @media (max-width: 640px) { :host { margin-bottom: var(--space-6); } }
  `,
})
export class SectionHead {
  readonly pill = input.required<string>();
  readonly title = input('');
  readonly headingId = input<string | null>(null);
}
