import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/** Outlined "Continue with Google" button of the auth pages. */
@Component({
  selector: 'app-google-button',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="google" [disabled]="busy()" (click)="pressed.emit()">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {{ (busy() ? 'auth.googleBusy' : 'auth.google') | transloco }}
    </button>
  `,
  styles: `
    :host { display: block; }
    .google {
      width: 100%; min-height: 46px; gap: 10px; border: 1px solid var(--border-strong); border-radius: 10px;
      background: transparent; color: var(--text); font-size: .875rem; transition: background-color .15s, border-color .15s;
    }
    .google:hover:not(:disabled) { border-color: var(--border-strong); background: color-mix(in srgb, var(--text) 4%, transparent); }
    .google:disabled { opacity: .7; cursor: progress; }
    .google:focus-visible { outline: none; border-color: var(--primary-400); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-400) 35%, transparent); }
    svg { width: 18px; height: 18px; }
  `,
})
export class GoogleButton {
  readonly busy = input(false);
  readonly pressed = output<void>();
}
