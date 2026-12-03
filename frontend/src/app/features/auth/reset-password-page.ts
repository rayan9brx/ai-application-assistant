import { Component, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalizePath } from '../../core/i18n';
import { AuthService } from '../../core/auth.service';
import { Navigation } from '../../core/navigation';
import { MIN_PASSWORD } from './signup-page';

/**
 * /reset-password: asks for the email and sends a reset link. The link brings the user back
 * here signed in for recovery (AuthService.recovering), and the page asks for a new password.
 */
@Component({
  selector: 'app-reset-password-page',
  imports: [LocalizePath, TranslocoPipe],
  template: `
    <section class="auth-card" aria-labelledby="reset-title">
      @if (auth.recovering()) {
        <h1 id="reset-title">{{ 'auth.reset.newTitle' | transloco }}</h1>
        <p class="lede">{{ 'auth.reset.newLede' | transloco: { email: auth.user()?.email } }}</p>
        <form (submit)="setPassword($event)" novalidate>
          @if (error()) {
            <p class="error" role="alert">{{ error() | transloco: { n: minPassword } }}</p>
          }
          <div class="field">
            <label for="reset-new">{{ 'auth.reset.newPassword' | transloco }}</label>
            <input id="reset-new" type="password" autocomplete="new-password" required
              aria-describedby="reset-new-help" [value]="password()"
              (input)="password.set(value($event))" />
            <p class="help" id="reset-new-help">{{ 'auth.minCharsDot' | transloco: { n: minPassword } }}</p>
          </div>
          <button class="cta" type="submit" [disabled]="busy()">
            {{ (busy() ? 'auth.reset.saving' : 'auth.reset.save') | transloco }}
          </button>
        </form>
      } @else {
        <h1 id="reset-title">{{ 'auth.reset.title' | transloco }}</h1>
        <p class="lede">{{ 'auth.reset.lede' | transloco }}</p>
        @if (sent()) {
          <p class="notice" role="status">{{ 'auth.reset.sent' | transloco: { email: email() } }}</p>
        } @else {
          <form (submit)="sendLink($event)" novalidate>
            @if (error()) {
              <p class="error" role="alert">{{ error() | transloco: { n: minPassword } }}</p>
            }
            <div class="field">
              <label for="reset-email">{{ 'auth.emailShort' | transloco }}</label>
              <input id="reset-email" type="email" autocomplete="email" required [value]="email()"
                (input)="email.set(value($event))" />
            </div>
            <button class="cta" type="submit" [disabled]="busy()">
              {{ (busy() ? 'auth.reset.sending' : 'auth.reset.send') | transloco }}
            </button>
          </form>
        }
        <p class="alt"><a [href]="'/login' | lp">{{ 'auth.reset.back' | transloco }}</a></p>
      }
    </section>
  `,
  styleUrl: './account-forms.scss',
})
export class ResetPasswordPage {
  readonly auth = inject(AuthService);
  private readonly navigation = inject(Navigation);
  readonly minPassword = MIN_PASSWORD;
  readonly email = signal('');
  readonly password = signal('');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly sent = signal(false);

  async sendLink(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    if (!/^\S+@\S+\.\S+$/.test(this.email().trim()))
      return this.error.set('auth.errors.invalidEmail');
    await this.run(async () => {
      await this.auth.sendPasswordReset(this.email().trim());
      this.sent.set(true);
    }, 'auth.errors.sendFailed');
  }

  async setPassword(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    if (this.password().length < MIN_PASSWORD)
      return this.error.set('auth.errors.shortPassword');
    await this.run(async () => {
      await this.auth.updatePassword(this.password());
      await this.navigation.go('/dashboard');
    }, 'auth.errors.saveFailed');
  }

  private async run(action: () => Promise<void>, fallback: string): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
    } catch (error) {
      this.error.set(AuthService.message(error, fallback));
    } finally {
      this.busy.set(false);
    }
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
