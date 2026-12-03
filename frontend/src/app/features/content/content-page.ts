import { Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { LocalizePath } from '../../core/i18n';
import { CHECK_HREF } from '../../core/menu-config';
import { Faq } from '../pricing/faq';
import { CONTENT_PAGES, ContentPageId } from './content-pages';

const TAILOR_HREF = '/tailor';

/** A public guide page (see content-pages.ts), chosen by the route's `contentPage` data. */
@Component({
  selector: 'app-content-page',
  imports: [Faq, LocalizePath],
  template: `
    @let p = page();
    <article class="guide" [attr.lang]="p.lang">
      <header class="intro">
        <p class="eyebrow">{{ p.pill }}</p>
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
        <app-faq [items]="p.faq" [translate]="false" />
      </section>

      <section class="cta-banner" aria-labelledby="guide-cta-title">
        <h2 id="guide-cta-title">{{ p.cta.title }}</h2>
        <a class="cta" [href]="ctaHref() | lp">{{ p.cta.label }}</a>
      </section>
    </article>
  `,
  styles: `
    :host { display: block; padding-bottom: var(--space-7); }
    .guide { max-width: 760px; margin-inline: auto; }
    .intro { padding-block: var(--section-pad) var(--space-4); }
    h1 { margin-top: var(--section-head-gap); font-size: var(--fs-display); font-weight: 700; line-height: 1.05; letter-spacing: -.02em; text-wrap: balance; }
    .answer { margin-top: var(--section-head-gap); color: var(--text-secondary); font-size: var(--fs-body-lg); line-height: 1.6; }
    .section { margin-top: var(--space-7); color: var(--text-secondary); font-size: var(--fs-body); line-height: 1.7; }
    .section h2 { margin-bottom: var(--space-3); color: var(--text); font-size: var(--fs-h3); font-weight: 600; }
    .section p + p { margin-top: var(--space-3); }
    ol, ul { display: grid; gap: var(--space-2); margin: 0; padding-left: 1.4em; }
    li { padding-left: .25em; }
    li::marker { color: var(--accent); }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: var(--fs-small); }
    caption { padding-bottom: var(--space-2); color: var(--text-muted); text-align: left; }
    th, td { padding: 10px 12px; border: 1px solid var(--border); text-align: left; vertical-align: top; }
    thead th { background: var(--surface-muted); color: var(--text); }
    tbody th { color: var(--text); font-weight: 600; }
    .cta-banner { display: flex; flex-direction: column; align-items: center; gap: var(--space-6); margin-top: var(--section-pad); padding: var(--section-pad) var(--space-6); border-radius: var(--radius-box); background: var(--section-tint); color: var(--text); text-align: center; }
    .cta-banner h2 { max-width: 22ch; font-size: var(--fs-h2); font-weight: 700; line-height: 1.1; letter-spacing: -.015em; text-wrap: balance; }
    @media (max-width: 520px) {
      .cta-banner { padding-inline: var(--space-5); }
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
