import { Component, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Billing } from './pricing-config';

/** Monthly / Yearly pill switch made of two toggle buttons (aria-pressed). */
@Component({
  selector: 'app-billing-toggle',
  imports: [TranslocoPipe],
  template: `
    <div class="toggle" role="group" [attr.aria-label]="'pricing.billing.label' | transloco">
      <button
        type="button"
        [attr.aria-pressed]="billing() === 'monthly'"
        (click)="billing.set('monthly')"
      >
        {{ 'pricing.billing.monthly' | transloco }}
      </button>
      <button
        type="button"
        [attr.aria-pressed]="billing() === 'yearly'"
        (click)="billing.set('yearly')"
      >
        {{ 'pricing.billing.yearly' | transloco }}
        @if (saving()) {
          <span class="saving">{{ 'pricing.billing.save' | transloco: { n: saving() } }}</span>
        }
      </button>
    </div>
  `,
  styleUrl: './billing-toggle.scss',
})
export class BillingToggle {
  readonly billing = model<Billing>('monthly');
  readonly saving = input(0);
}
