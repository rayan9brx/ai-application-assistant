import { ChangeDetectionStrategy, Component, afterNextRender } from '@angular/core';
import { AuthPreview } from './auth-preview';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalizePath } from '../../core/i18n';
import { APP_NAME } from '../../core/brand';
import { Logo } from '../../shared/logo';

/** Full-screen layout of /login and /signup: logo, the projected form, product preview. */
@Component({
  selector: 'app-auth-shell',
  imports: [AuthPreview, LocalizePath, Logo, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="logo" [href]="'/' | lp" [attr.aria-label]="'common.home' | transloco: { name: appName }"><app-logo [size]="26" /></a>
    <div class="form-side">
      <div class="form-wrap"><ng-content /></div>
      <!-- No site footer here, but German law wants these one click away from every page. -->
      <nav class="legal" [attr.aria-label]="'shell.legal' | transloco">
        <a [href]="'/imprint' | lp">{{ 'footer.imprint' | transloco }}</a><span aria-hidden="true">·</span
        ><a [href]="'/privacy' | lp">{{ 'footer.privacy' | transloco }}</a><span aria-hidden="true">·</span
        ><a [href]="'/terms' | lp">{{ 'footer.terms' | transloco }}</a>
      </nav>
    </div>
    <div class="preview-side">
      <app-auth-preview />
    </div>
  `,
  styles: `
    :host {
      position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      min-height: 100vh; min-height: 100dvh; overflow: hidden;
      background: var(--bg);
      color: var(--text);
    }
    .logo {
      position: absolute; top: 28px; left: 36px; z-index: 2; display: inline-flex;
      align-items: center; gap: 10px; color: var(--text); font-size: 1.05rem; font-weight: 650;
      text-decoration: none; letter-spacing: -.2px;
    }
    .logo:hover { color: var(--text); }
    .logo:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; border-radius: 6px; }
    .form-side { display: grid; grid-template-rows: 1fr auto; justify-items: center; align-items: center; gap: 32px; padding: 104px 32px 28px; }
    .legal { display: flex; gap: 8px; color: var(--text-muted); font-size: 12px; }
    .legal a { color: var(--text-muted); text-decoration: none; }
    .legal a:hover { color: var(--text); text-decoration: underline; }
    .legal a:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; border-radius: 4px; }
    .form-wrap { width: min(360px, 100%); }
    .preview-side { display: flex; align-items: center; padding: 64px 0 112px 48px; }
    @media (max-width: 960px) {
      :host { grid-template-columns: 1fr; }
      .preview-side { display: none; }
      .form-side { padding: 96px 20px 24px; }
      .logo { top: 24px; left: 20px; }
    }
  `,
})
export class AuthShell {
  readonly appName = APP_NAME;
  constructor() {
    // A guard redirect (e.g. a guest clicking a /check link) keeps the old scroll position.
    afterNextRender(() => scrollTo({ top: 0, behavior: 'instant' }));
  }
}
