import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { prefersReducedMotion } from '../../core/in-view';
import { ScoreRing } from '../../shared/score-ring';
import { SAMPLE_ATS_SCORE, SAMPLE_TAILOR } from './home-samples';

const COUNT_MS = 1800;
const START_DELAY_MS = 500;
const ADDED = ['React', 'Scrum', 'CI/CD'];

/**
 * Hero visual: a job ad card next to a CV card. The CV's score ring climbs from 47 to 89 and the
 * keywords it gains pop in one by one. Sample data, labelled "Example".
 */
@Component({
  selector: 'app-hero-visual',
  imports: [ScoreRing],
  template: `
    <figure class="visual">
      <figcaption class="sr-only">
        Example only: after tailoring to a job ad, the CV's ATS score rises from {{ from }} to {{ to }}
        and the keywords React, Scrum and CI/CD are added.
      </figcaption>
      <div class="cards" aria-hidden="true">
        <div class="card job">
          <p class="label">Job ad</p>
          <p class="job-title">{{ job.job }}</p>
          <p class="meta">{{ job.company }}</p>
          <p class="req">What you bring</p>
          <ul role="list">
            <li><span class="dot"></span>3+ years with <b>React</b></li>
            <li><span class="dot"></span>Experience in <b>Scrum</b> teams</li>
            <li><span class="dot"></span><b>CI/CD</b> pipelines</li>
            <li><span class="dot"></span>Good English, German a plus</li>
          </ul>
        </div>

        <div class="card cv theme-light">
          <div class="cv-head">
            <div>
              <p class="cv-name">Taylor Brooks</p>
              <p class="meta">Frontend Developer · Hamburg</p>
            </div>
            <app-score-ring class="ring" [value]="score()" />
          </div>
          <span class="line w90"></span>
          <span class="line w75"></span>
          <span class="line w82"></span>
          <p class="cv-section">Skills</p>
          <ul class="chips" role="list">
            <li class="chip base">TypeScript</li>
            <li class="chip base">SQL</li>
            @for (k of added; track k; let i = $index) {
              <li class="chip added" [class.on]="shown(i)">+ {{ k }}</li>
            }
          </ul>
          <span class="line w60"></span>
          <span class="line w70"></span>
        </div>
      </div>
      <p class="note" aria-hidden="true">Example</p>
    </figure>
  `,
  styles: `
    :host { display: block; }
    .visual { position: relative; margin: 0; }
    .note { margin-top: 16px; color: var(--text-secondary); font-size: .75rem; text-align: center; }
    .cards { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); align-items: center; gap: 0; }
    .card { padding: 24px; border: 1px solid var(--border); border-radius: 20px; background: var(--surface); box-shadow: var(--shadow-lg); }
    .job { margin-right: -28px; transform: rotate(-2deg); }
    .cv { position: relative; z-index: 1; padding: 28px; color: var(--text); }
    .label { display: inline-flex; padding: 2px 10px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-soft-text); font-size: .6875rem; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; }
    .job-title { margin-top: 12px; font-size: 1.0625rem; font-weight: 650; line-height: 1.3; }
    .meta { color: var(--text-secondary); font-size: .75rem; }
    .req { margin-top: 14px; color: var(--text-secondary); font-size: .75rem; font-weight: 600; }
    ul { display: grid; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; font-size: .8125rem; color: var(--text-secondary); }
    li { display: flex; align-items: center; gap: 8px; }
    li b { color: var(--text); font-weight: 650; }
    .dot { flex: none; width: 5px; height: 5px; border-radius: 50%; background: var(--border-strong); }
    .cv-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid var(--border); }
    .cv-name { font-size: 1.1875rem; font-weight: 700; letter-spacing: -.02em; }
    .ring { --ring-font: 19px; --ring-stroke: 3.4; flex: none; width: 76px; height: 76px; }
    .line { display: block; height: 8px; margin-top: 10px; border-radius: 4px; background: var(--surface-raised); }
    .w90 { width: 90%; } .w75 { width: 75%; } .w82 { width: 82%; } .w60 { width: 60%; } .w70 { width: 70%; }
    .cv-section { margin-top: 16px; color: var(--text-secondary); font-size: .75rem; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 6px; }
    .chip { padding: 4px 11px; border-radius: 999px; font-size: .8125rem; font-weight: 600; }
    .chip.base { background: var(--surface-raised); color: var(--text-secondary); }
    .chip.added { background: var(--success-bg); color: var(--success-text); opacity: 0; transform: scale(.8); transition: opacity .35s ease, transform .35s cubic-bezier(.3, 1.5, .5, 1); }
    .chip.added.on { opacity: 1; transform: none; }
    @media (max-width: 560px) {
      .cards { grid-template-columns: minmax(0, 1fr); }
      .job { margin: 0 24px -24px 0; transform: rotate(-1.5deg); }
      .cv { margin-left: 24px; }
    }
    @media (prefers-reduced-motion: reduce) { .chip.added { transition: none; } }
  `,
})
export class HeroVisual {
  readonly job = SAMPLE_TAILOR;
  readonly from = SAMPLE_ATS_SCORE.from;
  readonly to = SAMPLE_ATS_SCORE.to;
  readonly added = ADDED;
  readonly score = signal<number>(SAMPLE_ATS_SCORE.from);
  private readonly progress = computed(() => (this.score() - this.from) / (this.to - this.from));

  constructor() {
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    inject(DestroyRef).onDestroy(() => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    });
    afterNextRender(() => {
      if (prefersReducedMotion()) {
        this.score.set(this.to);
        return;
      }
      timer = setTimeout(() => {
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / COUNT_MS);
          this.score.set(this.from + (this.to - this.from) * (1 - (1 - t) ** 3));
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      }, START_DELAY_MS);
    });
  }

  /** Each keyword appears as the score passes its share of the climb. */
  shown(index: number): boolean {
    return this.progress() >= (index + 1) / (this.added.length + 0.5);
  }
}
