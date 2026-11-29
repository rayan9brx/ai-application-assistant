import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { TEMPLATES_HREF } from '../../core/cv-templates';
import { CvPreview } from '../../shared/cv-preview';
import { ScoreRing } from '../../shared/score-ring';
import { AtsScoreMock } from './ats-score-mock';
import { SAMPLE_TAILOR } from './home-samples';
import { SAMPLE_ATS_CV } from './problem-section';
import { Reveal } from './reveal';
import { SectionHead } from './section-head';

/** Sample tailoring result for the first block; an illustration, not a real result. */
const TAILOR_CHANGES = [
  { before: 'Worked on the backend sometimes.', after: 'Built REST APIs in Node.js for the customer dashboard.' },
  { before: 'Helped with different projects.', after: 'Shipped features in a Scrum team with CI/CD on GitHub Actions.' },
];
const TAILOR_KEYWORDS = ['REST APIs', 'Scrum', 'CI/CD'];
const BREAKDOWN = [
  { label: 'Keywords', value: 'Some missing', tone: 'mid' },
  { label: 'Layout', value: 'Readable', tone: 'high' },
  { label: 'Sections', value: 'All found', tone: 'high' },
  { label: 'Skills', value: 'Not parsed', tone: 'low' },
];

/** Three alternating feature blocks (text and visual swap sides), each with a Try it button. */
@Component({
  selector: 'app-features-section',
  imports: [AtsScoreMock, CvPreview, Reveal, ScoreRing, SectionHead],
  template: `
    <section id="features" aria-labelledby="features-title">
      <app-section-head pill="Features" title="Everything you need for one application" headingId="features-title" />

      <div class="block">
        <div class="copy">
          <h3>Tailor to any job</h3>
          <p>Paste a job ad and Rezumo rewrites your CV to match it. You see your match score, which keywords were added, and every change to accept or reject.</p>
          <ul class="points" role="list">
            <li>Match score for the job ad</li>
            <li>Missing keywords added where they fit</li>
            <li>Every change visible, you decide</li>
          </ul>
          <a class="cta cta-small" [href]="tailorHref()">Try it</a>
        </div>
        <div class="visual" appReveal>
          @defer (on viewport) {
            <figure class="mock">
              <figcaption class="sr-only">Example only: the CV matches the job ad {{ tailor.match }}% after tailoring, with keywords added and changes to review.</figcaption>
              <div aria-hidden="true">
                <div class="mock-head">
                  <div>
                    <p class="mock-title">{{ tailor.job }}</p>
                    <p class="mock-meta">{{ tailor.company }}</p>
                  </div>
                  <app-score-ring class="ring" [value]="tailor.match" suffix="%" />
                </div>
                <p class="group">Keywords added <span class="example-badge">Example</span></p>
                <ul class="chips" role="list">
                  @for (k of keywords; track k) { <li class="chip">+ {{ k }}</li> }
                </ul>
                <p class="group">Changes to review</p>
                @for (c of changes; track c.before) {
                  <div class="change">
                    <p class="old">{{ c.before }}</p>
                    <p class="new">{{ c.after }}</p>
                    <div class="change-actions">
                      <span class="accept">Accept</span>
                      <span class="reject">Reject</span>
                    </div>
                  </div>
                }
              </div>
            </figure>
          } @placeholder {
            <div class="placeholder" aria-hidden="true"></div>
          }
        </div>
      </div>

      <div class="block swap">
        <div class="copy">
          <h3>ATS score in seconds</h3>
          <p>Upload your CV and see how an Applicant Tracking System reads it: a score, a breakdown of what works and what doesn’t, and the keywords you’re missing.</p>
          <ul class="points" role="list">
            <li>Score from 0 to 100</li>
            <li>Breakdown of keywords, layout and sections</li>
            <li>Missing keywords from the job ad</li>
          </ul>
          <a class="cta cta-small" [href]="checkHref()">Try it</a>
        </div>
        <div class="visual" appReveal (revealed)="startAts($event)">
          @defer (on viewport) {
            <div class="stack">
              <app-ats-score-mock [play]="atsPlaying()" [animate]="atsAnimate()" />
              <figure class="mock breakdown">
                <figcaption class="group">Score breakdown <span class="example-badge">Example</span></figcaption>
                <ul role="list">
                  @for (row of breakdown; track row.label) {
                    <li><span>{{ row.label }}</span><b [attr.data-tone]="row.tone">{{ row.value }}</b></li>
                  }
                </ul>
              </figure>
            </div>
          } @placeholder {
            <div class="placeholder" aria-hidden="true"></div>
          }
        </div>
      </div>

      <div class="block">
        <div class="copy">
          <h3>A clean, ATS-friendly PDF</h3>
          <p>Pick a template that recruiters and ATS software both read well, including the tabular German Lebenslauf, and download a ready PDF.</p>
          <ul class="points" role="list">
            <li>Simple layouts any ATS can parse</li>
            <li>German and English CVs</li>
            <li>Download as PDF in one click</li>
          </ul>
          <a class="cta cta-small" [href]="templatesHref">Try it</a>
        </div>
        <div class="visual" appReveal>
          @defer (on viewport) {
            <div class="paper-wrap">
              <span class="example-badge paper-badge">Example</span>
              <article app-cv-preview class="paper" [cv]="cv" caption="Example CV template preview"></article>
              <p class="pdf" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5" /></svg>
                <span>{{ tailor.file }}</span>
                <span class="pdf-tag">ATS-friendly</span>
              </p>
            </div>
          } @placeholder {
            <div class="placeholder" aria-hidden="true"></div>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    section { display: grid; gap: 96px; }
    app-section-head { margin-bottom: -48px; }
    .block { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); align-items: center; gap: 64px; }
    .swap .copy { order: 2; }
    .copy { display: grid; justify-items: start; gap: 16px; }
    h3 { font-size: clamp(1.5rem, 2.6vw, 2rem); font-weight: 700; letter-spacing: -.03em; line-height: 1.15; }
    .copy > p { color: var(--text-secondary); font-size: var(--text-lg); line-height: 1.55; text-wrap: pretty; }
    .points { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; color: var(--text); }
    .points li { display: flex; gap: 10px; }
    .points li::before { content: ''; flex: none; width: 6px; height: 6px; margin-top: .6em; border-radius: 50%; background: var(--accent); }
    .copy .cta { margin-top: 8px; }
    .visual { min-width: 0; }
    .placeholder { min-height: 420px; border-radius: 20px; background: var(--surface-muted); }

    .mock { margin: 0; padding: 22px; border: 1px solid var(--border); border-radius: 20px; background: var(--surface); box-shadow: var(--shadow-lg); }
    .mock-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-bottom: 16px; border-bottom: 1px solid var(--border); }
    .mock-title { font-weight: 650; }
    .mock-meta { color: var(--text-secondary); font-size: .8125rem; }
    .ring { --ring-font: 17px; --ring-stroke: 3.4; flex: none; width: 72px; height: 72px; }
    .group { display: flex; align-items: center; gap: 8px; margin: 18px 0 10px; color: var(--text-secondary); font-size: .8125rem; font-weight: 600; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .chip { padding: 4px 12px; border-radius: 999px; background: var(--success-bg); color: var(--success-text); font-size: .8125rem; font-weight: 600; }
    .change { padding: 12px 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg); }
    .change + .change { margin-top: 10px; }
    .old { color: var(--text-muted); font-size: .8125rem; text-decoration: line-through; }
    .new { margin-top: 4px; color: var(--text); font-size: .875rem; font-weight: 550; }
    .change-actions { display: flex; gap: 8px; margin-top: 10px; }
    .accept, .reject { padding: 3px 12px; border-radius: 999px; font-size: .75rem; font-weight: 600; }
    .accept { background: var(--button-bg); color: var(--button-text); }
    .reject { border: 1px solid var(--border-strong); color: var(--text-secondary); }

    .stack { display: grid; gap: 16px; }
    .breakdown { padding: 18px 22px; }
    .breakdown .group { margin-top: 0; }
    .breakdown ul { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .breakdown li { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: .875rem; }
    .breakdown b { padding: 2px 10px; border-radius: 999px; font-size: .75rem; }
    b[data-tone='high'] { background: var(--success-bg); color: var(--success-text); }
    b[data-tone='mid'] { background: var(--warning-bg); color: var(--warning-text); }
    b[data-tone='low'] { background: var(--danger-bg); color: var(--danger-text); }

    .paper-wrap { position: relative; padding: 28px 28px 20px; border: 1px solid var(--border); border-radius: 20px; background: var(--surface-muted); }
    .paper-badge { position: absolute; top: 12px; right: 14px; z-index: 1; background: var(--surface); }
    .paper { max-height: 420px; overflow: hidden; padding: 28px 26px; border-radius: 6px; box-shadow: var(--shadow-lg); -webkit-mask-image: linear-gradient(var(--black) 80%, transparent); mask-image: linear-gradient(var(--black) 80%, transparent); }
    .pdf { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); font-size: .8125rem; font-weight: 600; }
    .pdf svg { flex: none; width: 18px; height: 18px; fill: none; stroke: var(--accent); stroke-width: 1.8; stroke-linejoin: round; }
    .pdf span:first-of-type { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pdf-tag { margin-left: auto; padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-soft-text); font-size: .6875rem; white-space: nowrap; }

    @media (max-width: 900px) {
      section { gap: 72px; }
      app-section-head { margin-bottom: -32px; }
      .block { grid-template-columns: minmax(0, 1fr); gap: 32px; }
      .swap .copy { order: 0; }
      .visual { max-width: 560px; width: 100%; margin-inline: auto; }
    }
    @media (max-width: 520px) { .copy .cta { width: 100%; } .paper-wrap { padding: 20px 14px 14px; } }
  `,
})
export class FeaturesSection {
  private readonly auth = inject(AuthService);
  readonly tailorHref = computed(() => this.auth.gate('/tailor'));
  readonly checkHref = this.auth.startHref;
  readonly templatesHref = TEMPLATES_HREF;
  readonly tailor = SAMPLE_TAILOR;
  readonly changes = TAILOR_CHANGES;
  readonly keywords = TAILOR_KEYWORDS;
  readonly breakdown = BREAKDOWN;
  /** The sample CV without the problem section's "flagged" marks: a finished CV. */
  readonly cv = {
    ...SAMPLE_ATS_CV,
    skillsFlagged: false,
    roles: SAMPLE_ATS_CV.roles.map((role) => ({ ...role, bullets: role.bullets.map(({ text }) => ({ text })) })),
  };
  readonly atsPlaying = signal(false);
  readonly atsAnimate = signal(true);

  startAts(animate: boolean): void {
    this.atsAnimate.set(animate);
    this.atsPlaying.set(true);
  }
}
