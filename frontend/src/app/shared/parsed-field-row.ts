import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Label and value are translation keys (or plain text, shown as it is). */
export interface ParsedField {
  label: string;
  value: string;
  /** Interpolation values for the value's key. */
  params?: Record<string, unknown>;
  /** Whether the ATS read this field correctly. */
  detected: boolean;
}

@Component({
  selector: 'li[app-parsed-field-row]',
  imports: [TranslocoPipe],
  template: `
    <span class="icon" aria-hidden="true">{{ field().detected ? '✓' : '✗' }}</span
    >&ngsp;
    <span
      ><span class="label">{{ field().label | transloco }}:</span>&ngsp;
      @if (!field().detected) {
        <span class="sr-only">{{ 'ats.problem' | transloco }}</span>
      }
      <span class="value">{{ field().value | transloco: field().params ?? {} }}</span></span
    >
  `,
  styleUrl: './parsed-field-row.scss',
  host: { '[class.problem]': '!field().detected' },
})
export class ParsedFieldRow {
  readonly field = input.required<ParsedField>();
}
