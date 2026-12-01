import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { scoreTone } from '../../core/score-tone';
import { ScoreRing } from '../../shared/score-ring';
import { Reveal } from './reveal';

type CardId = 'tailor' | 'ats' | 'keywords' | 'rewrite' | 'import' | 'pdf' | 'germany' | 'eu';

/** Illustration values only, shown with an "Example" badge; not real results. */
const MATCH_BEFORE = 47;
const MATCH_AFTER = 89;
const ATS_SCORE = 84;
const ATS_BARS = [
  { label: 'Content', value: 88 },
  { label: 'Format', value: 92 },
  { label: 'Keywords', value: 64 },
  { label: 'Impact', value: 76 },
];
const KEYWORDS = ['React', 'TypeScript', 'REST APIs', 'Accessibility', 'Scrum', 'CI/CD', 'Jest', 'Git', 'Figma', 'Agile'];
const REWRITE = 'Redesigned 12 landing pages in React';
const IMPORT_CHECKS = ['Contact', 'Experience', 'Skills'];

/**
 * "The whole toolkit": a dark navy bento grid of feature cards, each with a small HTML/CSS
 * example visual that plays once when the card scrolls into view (final state at once for
 * reduced motion).
 */
@Component({
  selector: 'app-features-section',
  imports: [Reveal, ScoreRing],
  template: `
    <section id="features" class="band theme-dark" aria-labelledby="features-title">
      <div class="inner">
        <header class="head">
          <div>
            <p class="eyebrow">The whole toolkit</p>
            <h2 id="features-title">Everything you need to get the interview.</h2>
          </div>
          <div class="head-side">
            <p>Rezumo tailors, scores and fixes your CV for every job.</p>
            <a class="cta cta-small" [href]="startHref()">Start free</a>
          </div>
        </header>

        <ul class="grid" role="list">
          <!-- 01 Tailor -->
          <li class="card wide" appReveal (revealed)="play('tailor')" [class.play]="played().has('tailor')">
            <p class="num">01 · Tailor to job</p>
            <h3>Tailor your CV to any job.</h3>
            <p class="desc">Paste a job ad. Rezumo rewrites your CV to match it, and you review every change.</p>
            <figure class="visual tailor">
              <figcaption class="sr-only">Example only: the match score rises from {{ before }} to {{ after }} after tailoring.</figcaption>
              <span class="example-badge corner" aria-hidden="true">Example</span>
              <div class="tailor-row" aria-hidden="true">
                <div class="doc job">
                  <p class="doc-label">Job ad</p>
                  <p class="doc-title">Frontend Developer</p>
                  <span class="line w90"></span>
                  <p class="req">Requires <b>React</b>, <b>TypeScript</b> and <b>REST APIs</b></p>
                  <span class="line w70"></span>
                  <span class="line w80"></span>
                </div>
                <svg class="arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                <div class="doc cv">
                  <div class="cv-top">
                    <p class="doc-label">Your CV</p>
                    <p class="match">
                      <s [attr.data-tone]="tone(before)">{{ before }}</s>
                      <span class="to">→</span>
                      <b [attr.data-tone]="tone(after)">{{ after }}</b>
                    </p>
                  </div>
                  <span class="line w60 strong"></span>
                  <span class="line w90"></span>
                  <p class="hl hl-1">Built UIs in <mark>React</mark> and <mark>TypeScript</mark></p>
                  <span class="line w80"></span>
                  <p class="hl hl-2">Connected <mark>REST APIs</mark> to the dashboard</p>
                </div>
              </div>
            </figure>
          </li>

          <!-- 02 ATS score -->
          <li class="card" appReveal (revealed)="play('ats')" [class.play]="played().has('ats')">
            <p class="num">02 · ATS score</p>
            <h3>Your ATS score in seconds.</h3>
            <figure class="visual ats">
              <figcaption class="sr-only">Example only: an ATS score with a breakdown for content, format, keywords and impact.</figcaption>
              <span class="example-badge corner" aria-hidden="true">Example</span>
              <app-score-ring class="ring" [value]="atsScore" />
              <ul class="bars" role="list" aria-hidden="true">
                @for (bar of atsBars; track bar.label; let i = $index) {
                  <li [style.--i]="i">
                    <span>{{ bar.label }}</span>
                    <span class="bar"><span [attr.data-tone]="tone(bar.value)" [style.--w]="bar.value + '%'"></span></span>
                  </li>
                }
              </ul>
            </figure>
          </li>

          <!-- 03 Keywords (highlighted) -->
          <li class="card blue tall" appReveal (revealed)="play('keywords')" [class.play]="played().has('keywords')">
            <p class="num">03 · Keywords</p>
            <h3>Every keyword the job asks for.</h3>
            <p class="desc">See which keywords are missing and add them where they fit.</p>
            <figure class="visual keywords">
              <figcaption class="sr-only">Example only: keywords from a job ad, each checked once it’s in the CV.</figcaption>
              <span class="example-badge corner" aria-hidden="true">Example</span>
              <ul class="kw" role="list" aria-hidden="true">
                @for (k of keywords; track k; let i = $index) {
                  <li [style.--i]="i">
                    <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{{ k }}
                  </li>
                }
              </ul>
            </figure>
          </li>

          <!-- 04 Rewrite -->
          <li class="card" appReveal (revealed)="play('rewrite')" [class.play]="played().has('rewrite')">
            <p class="num">04 · Rewrite</p>
            <h3>Weak bullets, rewritten.</h3>
            <figure class="visual rewrite">
              <figcaption class="sr-only">Example only: “Helped with website updates” becomes “Redesigned 12 landing pages in React”.</figcaption>
              <span class="example-badge corner" aria-hidden="true">Example</span>
              <div aria-hidden="true">
                <p class="old"><span>Helped with website updates</span></p>
                <p class="new">@for (ch of rewriteChars; track $index) {<span class="ch" [style.--i]="$index">{{ ch }}</span>}<span class="caret"></span></p>
              </div>
            </figure>
          </li>

          <!-- 05 Import -->
          <li class="card" appReveal (revealed)="play('import')" [class.play]="played().has('import')">
            <p class="num">05 · Import</p>
            <h3>Start from your old CV.</h3>
            <figure class="visual import">
              <figcaption class="sr-only">Example only: an old CV imported, with contact, experience and skills found.</figcaption>
              <span class="example-badge corner" aria-hidden="true">Example</span>
              <div aria-hidden="true">
                <p class="file">
                  <svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5" /></svg>
                  <span>old-cv.pdf</span><span class="dot">·</span><span class="ok">Imported</span>
                </p>
                <ul class="checks" role="list">
                  @for (c of importChecks; track c; let i = $index) {
                    <li [style.--i]="i"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{{ c }}</li>
                  }
                </ul>
              </div>
            </figure>
          </li>

          <!-- 06 PDF -->
          <li class="card" appReveal (revealed)="play('pdf')" [class.play]="played().has('pdf')">
            <p class="num">06 · Export</p>
            <h3>ATS-friendly PDF.</h3>
            <figure class="visual pdf">
              <figcaption class="sr-only">Example only: a downloadable, ATS-friendly PDF file.</figcaption>
              <span class="example-badge corner" aria-hidden="true">Example</span>
              <p class="file" aria-hidden="true">
                <span class="pdf-icon">PDF</span>
                <span>cv-example.pdf</span>
                <svg class="dl" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
              </p>
            </figure>
          </li>

          <!-- 07 Germany -->
          <li class="card" appReveal (revealed)="play('germany')" [class.play]="played().has('germany')">
            <p class="num">07 · Germany</p>
            <h3>Made for jobs in Germany.</h3>
            <figure class="visual germany">
              <figcaption class="sr-only">Example only: switch the CV between English and German, including a Lebenslauf layout.</figcaption>
              <span class="example-badge corner" aria-hidden="true">Example</span>
              <div class="de-row" aria-hidden="true">
                <span class="toggle"><span class="knob"></span><span class="en">EN</span><span class="de">DE</span></span>
                <span class="chip">Lebenslauf</span>
              </div>
            </figure>
          </li>

          <!-- 08 EU data -->
          <li class="card" appReveal (revealed)="play('eu')" [class.play]="played().has('eu')">
            <p class="num">08 · Privacy</p>
            <h3>Your data stays in the EU.</h3>
            <figure class="visual eu">
              <figcaption class="sr-only">Example only: data is stored in the EU and can be deleted in one click.</figcaption>
              <span class="example-badge corner" aria-hidden="true">Example</span>
              <div class="eu-row" aria-hidden="true">
                <span class="lock"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" /></svg></span>
                <span class="delete">Delete everything in one click</span>
              </div>
            </figure>
          </li>

          <!-- 09 / 10 Soon -->
          <li class="card soon" appReveal>
            <p class="num">09 · Cover letters</p>
            <h3>Cover letters in seconds. <span class="soon-badge">Soon</span></h3>
            <p class="desc">A letter written for the job ad, from your CV.</p>
          </li>
          <li class="card soon" appReveal>
            <p class="num">10 · Tracker</p>
            <h3>Application tracker. <span class="soon-badge">Soon</span></h3>
            <p class="desc">Keep every application and its CV in one place.</p>
          </li>
        </ul>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; margin-inline: calc(50% - 50vw); }
    .band {
      --bg: var(--navy-950);
      --surface: var(--navy-900);
      --border: color-mix(in srgb, var(--white) 9%, var(--navy-900));
      --surface-muted: color-mix(in srgb, var(--white) 4%, var(--navy-900));
      --line: color-mix(in srgb, var(--white) 12%, var(--navy-900));
      padding: 96px 24px 104px;
      border-radius: 32px 32px 0 0;
      background: var(--bg);
      color: var(--text);
    }
    .inner { max-width: 1100px; margin-inline: auto; }

    .head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 24px 48px; margin-bottom: 48px; }
    .eyebrow { margin-bottom: 14px; color: var(--accent-soft-text); font: 600 .75rem/1.4 var(--font-mono); letter-spacing: .14em; text-transform: uppercase; }
    h2 { max-width: 15ch; font-size: clamp(2rem, 4.4vw, 3.25rem); font-weight: 700; letter-spacing: -.035em; line-height: 1.08; text-wrap: balance; }
    .head-side { display: grid; justify-items: start; gap: 16px; max-width: 320px; }
    .head-side p { color: var(--text-secondary); font-size: var(--text-lg); line-height: 1.5; }

    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-flow: row dense; gap: 16px; margin: 0; padding: 0; list-style: none; }
    .wide { grid-column: span 2; }
    .tall { grid-row: span 2; }
    .card { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 24px; border: 1px solid var(--border); border-radius: 20px; background: var(--surface); }
    .num { color: var(--text-muted); font: 600 .6875rem/1.4 var(--font-mono); letter-spacing: .1em; text-transform: uppercase; }
    h3 { font-size: 1.25rem; font-weight: 650; letter-spacing: -.02em; line-height: 1.25; }
    .desc { color: var(--text-secondary); font-size: .875rem; line-height: 1.5; }
    .visual { position: relative; margin: auto 0 0; padding: 40px 16px 16px; border: 1px solid var(--border); border-radius: 14px; background: var(--bg); }
    .card > h3 + .visual, .card > .desc + .visual { margin-top: 16px; }
    .corner { position: absolute; top: 10px; right: 10px; color: var(--text-secondary); }
    svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

    /* Highlighted blue card */
    .blue { border-color: var(--primary-400); background: var(--primary-600); color: var(--white); }
    .blue .num, .blue .desc { color: color-mix(in srgb, var(--white) 78%, var(--primary-600)); }
    .blue .visual { border-color: color-mix(in srgb, var(--white) 22%, var(--primary-600)); background: var(--primary-700); }
    .blue .corner { color: var(--white); }

    /* Shared mini document */
    .line { display: block; height: 6px; margin-top: 8px; border-radius: 3px; background: var(--line); }
    .line.strong { height: 8px; background: color-mix(in srgb, var(--white) 22%, var(--navy-900)); }
    .w60 { width: 60%; } .w70 { width: 70%; } .w80 { width: 80%; } .w90 { width: 90%; }

    /* 01 Tailor */
    .tailor-row { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.15fr); align-items: center; gap: 14px; }
    .doc { min-width: 0; padding: 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); }
    .doc-label { color: var(--text-muted); font: 600 .625rem/1.4 var(--font-mono); letter-spacing: .1em; text-transform: uppercase; }
    .doc-title { margin-top: 4px; font-size: .875rem; font-weight: 650; }
    .req { margin-top: 10px; color: var(--text-secondary); font-size: .75rem; line-height: 1.5; }
    .req b { color: var(--accent-soft-text); font-weight: 600; }
    .arrow { width: 20px; height: 20px; color: var(--text-muted); }
    .cv-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
    .match { display: flex; align-items: center; gap: 6px; font-size: .8125rem; font-weight: 700; }
    .match s, .match b { padding: 1px 8px; border-radius: 999px; }
    .match .to { color: var(--text-muted); }
    .match [data-tone='low'] { background: var(--danger-bg); color: var(--danger-text); }
    .match [data-tone='mid'] { background: var(--warning-bg); color: var(--warning-text); }
    .match [data-tone='high'] { background: var(--success-bg); color: var(--success-text); }
    .hl { margin-top: 8px; font-size: .75rem; line-height: 1.5; color: var(--text-secondary); }
    mark { padding: 0 3px; border-radius: 4px; background: var(--success-bg); color: var(--success-text); }

    /* 02 ATS */
    .ats { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 18px; }
    .ring { --ring-font: 22px; --ring-stroke: 3.2; width: 92px; height: 92px; }
    .bars { display: grid; gap: 9px; margin: 0; padding: 0; list-style: none; font-size: .75rem; color: var(--text-secondary); }
    .bars li { display: grid; gap: 3px; }
    .bar { display: block; height: 5px; border-radius: 3px; background: var(--line); overflow: hidden; }
    .bar > span { display: block; width: var(--w); height: 100%; border-radius: inherit; }
    .bar [data-tone='low'] { background: var(--score-low); }
    .bar [data-tone='mid'] { background: var(--score-mid); }
    .bar [data-tone='high'] { background: var(--score-high); }

    /* 03 Keywords */
    .keywords { flex: 1; display: grid; align-content: center; min-height: 200px; }
    .kw { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .kw li { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px 7px 9px; border-radius: 999px; background: color-mix(in srgb, var(--white) 14%, var(--primary-700)); color: var(--white); font-size: .8125rem; font-weight: 600; }
    .kw svg { width: 14px; height: 14px; padding: 2px; border-radius: 50%; background: var(--white); color: var(--primary-700); stroke-width: 3; }

    /* 04 Rewrite */
    .rewrite p { font-size: .8125rem; line-height: 1.5; }
    .old { color: var(--text-muted); }
    .old span { position: relative; }
    .old span::after { content: ''; position: absolute; left: 0; right: 0; top: 52%; height: 1.5px; background: currentColor; transform-origin: left; }
    .new { display: block; margin-top: 10px; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font-weight: 600; }
    .ch { white-space: pre; }
    .caret { display: inline-block; width: 2px; height: 1em; margin-left: 2px; vertical-align: -.15em; background: var(--accent); opacity: 0; }

    /* 05 Import / 06 PDF */
    .file { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); font-size: .8125rem; font-weight: 600; }
    .file > svg { flex: none; width: 18px; height: 18px; color: var(--accent); }
    .file .dot { color: var(--text-muted); }
    .ok { padding: 1px 8px; border-radius: 999px; background: var(--success-bg); color: var(--success-text); font-size: .75rem; }
    .checks { display: grid; gap: 6px; margin: 12px 0 0; padding: 0; list-style: none; font-size: .8125rem; color: var(--text-secondary); }
    .checks li { display: flex; align-items: center; gap: 8px; }
    .checks svg { width: 16px; height: 16px; padding: 2px; border-radius: 50%; background: var(--success-bg); color: var(--success-text); stroke-width: 3; }
    .pdf-icon { flex: none; padding: 3px 6px; border-radius: 5px; background: var(--danger-bg); color: var(--danger-text); font: 700 .625rem/1.2 var(--font-mono); }
    .pdf .file > span:nth-child(2) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dl { flex: none; width: 18px; height: 18px; margin-left: auto; color: var(--text-secondary); }

    /* 07 Germany */
    .de-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .toggle { position: relative; display: inline-grid; grid-template-columns: 1fr 1fr; padding: 3px; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); font: 700 .75rem/1 var(--font-mono); }
    .toggle .en, .toggle .de { position: relative; z-index: 1; padding: 6px 12px; text-align: center; }
    .toggle .en { color: var(--text-muted); }
    .toggle .de { color: var(--button-text); }
    .knob { position: absolute; top: 3px; bottom: 3px; left: 50%; width: calc(50% - 3px); border-radius: 999px; background: var(--button-bg); }
    .chip { padding: 5px 12px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-soft-text); font-size: .8125rem; font-weight: 600; }

    /* 08 EU */
    .eu-row { display: flex; align-items: center; gap: 12px; }
    .lock { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 12px; background: var(--accent-soft); color: var(--accent-soft-text); }
    .lock svg { width: 20px; height: 20px; }
    .delete { padding: 7px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); color: var(--text-secondary); font-size: .8125rem; font-weight: 600; }

    /* 09 / 10 Soon */
    .soon h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .soon-badge { padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-soft-text); font: 600 .625rem/1.4 var(--font-mono); letter-spacing: .08em; text-transform: uppercase; }

    /* Small in-view animations; reduced motion keeps the final state above. */
    @media (prefers-reduced-motion: no-preference) {
      .card { transition: border-color .2s; }
      .card:hover { border-color: var(--border-strong); }
      .blue:hover { border-color: var(--primary-300); }

      .match b, .hl mark { transition: opacity .5s 1s, background-color .5s 1s; }
      .match s { transition: opacity .4s .6s; }
      .card:not(.play) .match b { opacity: 0; }
      .card:not(.play) .match s { opacity: 1; text-decoration-color: transparent; }
      .card:not(.play) .hl mark { background: transparent; color: inherit; }
      .hl-2 mark { transition-delay: 1.3s; }

      .bar > span { transition: width .9s cubic-bezier(.2, .7, .2, 1) calc(.3s + var(--i) * .12s); }
      .card:not(.play) .bar > span { width: 0; }

      .kw li { transition: opacity .35s, transform .35s; transition-delay: calc(.3s + var(--i) * .28s); }
      .kw svg { transition: transform .3s cubic-bezier(.3, 1.6, .5, 1); transition-delay: calc(.5s + var(--i) * .28s); }
      .card:not(.play) .kw li { opacity: 0; transform: translateY(6px); }
      .card:not(.play) .kw svg { transform: scale(0); }

      .old span::after { transition: transform .5s .3s; }
      .card:not(.play) .old span::after { transform: scaleX(0); }
      .ch { transition: opacity 0s calc(1s + var(--i) * 40ms); }
      .card:not(.play) .ch { opacity: 0; }
      .play .caret { animation: caret .8s steps(1) 1s 4; }

      .checks li { transition: opacity .3s; transition-delay: calc(.4s + var(--i) * .3s); }
      .checks svg { transition: transform .3s cubic-bezier(.3, 1.6, .5, 1); transition-delay: calc(.5s + var(--i) * .3s); }
      .card:not(.play) .checks li { opacity: .35; }
      .card:not(.play) .checks svg { transform: scale(0); }
      .ok { transition: opacity .4s .2s; }
      .card:not(.play) .ok { opacity: 0; }

      .dl { transition: transform .5s cubic-bezier(.3, 1.6, .5, 1) .5s; }
      .card:not(.play) .dl { transform: translateY(-6px); }

      .knob { transition: left .5s cubic-bezier(.2, .7, .2, 1) .5s; }
      .toggle .en, .toggle .de { transition: color .3s .55s; }
      .card:not(.play) .knob { left: 3px; }
      .card:not(.play) .toggle .en { color: var(--button-text); }
      .card:not(.play) .toggle .de { color: var(--text-muted); }

      .lock { transition: transform .4s cubic-bezier(.3, 1.6, .5, 1) .4s; }
      .card:not(.play) .lock { transform: scale(.8); }
    }
    @keyframes caret { 0% { opacity: 1; } 50% { opacity: 0; } }

    @media (max-width: 960px) {
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      .band { padding: 64px 16px 72px; border-radius: 24px 24px 0 0; }
      .head { margin-bottom: 32px; }
      .grid { grid-template-columns: minmax(0, 1fr); }
      .wide, .tall { grid-column: auto; grid-row: auto; }
      .card { padding: 20px; }
      .tailor-row { grid-template-columns: minmax(0, 1fr); }
      .arrow { justify-self: center; transform: rotate(90deg); }
      .head-side .cta { width: 100%; }
    }
  `,
})
export class FeaturesSection {
  readonly startHref = inject(AuthService).startHref;
  readonly before = MATCH_BEFORE;
  readonly after = MATCH_AFTER;
  readonly atsScore = ATS_SCORE;
  readonly atsBars = ATS_BARS;
  readonly keywords = KEYWORDS;
  readonly importChecks = IMPORT_CHECKS;
  readonly rewriteChars = [...REWRITE];
  readonly tone = scoreTone;
  readonly played = signal(new Set<CardId>());

  play(id: CardId): void {
    this.played.update((ids) => new Set(ids).add(id));
  }
}
