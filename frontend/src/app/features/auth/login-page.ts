import { Component, computed, inject, input, signal } from '@angular/core';
import { AuthService, signupUrl } from '../../core/auth.service';
import { safeNext } from '../../core/auth.guard';
import { AuthShell } from './auth-shell';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalizePath } from '../../core/i18n';
import { GoogleButton } from './google-button';
import { Navigation } from '../../core/navigation';
import { Onboarding } from '../onboarding/onboarding';

/** /login */
@Component({
  selector: 'app-login-page',
  imports: [AuthShell, GoogleButton, LocalizePath, TranslocoPipe],
  template: `
    <app-auth-shell>
      <section aria-labelledby="login-title">
        <h1 id="login-title">{{ 'auth.login.title' | transloco }}</h1>
        <p class="subtitle">{{ 'auth.login.subtitle' | transloco }}</p>
        @if (returnUrl()) {
          <p class="return-note" role="status">{{ 'auth.login.returnNote' | transloco }}</p>
        }

        <app-google-button class="social" [busy]="googleBusy()" (pressed)="google()" />
        <p class="divider" role="separator">{{ 'auth.or' | transloco }}</p>

        <form (submit)="submit($event)" novalidate>
          <div class="field">
            <label for="login-email">{{ 'auth.email' | transloco }}</label>
            <input id="login-email" name="email" type="email" autocomplete="email" required
              placeholder="you@example.com" [attr.aria-invalid]="!!error() || null"
              [attr.aria-describedby]="error() ? 'login-error' : null"
              [value]="email()" (input)="email.set(value($event))" />
          </div>
          <div class="field">
            <div class="label-row">
              <label for="login-password">{{ 'auth.password' | transloco }}</label>
              <a class="link" [href]="'/reset-password' | lp">{{ 'auth.login.forgot' | transloco }}</a>
            </div>
            <div class="password">
              <input id="login-password" name="password" autocomplete="current-password" required
                [type]="showPassword() ? 'text' : 'password'" [attr.aria-invalid]="!!error() || null"
                [value]="password()" (input)="password.set(value($event))" />
              <button type="button" class="eye" [attr.aria-pressed]="showPassword()"
                [attr.aria-label]="(showPassword() ? 'auth.hidePassword' : 'auth.showPassword') | transloco"
                (click)="showPassword.set(!showPassword())">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M1.5 10S4.5 4.5 10 4.5s8.5 5.5 8.5 5.5-3 5.5-8.5 5.5S1.5 10 1.5 10z" />
                  <circle cx="10" cy="10" r="2.5" />
                  @if (showPassword()) { <path d="M3 3l14 14" /> }
                </svg>
              </button>
            </div>
          </div>
          <button class="primary" type="submit" [disabled]="busy()">
            @if (busy()) { <span class="spinner" aria-hidden="true"></span> {{ 'auth.login.busy' | transloco }} }
            @else { {{ 'auth.login.submit' | transloco }} }
          </button>
          @if (error()) {
            <p class="error" id="login-error" role="alert">{{ error() | transloco }}</p>
          }
        </form>

        <p class="alt">{{ 'auth.login.newHere' | transloco }} <a class="link" [href]="signupHref() | lp">{{ 'auth.login.create' | transloco }}</a></p>
      </section>
    </app-auth-shell>
  `,
  styleUrl: './auth-form.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly navigation = inject(Navigation);
  /** ?returnUrl= from a gated link or the auth guard. */
  readonly returnUrl = input<string>();
  readonly email = signal('');
  readonly password = signal('');
  readonly showPassword = signal(false);
  readonly busy = signal(false);
  readonly googleBusy = signal(false);
  readonly error = signal('');
  readonly signupHref = computed(() =>
    this.returnUrl() ? signupUrl(safeNext(this.returnUrl())) : '/signup',
  );

  async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    if (!this.email().trim() || !this.password()) {
      this.error.set('auth.errors.missing');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      this.rememberReturnUrl();
      await this.auth.signIn(this.email().trim(), this.password());
      await this.navigation.go(safeNext(this.returnUrl()));
    } catch (error) {
      this.error.set(AuthService.message(error, 'auth.errors.loginFailed'));
    } finally {
      this.busy.set(false);
    }
  }

  async google(): Promise<void> {
    if (this.googleBusy()) return;
    this.googleBusy.set(true);
    this.error.set('');
    try {
      this.rememberReturnUrl();
      await this.auth.signInWithGoogle(safeNext(this.returnUrl()));
    } catch (error) {
      this.error.set(AuthService.message(error, 'auth.errors.googleLoginFailed'));
      this.googleBusy.set(false);
    }
  }

  /** A first-time user goes to the returnUrl after the onboarding flow. */
  private rememberReturnUrl(): void {
    Onboarding.rememberReturnUrl(this.returnUrl());
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
