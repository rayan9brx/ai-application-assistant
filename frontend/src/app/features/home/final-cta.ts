import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { scoreTone } from '../../core/score-tone';
import { Reveal } from './reveal';

const MATCH_SCORE = 89;

/** The closing call to action: copy on the left, an example tailored CV with its job match on the right. */
@Component({
  selector: 'app-final-cta',
  hostDirectives: [Reveal],
  template: `
    <section class="final" aria-labelledby="final-title">
      <div class="copy">
        <h2 id="final-title">Your next interview starts with a better CV.</h2>
        <p class="sub">Tailor your CV to every job in about a minute. Free during beta.</p>
        <div class="actions">
          <a class="btn primary" [href]="tailorHref()">Tailor my CV for free</a>
          <a class="btn ghost" href="/pricing">See pricing</a>
        </div>
      </div>

      <div class="visual" aria-hidden="true">
        <div class="sheet back-2"></div>
        <div class="sheet back-1"></div>
        <article class="sheet page">
          <header class="cv-head">
            <p class="cv-name">Lena Hoffmann</p>
            <p class="cv-role">Frontend Developer</p>
            <p class="cv-contact">Magdeburg · lena.hoffmann&#64;example.com · +49 151 2345 6789 · linkedin.com/in/lenahoffmann</p>
          </header>

          <p class="cv-section">Profile</p>
          <p class="cv-text">
            Frontend developer with 4 years of experience building fast, accessible web apps in
            <mark>React</mark> and <mark>TypeScript</mark>. Used to working in cross-functional
            <mark>Scrum</mark> teams and shipping features end to end.
          </p>

          <p class="cv-section">Experience</p>
          <div class="cv-job">
            <p class="cv-job-head"><strong>Frontend Developer</strong>, Elbsoft GmbH<span>03/2022 – today</span></p>
            <ul>
              <li>Rebuilt the customer portal in <mark>React</mark> and <mark>TypeScript</mark>, cutting load time by 38%.</li>
              <li>Connected 12 <mark>REST APIs</mark> to a shared data layer used by three product teams.</li>
              <li>Ran sprint reviews as part of a 7-person <mark>Scrum</mark> team.</li>
            </ul>
          </div>
          <div class="cv-job">
            <p class="cv-job-head"><strong>Junior Web Developer</strong>, Mediahaus Nord<span>09/2020 – 02/2022</span></p>
            <ul>
              <li>Built responsive landing pages and a component library for 20+ client sites.</li>
              <li>Wrote unit tests with Jest, raising coverage from 41% to 80%.</li>
            </ul>
          </div>

          <p class="cv-section">Education</p>
          <p class="cv-job-head"><strong>B.Sc. Computer Science</strong>, Otto-von-Guericke-Universität Magdeburg<span>2016 – 2020</span></p>
        </article>

        <div class="match">
          <div class="match-head">
            <span class="match-label">Job match</span>
            <span class="badge" [attr.data-tone]="tone">Strong</span>
          </div>
          <p class="match-score">{{ score }}%</p>
          <div class="bar" [attr.data-tone]="tone"><span [style.width.%]="score"></span></div>
          <p class="match-kicker">Keywords matched</p>
          <ul class="chips">
            @for (keyword of keywords; track keyword) {
              <li [attr.data-tone]="tone">{{ keyword }}</li>
            }
          </ul>
          <p class="match-job">Northwind Labs · Frontend Developer</p>
          <p class="match-note">Example</p>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; margin-inline: calc(50% - 50cqw + 12px); }
    .final {
      --paper: var(--white);
      --ink: color-mix(in srgb, var(--black) 85%, var(--white));
      --ink-muted: color-mix(in srgb, var(--black) 55%, var(--white));
      --highlight: color-mix(in srgb, var(--success) 22%, var(--white));
      position: relative; overflow: hidden;
      display: grid; grid-template-columns: minmax(0, 45fr) minmax(0, 55fr); gap: 48px;
      min-height: 560px; border-radius: 28px;
      background: linear-gradient(135deg,
        var(--primary-800) 0%, var(--primary-600) 38%, var(--primary-400) 68%,
        color-mix(in srgb, var(--primary-200) 70%, var(--white)) 100%);
    }

    .copy { align-self: center; padding: 72px 0 72px max(32px, calc(var(--gutter) + 32px)); color: var(--white); }
    h2 { max-width: 13ch; margin: 0; font-size: clamp(2.25rem, 4.2vw, 3.5rem); font-weight: 700; line-height: 1.05; letter-spacing: -.04em; text-wrap: balance; }
    .sub { max-width: 40ch; margin: 20px 0 0; font-size: 1.125rem; line-height: 1.55; color: var(--white); opacity: .9; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 14px 28px;
      border-radius: 999px; font-size: 1rem; font-weight: 600; text-decoration: none;
      transition: transform .18s ease, background-color .18s ease, box-shadow .18s ease;
    }
    .primary { background: var(--white); color: var(--primary-700); box-shadow: 0 10px 28px color-mix(in srgb, var(--primary-900) 30%, transparent); }
    .primary:hover { transform: translateY(-2px); color: var(--primary-900); }
    .ghost { border: 1.5px solid color-mix(in srgb, var(--white) 75%, transparent); color: var(--white); }
    .ghost:hover { background: color-mix(in srgb, var(--white) 12%, transparent); border-color: var(--white); transform: translateY(-2px); }
    .btn:focus-visible { outline: 3px solid var(--white); outline-offset: 3px; }

    .visual { position: relative; min-height: 420px; }
    .sheet { position: absolute; border-radius: 10px 10px 0 0; background: var(--paper); }
    .back-2 { top: 40px; left: 72px; right: 8px; bottom: 0; opacity: .3; }
    .back-1 { top: 52px; left: 52px; right: 28px; bottom: 0; opacity: .55; }
    .page {
      top: 64px; left: 32px; right: 48px; bottom: -40px; overflow: hidden;
      padding: 36px 40px; color: var(--ink); font-family: var(--font-cv-classic); font-size: .75rem; line-height: 1.5;
      box-shadow: 0 24px 60px color-mix(in srgb, var(--primary-900) 35%, transparent);
    }
    .page p { margin: 0; }
    .cv-head { padding-bottom: 12px; border-bottom: 1px solid color-mix(in srgb, var(--black) 15%, var(--white)); text-align: center; }
    .cv-name { font-size: 1.5rem; font-weight: 700; line-height: 1.2; }
    .cv-role { margin-top: 2px !important; font-size: .875rem; color: var(--ink-muted); }
    .cv-contact { margin-top: 6px !important; font-size: .6875rem; color: var(--ink-muted); }
    .cv-section {
      margin: 16px 0 6px !important; padding-bottom: 3px; border-bottom: 1px solid color-mix(in srgb, var(--black) 15%, var(--white));
      font-size: .75rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase;
    }
    .cv-text { color: var(--ink); }
    .cv-job + .cv-job { margin-top: 10px; }
    .cv-job-head { display: flex; justify-content: space-between; gap: 12px; }
    .cv-job-head span { flex: none; color: var(--ink-muted); }
    .page ul { margin: 4px 0 0; padding-left: 16px; }
    .page li + li { margin-top: 2px; }
    mark { padding: 0 2px; border-radius: 3px; background: var(--highlight); color: inherit; }

    .match {
      position: absolute; right: 24px; bottom: 32px; width: 260px; padding: 18px;
      border: 1px solid var(--border); border-radius: 16px; background: var(--surface); color: var(--text);
      box-shadow: 0 20px 48px color-mix(in srgb, var(--primary-900) 30%, transparent);
    }
    .match p { margin: 0; }
    .match-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .match-label { font-size: .875rem; font-weight: 600; }
    .badge { padding: 3px 10px; border-radius: 999px; font-size: .75rem; font-weight: 600; }
    .match-score { margin-top: 6px !important; font-size: 2.5rem; font-weight: 700; line-height: 1; letter-spacing: -.03em; }
    .bar { height: 6px; margin-top: 12px; border-radius: 999px; background: var(--surface-raised); overflow: hidden; }
    .bar span { display: block; height: 100%; border-radius: inherit; }
    .match-kicker { margin-top: 16px !important; color: var(--text-secondary); font-size: .6875rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; padding: 0; list-style: none; }
    .chips li { padding: 3px 9px; border-radius: 999px; font-size: .75rem; font-weight: 500; }
    .match-job { margin-top: 14px !important; padding-top: 12px; border-top: 1px solid var(--border); font-size: .8125rem; font-weight: 500; }
    .match-note { margin-top: 4px !important; color: var(--text-secondary); font-size: .6875rem; }

    [data-tone='high'].badge, .chips [data-tone='high'] { background: var(--success-bg); color: var(--success-text); }
    [data-tone='mid'].badge, .chips [data-tone='mid'] { background: var(--warning-bg); color: var(--warning-text); }
    [data-tone='low'].badge, .chips [data-tone='low'] { background: var(--danger-bg); color: var(--danger-text); }
    .bar[data-tone='high'] span { background: var(--success); }
    .bar[data-tone='mid'] span { background: var(--warning); }
    .bar[data-tone='low'] span { background: var(--danger); }

    @media (prefers-reduced-motion: reduce) {
      .btn { transition: none; }
      .btn:hover { transform: none; }
    }
    @media (max-width: 900px) {
      .final { grid-template-columns: minmax(0, 1fr); gap: 0; min-height: 0; }
      .copy { padding: 56px 32px 8px; }
      .visual { min-height: 440px; }
      .page { left: 24px; right: 24px; }
      .back-1 { left: 40px; right: 40px; }
      .back-2 { left: 56px; right: 56px; }
    }
    @media (max-width: 520px) {
      .final { border-radius: 24px; }
      .copy { padding: 44px 20px 4px; }
      .actions { flex-direction: column; }
      .btn { width: 100%; }
      .page { left: 16px; right: 16px; padding: 24px 20px; }
      .back-1 { left: 28px; right: 28px; }
      .back-2 { left: 40px; right: 40px; }
      .match { right: 12px; left: 12px; width: auto; bottom: 16px; }
    }
  `,
})
export class FinalCta {
  private readonly auth = inject(AuthService);
  readonly tailorHref = computed(() => this.auth.gate('/tailor'));
  readonly score = MATCH_SCORE;
  readonly tone = scoreTone(MATCH_SCORE);
  readonly keywords = ['React', 'TypeScript', 'REST APIs', 'Scrum'] as const;
}
