import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { I18n, LocalizePath } from '../core/i18n';
import { langOf } from '../core/i18n-paths';
import { LangSwitch } from './lang-switch';
import { AuthService } from '../core/auth.service';
import { APP_NAME } from '../core/brand';
import { Logo } from '../shared/logo';

interface FooterLink {
  readonly href: string;
  /** A translation key, or with `raw` the label itself (the German guide names). */
  readonly label: string;
  readonly raw?: boolean;
}

interface FooterColumn {
  readonly id: string;
  readonly title: string;
  readonly links: readonly FooterLink[];
}

/**
 * Site footer, on every page except log-in and sign-up. German law requires the imprint and
 * privacy policy to be one click away from every page; the terms sit with them.
 */
@Component({
  selector: 'app-site-footer',
  imports: [LangSwitch, LocalizePath, Logo, TranslocoPipe],
  template: `
    <footer class="site-footer">
      <div class="inner">
        <div class="top">
          <div class="brand-col">
            <a class="brand" [href]="'/' | lp" [attr.aria-label]="'common.home' | transloco: { name: appName }"><app-logo [size]="24" /></a>
            <p class="tagline">{{ 'footer.tagline' | transloco }}</p>
          </div>

          <div class="cols">
            @for (col of columns; track col.id) {
              <nav class="col" [attr.aria-labelledby]="'footer-' + col.id">
                <h2 class="col-title" [id]="'footer-' + col.id">{{ col.title | transloco }}</h2>
                <ul role="list">
                  @for (link of col.links; track link.href) {
                    <li>
                      <a [href]="link.href | lp" [attr.hreflang]="otherLang(link)" [attr.lang]="otherLang(link)">{{
                        link.raw ? link.label : (link.label | transloco)
                      }}</a>
                    </li>
                  }
                  @if (col.id === 'product' && auth.signedIn()) {
                    <li><a [href]="'/dashboard' | lp">{{ 'common.dashboard' | transloco }}</a></li>
                  }
                </ul>
              </nav>
            }
          </div>
        </div>

        <div class="bottom">
          <p class="note">© {{ year }} Rezumo · {{ 'footer.madeIn' | transloco }}</p>
          <app-lang-switch />
          <p class="beta">{{ 'footer.beta' | transloco }}</p>
        </div>
      </div>
    </footer>
  `,
  styles: `
    .site-footer { border-top: 1px solid var(--border); background: var(--bg); }
    .inner { width: 100%; max-width: var(--container); margin-inline: auto; padding: var(--section-pad) var(--gutter) var(--space-6); }
    .top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 48px 64px; padding-bottom: 64px; }
    .brand-col { display: grid; align-content: start; gap: 16px; max-width: 280px; }
    .brand { display: inline-flex; align-items: center; width: fit-content; color: var(--text); text-decoration: none; }
    .tagline { margin: 0; color: var(--text-secondary); font-size: var(--fs-body); line-height: 1.6; }
    .cols { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 40px 32px; }
    .col-title { margin: 0 0 var(--space-4); color: var(--text-secondary); font-size: var(--fs-caption); font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
    ul { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
    nav a { display: inline-flex; min-height: 32px; align-items: center; color: var(--text); font-size: var(--fs-body); text-decoration: none; transition: color .15s ease; }
    nav a:hover { color: var(--accent); }
    nav a:focus-visible, .brand:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; border-radius: var(--radius-sm); }
    .bottom { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding-top: 24px; border-top: 1px solid var(--border); }
    .note { margin: 0; color: var(--text-secondary); font-size: var(--fs-small); }
    .beta { margin: 0; color: var(--text-secondary); font-size: var(--fs-caption); font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
    @media (prefers-reduced-motion: reduce) { nav a { transition: none; } }
    @media (max-width: 960px) {
      .top { grid-template-columns: minmax(0, 1fr); }
    }
    @media (max-width: 640px) {
      .inner { padding-block: var(--section-pad) var(--space-6); }
      .top { padding-bottom: 40px; }
      .cols { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `,
})
export class SiteFooter {
  readonly appName = APP_NAME;
  readonly auth = inject(AuthService);
  private readonly i18n = inject(I18n);
  readonly year = new Date().getFullYear();
  readonly columns: readonly FooterColumn[] = [
    {
      id: 'product',
      title: 'footer.product',
      links: [
        { href: '/tailor-cv-to-job-description', label: 'footer.tailorCv' },
        { href: '/ats-cv-checker', label: 'footer.atsChecker' },
        { href: '/tools/ai-cv-builder', label: 'footer.cvBuilder' },
        { href: '/templates', label: 'footer.templates' },
      ],
    },
    {
      id: 'resources',
      title: 'footer.resources',
      links: [
        { href: '/compare/rezumo-vs-chatgpt', label: 'footer.vsChatgpt' },
        { href: '/de/lebenslauf-an-stellenanzeige-anpassen', label: 'Lebenslauf anpassen', raw: true },
        { href: '/de/lebenslauf-ats-check', label: 'Lebenslauf ATS-Check', raw: true },
        { href: '/de/lebenslauf-werkstudent', label: 'Lebenslauf Werkstudent', raw: true },
      ],
    },
    {
      id: 'company',
      title: 'footer.company',
      links: [
        { href: '/pricing', label: 'footer.pricing' },
        { href: '/#faq', label: 'footer.faq' },
        { href: 'mailto:brx.rayan@gmail.com', label: 'footer.contact' },
      ],
    },
    {
      id: 'legal',
      title: 'footer.legal',
      links: [
        { href: '/imprint', label: 'footer.imprint' },
        { href: '/privacy', label: 'footer.privacy' },
        { href: '/terms', label: 'footer.terms' },
      ],
    },
  ];

  /** Links to a page in the other language (a guide that exists in one language only) say so. */
  otherLang(link: FooterLink): string | null {
    if (!link.href.startsWith('/')) return null;
    const lang = langOf(this.i18n.path(link.href));
    return lang === this.i18n.lang() ? null : lang;
  }
}
