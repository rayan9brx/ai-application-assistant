import { Component, inject } from '@angular/core';
import { AuthService } from '../core/auth.service';
import { APP_NAME } from '../core/brand';
import { Logo } from '../shared/logo';
import { CHECK_HREF, TOOLS_HREF } from '../core/menu-config';

interface FooterLink {
  readonly href: string;
  readonly label: string;
  readonly lang?: string;
}

/**
 * Site footer, on every page except log-in and sign-up. German law requires the imprint and
 * privacy policy to be one click away from every page; the terms sit with them.
 */
@Component({
  selector: 'app-site-footer',
  imports: [Logo],
  template: `
    <footer class="site-footer">
      <div class="inner">
        <div class="top">
          <div class="brand-col">
            <a class="brand" href="/" [attr.aria-label]="appName + ' home'"><app-logo [size]="24" /></a>
            <p class="tagline">Tailor your CV to every job in seconds.</p>
          </div>

          <nav class="col" aria-labelledby="footer-product">
            <h2 class="col-title" id="footer-product">Product</h2>
            <ul role="list">
              <li><a href="/tailor-cv-to-job-description" hreflang="en">Tailor your CV</a></li>
              <li><a [href]="checkHref">CV Checker</a></li>
              <li><a [href]="toolsHref">All tools</a></li>
              <li><a href="/pricing">Pricing</a></li>
              @if (auth.signedIn()) {
                <li><a href="/dashboard">Dashboard</a></li>
              } @else {
                <li><a href="/login">Log in</a></li>
              }
            </ul>
          </nav>

          <nav class="col" aria-labelledby="footer-resources">
            <h2 class="col-title" id="footer-resources">Resources</h2>
            <ul role="list">
              @for (link of resources; track link.href) {
                <li><a [href]="link.href" [attr.hreflang]="link.lang">{{ link.label }}</a></li>
              }
            </ul>
          </nav>

          <nav class="col" aria-labelledby="footer-deutsch" lang="de">
            <h2 class="col-title" id="footer-deutsch">Deutsch</h2>
            <ul role="list">
              @for (link of german; track link.href) {
                <li><a [href]="link.href" [attr.hreflang]="link.lang">{{ link.label }}</a></li>
              }
            </ul>
          </nav>
        </div>

        <div class="bottom">
          <p class="note">© {{ year }} Rezumo</p>
          <nav class="legal" aria-label="Legal">
            <a href="/imprint">Imprint</a><span aria-hidden="true">·</span><a href="/privacy">Privacy</a
            ><span aria-hidden="true">·</span><a href="/terms">Terms</a>
          </nav>
        </div>
      </div>
    </footer>
  `,
  styles: `
    .site-footer { border-top: 1px solid var(--border); background: var(--surface); }
    .inner { width: 100%; max-width: var(--container); margin-inline: auto; padding: 64px var(--gutter) var(--space-6); }
    .top { display: grid; grid-template-columns: minmax(0, 1.6fr) repeat(3, minmax(0, 1fr)); gap: var(--space-6) 48px; padding-bottom: 48px; }
    .brand-col { display: grid; align-content: start; gap: var(--space-3); max-width: 280px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; width: fit-content; color: var(--text); font-weight: 700; text-decoration: none; }
    .tagline { margin: 0; color: var(--text-secondary); font-size: var(--text-sm); line-height: 1.6; }
    .col-title { margin: 0 0 var(--space-3); color: var(--text); font-size: var(--text-sm); font-weight: 600; letter-spacing: 0; }
    ul { display: grid; gap: var(--space-1); margin: 0; padding: 0; list-style: none; }
    nav a { display: inline-flex; min-height: 32px; align-items: center; color: var(--text-secondary); font-size: var(--text-sm); text-decoration: none; transition: color .15s ease; }
    nav a:hover { color: var(--text); }
    nav a:focus-visible, .brand:focus-visible { outline: 2px solid var(--primary-600); outline-offset: 2px; border-radius: 4px; }
    .bottom { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3) var(--space-6); padding-top: var(--space-5); border-top: 1px solid var(--border); }
    .note { margin: 0; color: var(--text-secondary); font-size: var(--text-sm); }
    .legal { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); color: var(--text-secondary); font-size: var(--text-sm); }
    @media (prefers-reduced-motion: reduce) { nav a { transition: none; } }
    @media (max-width: 900px) {
      .top { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .brand-col { grid-column: 1 / -1; }
    }
    @media (max-width: 560px) {
      .inner { padding-block: 48px var(--space-5); }
      .top { grid-template-columns: 1fr; gap: var(--space-5); padding-bottom: 32px; }
      .bottom { flex-direction: column; align-items: flex-start; }
    }
  `,
})
export class SiteFooter {
  readonly appName = APP_NAME;
  readonly auth = inject(AuthService);
  readonly checkHref = CHECK_HREF;
  readonly toolsHref = TOOLS_HREF;
  readonly year = new Date().getFullYear();
  /** The public English guide pages (features/content). */
  readonly resources: readonly FooterLink[] = [
    { href: '/ats-cv-checker', label: 'ATS CV checker', lang: 'en' },
    { href: '/compare/rezumo-vs-chatgpt', label: 'Rezumo vs ChatGPT', lang: 'en' },
  ];
  /** The public German guide pages. */
  readonly german: readonly FooterLink[] = [
    { href: '/de/lebenslauf-an-stellenanzeige-anpassen', label: 'Lebenslauf anpassen', lang: 'de' },
    { href: '/de/lebenslauf-ats-check', label: 'Lebenslauf ATS-Check', lang: 'de' },
    { href: '/de/lebenslauf-werkstudent', label: 'Lebenslauf Werkstudent', lang: 'de' },
  ];
}
