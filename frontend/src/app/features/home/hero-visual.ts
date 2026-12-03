import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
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
  imports: [ScoreRing, TranslocoPipe],
  template: `
    <figure class="visual">
      <figcaption class="sr-only">{{ 'home.heroVisual.caption' | transloco: { from, to } }}</figcaption>
      <div class="cards" aria-hidden="true">
        <div class="card job">
          <p class="label">{{ 'home.heroVisual.jobAd' | transloco }}</p>
          <p class="job-title">{{ job.job | transloco }}</p>
          <p class="meta">{{ job.company }}</p>
          <p class="req">{{ 'home.heroVisual.bring' | transloco }}</p>
          <ul role="list">
            @for (req of requirements; track req) {
              <li><span class="dot"></span><span [innerHTML]="req | transloco"></span></li>
            }
          </ul>
        </div>

        <div class="card cv">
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
          <p class="cv-section">{{ 'home.heroVisual.skills' | transloco }}</p>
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
    </figure>
  `,
  styles: `
    :host { display: block; }
    .visual { position: relative; margin: 0; }
    .cards { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 1.4fr); align-items: center; gap: 0; }
    .card { padding: 24px; border: 1px solid var(--card-border); border-radius: var(--radius-card); background: var(--surface); box-shadow: var(--shadow-md); }
    .job { margin-right: -56px; transform: rotate(-2deg); }
    .cv { position: relative; z-index: 1; padding: 28px; color: var(--text); }
    .label { display: inline-flex; padding: 2px 10px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-soft-text); font-size: var(--fs-caption); font-weight: 700; text-transform: uppercase; letter-spacing: .05em; }
    .job-title { margin-top: 12px; font-size: var(--fs-body); font-weight: 600; line-height: 1.3; }
    .meta { color: var(--text-secondary); font-size: var(--fs-caption); }
    .req { margin-top: 14px; color: var(--text-secondary); font-size: var(--fs-caption); font-weight: 600; }
    ul { display: grid; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; font-size: var(--fs-small); color: var(--text-secondary); }
    li { display: flex; align-items: center; gap: 8px; }
    li b { color: var(--text); font-weight: 600; }
    .dot { flex: none; width: 5px; height: 5px; border-radius: 50%; background: var(--border-strong); }
    .cv-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid var(--border); }
    .cv-head > div { min-width: 0; }
    .cv-name, .cv .meta { white-space: nowrap; }
    .cv-name { font-size: var(--fs-body-lg); font-weight: 700; letter-spacing: -.02em; }
    .ring { --ring-font: 19px; --ring-stroke: 3.4; flex: none; width: 76px; height: 76px; }
    .line { display: block; height: 8px; margin-top: 10px; border-radius: 4px; background: var(--surface-raised); }
    .w90 { width: 90%; } .w75 { width: 75%; } .w82 { width: 82%; } .w60 { width: 60%; } .w70 { width: 70%; }
    .cv-section { margin-top: 16px; color: var(--text-secondary); font-size: var(--fs-caption); font-weight: 700; text-transform: uppercase; letter-spacing: .05em; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 6px; }
    .chip { padding: 4px 11px; border-radius: 999px; font-size: var(--fs-small); font-weight: 600; }
    .chip.base { background: var(--surface-raised); color: var(--text-secondary); }
    .chip.added { background: var(--success-bg); color: var(--success-text); opacity: 0; transform: scale(.8); transition: opacity .35s ease, transform .35s cubic-bezier(.3, 1.5, .5, 1); }
    .chip.added.on { opacity: 1; transform: none; }
    @media (max-width: 560px) {
      .cards { grid-template-columns: minmax(0, 1fr); }
      .job { margin: 0 24px -24px 0; transform: rotate(-1.5deg); }
      .cv { min-width: 0; margin-left: 24px; padding: 22px; }
      .cv-head { flex-wrap: wrap; }
    }
    @media (prefers-reduced-motion: reduce) { .chip.added { transition: none; } }
  `,
})
export class HeroVisual {
  readonly job = SAMPLE_TAILOR;
  readonly from = SAMPLE_ATS_SCORE.from;
  readonly to = SAMPLE_ATS_SCORE.to;
  readonly added = ADDED;
  readonly requirements = [1, 2, 3, 4].map((n) => `home.heroVisual.req${n}`);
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
