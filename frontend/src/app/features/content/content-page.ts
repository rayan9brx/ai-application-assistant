import { Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { CHECK_HREF } from '../../core/menu-config';
import { Faq } from '../pricing/faq';
import { CONTENT_PAGES, ContentPageId } from './content-pages';

const TAILOR_HREF = '/tailor';

/** A public guide page (see content-pages.ts), chosen by the route's `contentPage` data. */
@Component({
  selector: 'app-content-page',
  imports: [Faq],
  template: `
    @let p = page();
    <article class="guide" [attr.lang]="p.lang">
      <header class="intro">
        <p class="pill-badge">{{ p.pill }}</p>
        <h1>{{ p.title }}</h1>
        <p class="answer">{{ p.answer }}</p>
      </header>

      @for (section of p.sections; track section.heading) {
        <section class="section">
          <h2>{{ section.heading }}</h2>
          @for (paragraph of section.paragraphs ?? []; track $index) {
            <p>{{ paragraph }}</p>
          }
          @if (section.steps) {
            <ol>
              @for (step of section.steps; track $index) {
                <li>{{ step }}</li>
              }
            </ol>
          }
          @if (section.bullets) {
            <ul>
              @for (bullet of section.bullets; track $index) {
                <li>{{ bullet }}</li>
              }
            </ul>
          }
          @if (section.table; as table) {
            <div class="table-wrap">
              <table>
                <caption>{{ table.caption }}</caption>
                <thead>
                  <tr>
                    @for (header of table.headers; track $index) {
                      <th scope="col">{{ header }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of table.rows; track $index) {
                    <tr>
                      @for (cell of row; track $index; let first = $first) {
                        @if (first) {
                          <th scope="row">{{ cell }}</th>
                        } @else {
                          <td>{{ cell }}</td>
                        }
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }

      <section class="section faq" aria-labelledby="guide-faq-title">
        <h2 id="guide-faq-title">{{ p.faqTitle }}</h2>
        <app-faq [items]="p.faq" />
      </section>

      <section class="cta-banner" aria-labelledby="guide-cta-title">
        <h2 id="guide-cta-title">{{ p.cta.title }}</h2>
        <a class="cta" [href]="ctaHref()">{{ p.cta.label }}</a>
      </section>
    </article>
  `,
  styles: `
    :host { display: block; padding-bottom: var(--space-7); }
    .guide { max-width: 760px; margin-inline: auto; }
    .intro { padding-block: 72px 16px; }
    h1 { margin-top: 20px; font-size: clamp(2.25rem, 5vw, 3.5rem); font-weight: 700; line-height: 1.06; letter-spacing: -.04em; text-wrap: balance; }
    .answer { margin-top: 20px; color: var(--text-secondary); font-size: 1.1875rem; line-height: 1.6; }
    .section { margin-top: 56px; color: var(--text-secondary); font-size: 1rem; line-height: 1.7; }
    .section h2 { margin-bottom: var(--space-3); color: var(--text); font-size: clamp(1.5rem, 2.8vw, 1.875rem); font-weight: 700; letter-spacing: -.02em; }
    .section p + p { margin-top: var(--space-3); }
    ol, ul { display: grid; gap: var(--space-2); margin: 0; padding-left: 1.4em; }
    li { padding-left: .25em; }
    li::marker { color: var(--accent); }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: var(--text-sm); }
    caption { padding-bottom: var(--space-2); color: var(--text-muted); text-align: left; }
    th, td { padding: 10px 12px; border: 1px solid var(--border); text-align: left; vertical-align: top; }
    thead th { background: var(--surface-muted); color: var(--text); }
    tbody th { color: var(--text); font-weight: 600; }
    .cta-banner { display: flex; flex-direction: column; align-items: center; gap: 24px; margin-top: 80px; padding: 56px 32px; border-radius: 28px; background: var(--surface-muted); color: var(--text); text-align: center; }
    .cta-banner h2 { max-width: 22ch; font-size: clamp(1.75rem, 3.6vw, 2.5rem); font-weight: 700; line-height: 1.1; letter-spacing: -.03em; text-wrap: balance; }
    @media (max-width: 520px) {
      .intro { padding-top: 48px; }
      .cta-banner { padding: 40px 20px; border-radius: 20px; }
      .cta-banner .cta { width: 100%; }
    }
  `,
})
export class ContentPage {
  private readonly auth = inject(AuthService);
  /** From the route's data. */
  readonly contentPage = input.required<ContentPageId>();
  readonly page = computed(() => CONTENT_PAGES[this.contentPage()]);
  /** The app is for signed-in users; guests go through sign-up first. */
  readonly ctaHref = computed(() => this.auth.gate(this.page().cta.target === 'tailor' ? TAILOR_HREF : CHECK_HREF));
}
