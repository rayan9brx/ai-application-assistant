import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { TranslocoPipe, translateSignal } from '@jsverse/transloco';
import { LocalizePath } from '../../core/i18n';
import { AuthService } from '../../core/auth.service';
import { scoreTone } from '../../core/score-tone';
import { ScoreRing } from '../../shared/score-ring';
import { Reveal } from './reveal';

type CardId = 'tailor' | 'ats' | 'keywords' | 'rewrite' | 'import' | 'export' | 'germany' | 'privacy';

/** Illustration values only (see the "Examples only" note under the grid); not real results. */
const MATCH_BEFORE = 47;
const MATCH_AFTER = 89;
const ATS_SCORE = 84;
const ATS_BARS = [
  { label: 'home.features.ats.bars.content', value: 88 },
  { label: 'home.features.ats.bars.format', value: 92 },
  { label: 'home.features.ats.bars.keywords', value: 64 },
  { label: 'home.features.ats.bars.impact', value: 76 },
];
const KEYWORDS = ['React', 'TypeScript', 'REST APIs', 'Accessibility', 'Scrum', 'CI/CD', 'Jest', 'Git', 'Figma', 'Agile'];
const MISSING_KEYWORDS = ['Docker', 'GraphQL'];
const IMPORT_CHECKS = [0, 1, 2, 3].map((i) => `home.features.import.checks.${i}`);

/**
 * "The whole toolkit": a dark rounded box with a bento grid of feature cards. Each card's
 * HTML/CSS visual plays once when it scrolls into view (final state at once for reduced motion).
 */
@Component({
  selector: 'app-features-section',
  imports: [LocalizePath, Reveal, ScoreRing, TranslocoPipe],
  template: `
    <section id="features" class="box" aria-labelledby="features-title">
      <header class="head">
        <div>
          <p class="eyebrow">{{ 'home.features.eyebrow' | transloco }}</p>
          <h2 id="features-title" class="section-title">{{ 'home.features.title' | transloco }}</h2>
        </div>
        <div class="head-side">
          <p>{{ 'home.features.side' | transloco }}</p>
          <a class="cta cta-small" [href]="startHref() | lp">{{ 'common.startFree' | transloco }}</a>
        </div>
      </header>

      <ul class="grid" role="list">
        <!-- 01 Tailor -->
        <li class="card wide" appReveal (revealed)="play('tailor')" [class.play]="played().has('tailor')">
          <p class="num">{{ 'home.features.tailor.num' | transloco }}</p>
          <h3>{{ 'home.features.tailor.title' | transloco }}</h3>
          <p class="desc">{{ 'home.features.tailor.desc' | transloco }}</p>
          <figure class="visual tailor">
            <figcaption class="sr-only">{{ 'home.features.tailor.caption' | transloco: { before, after } }}</figcaption>
            <div class="tailor-row" aria-hidden="true">
              <div class="doc job">
                <p class="doc-label">{{ 'home.features.tailor.jobAd' | transloco }}</p>
                <p class="doc-title">{{ 'home.features.tailor.jobTitle' | transloco }}</p>
                <span class="line w90"></span>
                <p class="req" [innerHTML]="'home.features.tailor.requires' | transloco"></p>
                <span class="line w70"></span>
                <span class="line w80"></span>
                <span class="line w60"></span>
              </div>
              <svg class="arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              <div class="cv-col">
                <div class="doc cv">
                  <div class="cv-top">
                    <p class="doc-label">{{ 'home.features.tailor.yourCv' | transloco }}</p>
                    <p class="match">
                      <s [attr.data-tone]="tone(before)">{{ before }}</s>
                      <span class="to">→</span>
                      <b [attr.data-tone]="tone(after)">{{ after }}</b>
                    </p>
                  </div>
                  <span class="line w60 strong"></span>
                  <span class="line w90"></span>
                  <p class="hl hl-1" [innerHTML]="'home.features.tailor.line1' | transloco"></p>
                  <span class="line w80"></span>
                  <p class="hl hl-2" [innerHTML]="'home.features.tailor.line2' | transloco"></p>
                </div>
                <div class="review">
                  <span>{{ 'home.features.tailor.changes' | transloco }}</span>
                  <span class="btn accept">{{ 'home.features.tailor.accept' | transloco }}</span>
                  <span class="btn reject">{{ 'home.features.tailor.reject' | transloco }}</span>
                </div>
              </div>
            </div>
          </figure>
        </li>

        <!-- 02 ATS score -->
        <li class="card" appReveal (revealed)="playAts($event)" [class.play]="played().has('ats')">
          <p class="num">{{ 'home.features.ats.num' | transloco }}</p>
          <h3>{{ 'home.features.ats.title' | transloco }}</h3>
          <p class="desc">{{ 'home.features.ats.desc' | transloco }}</p>
          <figure class="visual ats">
            <figcaption class="sr-only">{{ 'home.features.ats.caption' | transloco: { score: atsScore } }}</figcaption>
            <app-score-ring class="ring" [value]="atsValue()" />
            <ul class="bars" role="list" aria-hidden="true">
              @for (bar of atsBars; track bar.label; let i = $index) {
                <li [style.--i]="i">
                  <span>{{ bar.label | transloco }}</span>
                  <span class="bar"><span [attr.data-tone]="tone(bar.value)" [style.--w]="bar.value + '%'"></span></span>
                </li>
              }
            </ul>
          </figure>
        </li>

        <!-- 03 Keywords (highlighted) -->
        <li class="card blue tall" appReveal (revealed)="play('keywords')" [class.play]="played().has('keywords')">
          <p class="num">{{ 'home.features.keywords.num' | transloco }}</p>
          <h3>{{ 'home.features.keywords.title' | transloco }}</h3>
          <p class="desc">{{ 'home.features.keywords.desc' | transloco }}</p>
          <figure class="visual keywords">
            <figcaption class="sr-only">{{ 'home.features.keywords.caption' | transloco: { count: missing.length } }}</figcaption>
            <ul class="kw" role="list" aria-hidden="true">
              @for (k of keywords; track k; let i = $index) {
                <li [style.--i]="i"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{{ k }}</li>
              }
              @for (k of missing; track k; let i = $index) {
                <li class="missing" [style.--i]="keywords.length + i">+ {{ k }}</li>
              }
            </ul>
          </figure>
        </li>

        <!-- 04 Rewrite -->
        <li class="card" appReveal (revealed)="play('rewrite')" [class.play]="played().has('rewrite')">
          <p class="num">{{ 'home.features.rewrite.num' | transloco }}</p>
          <h3>{{ 'home.features.rewrite.title' | transloco }}</h3>
          <p class="desc">{{ 'home.features.rewrite.desc' | transloco }}</p>
          <figure class="visual rewrite">
            <figcaption class="sr-only">{{ 'home.features.rewrite.caption' | transloco: { before: ('home.features.rewrite.before' | transloco), after: rewrite() } }}</figcaption>
            <div aria-hidden="true">
              <p class="old"><span>{{ 'home.features.rewrite.before' | transloco }}</span></p>
              <p class="new">@for (ch of rewriteChars(); track $index) {<span class="ch" [style.--i]="$index">{{ ch }}</span>}<span class="caret"></span></p>
              <span class="impact">{{ 'home.features.rewrite.impact' | transloco }}</span>
            </div>
          </figure>
        </li>

        <!-- 05 Import -->
        <li class="card" appReveal (revealed)="play('import')" [class.play]="played().has('import')">
          <p class="num">{{ 'home.features.import.num' | transloco }}</p>
          <h3>{{ 'home.features.import.title' | transloco }}</h3>
          <p class="desc">{{ 'home.features.import.desc' | transloco }}</p>
          <figure class="visual import">
            <figcaption class="sr-only">{{ 'home.features.import.caption' | transloco }}</figcaption>
            <div aria-hidden="true">
              <p class="file">
                <svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5" /></svg>
                <span class="name">{{ 'home.features.import.file' | transloco }}</span><span class="ok">{{ 'home.features.import.imported' | transloco }}</span>
              </p>
              <ul class="checks" role="list">
                @for (c of importChecks; track c; let i = $index) {
                  <li [style.--i]="i"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{{ c | transloco }}</li>
                }
              </ul>
            </div>
          </figure>
        </li>

        <!-- 06 Export -->
        <li class="card" appReveal (revealed)="play('export')" [class.play]="played().has('export')">
          <p class="num">{{ 'home.features.export.num' | transloco }}</p>
          <h3>{{ 'home.features.export.title' | transloco }}</h3>
          <p class="desc">{{ 'home.features.export.desc' | transloco }}</p>
          <figure class="visual export">
            <figcaption class="sr-only">{{ 'home.features.export.caption' | transloco }}</figcaption>
            <div aria-hidden="true">
              <div class="paper">
                <span class="line w60 strong"></span>
                <span class="line w40"></span>
                <span class="line w90"></span>
                <span class="line w80"></span>
                <span class="line w70"></span>
              </div>
              <p class="file">
                <span class="pdf-icon">PDF</span>
                <span class="name">{{ 'home.features.export.file' | transloco }}</span>
                <svg class="dl" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
              </p>
            </div>
          </figure>
        </li>

        <!-- 07 Germany -->
        <li class="card" appReveal (revealed)="play('germany')" [class.play]="played().has('germany')">
          <p class="num">{{ 'home.features.germany.num' | transloco }}</p>
          <h3>{{ 'home.features.germany.title' | transloco }}</h3>
          <p class="desc">{{ 'home.features.germany.desc' | transloco }}</p>
          <figure class="visual germany">
            <figcaption class="sr-only">{{ 'home.features.germany.caption' | transloco }}</figcaption>
            <div class="de-row" aria-hidden="true">
              <span class="toggle"><span class="knob"></span><span class="en">EN</span><span class="de">DE</span></span>
              <span class="chip" style="--i: 0">Lebenslauf</span>
              <span class="chip" style="--i: 1">Werkstudent</span>
            </div>
          </figure>
        </li>

        <!-- 08 Privacy -->
        <li class="card" appReveal (revealed)="play('privacy')" [class.play]="played().has('privacy')">
          <p class="num">{{ 'home.features.privacy.num' | transloco }}</p>
          <h3>{{ 'home.features.privacy.title' | transloco }}</h3>
          <p class="desc">{{ 'home.features.privacy.desc' | transloco }}</p>
          <figure class="visual privacy">
            <figcaption class="sr-only">{{ 'home.features.privacy.caption' | transloco }}</figcaption>
            <div class="eu-row" aria-hidden="true">
              <span class="lock"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" /></svg></span>
              <span class="delete">
                <svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
                {{ 'home.features.privacy.delete' | transloco }}
              </span>
            </div>
          </figure>
        </li>

        <!-- Coming soon -->
        <li class="card wide soon" appReveal>
          <p class="num">{{ 'home.features.soon.num' | transloco }}</p>
          <div class="soon-row">
            <div class="soon-item">
              <span class="soon-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 6h16v12H4zM4 7l8 6 8-6" /></svg></span>
              <div>
                <h3>{{ 'home.features.soon.coverTitle' | transloco }} <span class="soon-badge">{{ 'common.soon' | transloco }}</span></h3>
                <p class="desc">{{ 'home.features.soon.coverDesc' | transloco }}</p>
              </div>
            </div>
            <div class="soon-item">
              <span class="soon-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z" /></svg></span>
              <div>
                <h3>{{ 'home.features.soon.trackerTitle' | transloco }} <span class="soon-badge">{{ 'common.soon' | transloco }}</span></h3>
                <p class="desc">{{ 'home.features.soon.trackerDesc' | transloco }}</p>
              </div>
            </div>
          </div>
        </li>
      </ul>

      <p class="note">{{ 'home.features.note' | transloco }}</p>
    </section>
  `,
  styles: `
    :host { display: block; }
    .box {
      --line: color-mix(in srgb, var(--text) 8%, var(--surface));
      --line-strong: color-mix(in srgb, var(--text) 18%, var(--surface));
      padding: 64px;
      border-radius: var(--radius-box);
      background: var(--section-tint);
      color: var(--text);
    }

    .head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 24px 48px; margin-bottom: 48px; }
    .head .eyebrow { margin-bottom: var(--section-head-gap); }
    h2 { max-width: 15ch; }
    .head-side { display: grid; justify-items: start; gap: 16px; max-width: 320px; }
    .head-side p { color: var(--text-secondary); font-size: var(--fs-body-lg); line-height: 1.5; }

    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: 1fr; grid-auto-flow: row dense; gap: 16px; margin: 0; padding: 0; list-style: none; }
    .wide { grid-column: span 2; }
    .tall { grid-row: span 2; }
    .card { display: flex; flex-direction: column; min-width: 0; padding: 28px; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); box-shadow: var(--shadow-sm); }
    .num { margin-bottom: 10px; color: var(--text-secondary); font-size: var(--fs-caption); font-weight: 600; line-height: 1.4; letter-spacing: .08em; text-transform: uppercase; }
    h3 { font-size: var(--fs-h3); font-weight: 600; line-height: 1.3; }
    .desc { margin-top: 6px; color: var(--text-secondary); font-size: var(--fs-small); line-height: 1.5; }
    .visual { display: flex; flex-direction: column; justify-content: flex-end; flex: 1; margin: 20px 0 0; }
    .note { margin-top: 20px; color: color-mix(in srgb, var(--text-secondary) 70%, var(--text)); font-size: var(--fs-caption); text-align: center; }
    svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

    /* Highlighted blue card */
    .blue { --border: var(--primary-600); background: var(--primary-600); color: var(--white); }
    .blue .num, .blue .desc { color: var(--primary-50); }

    /* Shared mini parts */
    .line { display: block; height: 6px; margin-top: 8px; border-radius: 3px; background: var(--line); }
    .line.strong { height: 8px; background: var(--line-strong); }
    .w40 { width: 40%; } .w60 { width: 60%; } .w70 { width: 70%; } .w80 { width: 80%; } .w90 { width: 90%; }
    .file { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--bg); font-size: var(--fs-small); font-weight: 600; }
    .file > svg { flex: none; width: 18px; height: 18px; color: var(--accent); }
    .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    /* 01 Tailor */
    .tailor-row { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.15fr); align-items: center; gap: 14px; }
    .doc { min-width: 0; padding: 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg); }
    .doc-label { color: var(--text-secondary); font-size: var(--fs-caption); font-weight: 600; line-height: 1.4; letter-spacing: .08em; text-transform: uppercase; }
    .doc-title { margin-top: 4px; font-size: var(--fs-small); font-weight: 600; }
    .req { margin-top: 10px; color: var(--text-secondary); font-size: var(--fs-caption); line-height: 1.5; }
    .req b { color: var(--accent-soft-text); font-weight: 600; }
    .arrow { width: 20px; height: 20px; color: var(--text-muted); }
    .cv-col { display: grid; gap: 10px; min-width: 0; }
    .cv-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
    .match { display: flex; align-items: center; gap: 6px; font-size: var(--fs-small); font-weight: 700; }
    .match s, .match b { padding: 1px 8px; border-radius: 999px; }
    .match .to { color: var(--text-muted); }
    .match [data-tone='low'] { background: var(--danger-bg); color: var(--danger-text); }
    .match [data-tone='mid'] { background: var(--warning-bg); color: var(--warning-text); }
    .match [data-tone='high'] { background: var(--success-bg); color: var(--success-text); }
    .hl { margin-top: 8px; font-size: var(--fs-caption); line-height: 1.5; color: var(--text-secondary); }
    mark { padding: 0 3px; border-radius: 4px; background: var(--success-bg); color: var(--success-text); }
    .review { display: flex; align-items: center; gap: 6px; color: var(--text-secondary); font-size: var(--fs-caption); font-weight: 600; }
    .review > span:first-child { margin-right: auto; }
    .btn { padding: 3px 12px; border-radius: 999px; font-size: var(--fs-caption); font-weight: 600; }
    .accept { background: var(--button-bg); color: var(--button-text); }
    .reject { border: 1px solid var(--border-strong); color: var(--text-secondary); }

    /* 02 ATS */
    .ats { flex-direction: row; align-items: flex-end; gap: 18px; }
    .ring { --ring-font: 22px; --ring-stroke: 3.2; flex: none; width: 92px; height: 92px; }
    .bars { display: grid; flex: 1; gap: 9px; min-width: 0; margin: 0; padding: 0; list-style: none; font-size: var(--fs-caption); color: var(--text-secondary); }
    .bars li { display: grid; gap: 3px; }
    .bar { display: block; height: 5px; border-radius: 3px; background: var(--line); overflow: hidden; }
    .bar > span { display: block; width: var(--w); height: 100%; border-radius: inherit; }
    .bar [data-tone='low'] { background: var(--score-low); }
    .bar [data-tone='mid'] { background: var(--score-mid); }
    .bar [data-tone='high'] { background: var(--score-high); }

    /* 03 Keywords: chips fill the card from the top */
    .keywords { justify-content: flex-start; }
    .keywords .kw { flex: 1; }
    .kw { display: grid; grid-auto-rows: minmax(30px, 1fr); gap: 8px; margin: 0; padding: 0; list-style: none; }
    .kw li { display: flex; align-items: center; gap: 8px; padding: 4px 14px 4px 10px; border-radius: 10px; background: var(--primary-700); color: var(--white); font-size: var(--fs-small); font-weight: 600; }
    .kw svg { width: 14px; height: 14px; padding: 2px; border-radius: 50%; background: var(--white); color: var(--primary-700); stroke-width: 3; }
    .kw .missing { padding-left: 14px; border: 1px dashed var(--primary-200); background: transparent; color: var(--white); }

    /* 04 Rewrite */
    .rewrite p { font-size: var(--fs-small); line-height: 1.5; }
    .old { color: var(--text-secondary); }
    .old span { position: relative; }
    .old span::after { content: ''; position: absolute; left: 0; right: 0; top: 52%; height: 1.5px; background: currentColor; transform-origin: left; }
    .new { margin-top: 10px; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); font-weight: 600; }
    .ch { white-space: pre; }
    .caret { display: inline-block; width: 2px; height: 1em; margin-left: 2px; vertical-align: -.15em; background: var(--accent); opacity: 0; }
    .impact { display: inline-block; margin-top: 10px; padding: 2px 10px; border-radius: 999px; background: var(--success-bg); color: var(--success-text); font-size: var(--fs-caption); font-weight: 600; }

    /* 05 Import */
    .ok { margin-left: auto; padding: 1px 8px; border-radius: 999px; background: var(--success-bg); color: var(--success-text); font-size: var(--fs-caption); }
    .checks { display: grid; gap: 6px; margin: 12px 0 0; padding: 0; list-style: none; font-size: var(--fs-small); color: var(--text-secondary); }
    .checks li { display: flex; align-items: center; gap: 8px; }
    .checks svg { width: 16px; height: 16px; padding: 2px; border-radius: 50%; background: var(--success-bg); color: var(--success-text); stroke-width: 3; }

    /* 06 Export */
    .paper { margin: 0 24px -1px; padding: 12px 14px 14px; border: 1px solid var(--border); border-bottom: 0; border-radius: 10px 10px 0 0; background: var(--bg); }
    .paper .line:first-child { margin-top: 0; }
    .pdf-icon { flex: none; padding: 3px 6px; border-radius: 5px; background: var(--danger-bg); color: var(--danger-text); font-size: var(--fs-caption); font-weight: 700; line-height: 1.2; }
    .dl { flex: none; width: 18px; height: 18px; margin-left: auto; color: var(--text-secondary); }

    /* 07 Germany */
    .de-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .toggle { position: relative; display: inline-grid; grid-template-columns: 1fr 1fr; padding: 3px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg); font-size: var(--fs-caption); font-weight: 700; line-height: 1; }
    .toggle .en, .toggle .de { position: relative; z-index: 1; padding: 6px 12px; text-align: center; }
    .toggle .en { color: var(--text-secondary); }
    .toggle .de { color: var(--button-text); }
    .knob { position: absolute; top: 3px; bottom: 3px; left: 50%; width: calc(50% - 3px); border-radius: 999px; background: var(--button-bg); }
    .chip { padding: 5px 12px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-soft-text); font-size: var(--fs-small); font-weight: 600; }

    /* 08 Privacy */
    .eu-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .lock { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 12px; background: var(--accent-soft); color: var(--accent-soft-text); }
    .lock svg { width: 20px; height: 20px; }
    .delete { display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border: 1px solid var(--border-strong); border-radius: 999px; color: var(--text-secondary); font-size: var(--fs-small); font-weight: 600; }
    .delete svg { width: 15px; height: 15px; }

    /* Coming soon */
    .soon-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; flex: 1; align-content: end; align-items: start; margin-top: 12px; }
    .soon-item { display: flex; align-items: flex-start; gap: 14px; }
    .soon-icon { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 12px; background: var(--accent-soft); color: var(--accent-soft-text); }
    .soon-icon svg { width: 20px; height: 20px; }
    .soon h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: var(--fs-body); }
    .soon-badge { padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-soft-text); font-size: var(--fs-caption); font-weight: 600; line-height: 1.4; letter-spacing: .08em; text-transform: uppercase; }

    /* Hover and in-view animations; reduced motion keeps the final state above. */
    @media (prefers-reduced-motion: no-preference) {
      .card { transition: border-color .2s, transform .2s, box-shadow .2s; }
      .card:hover { border-color: var(--border-strong); box-shadow: var(--shadow-md); transform: translateY(-2px); }
      .blue:hover { border-color: var(--primary-700); }

      .match b, .hl mark { transition: opacity .5s 1s, background-color .5s 1s; }
      .hl-2 mark { transition-delay: 1.3s; }
      .card:not(.play) .match b { opacity: 0; }
      .card:not(.play) .hl mark { background: transparent; color: inherit; }
      .review { transition: opacity .4s 1.6s; }
      .card:not(.play) .review { opacity: 0; }

      .bar > span { transition: width .9s cubic-bezier(.2, .7, .2, 1) calc(.3s + var(--i) * .12s); }
      .card:not(.play) .bar > span { width: 0; }

      .kw li { transition: opacity .35s, transform .35s; transition-delay: calc(.2s + var(--i) * .16s); }
      .kw svg { transition: transform .3s cubic-bezier(.3, 1.6, .5, 1); transition-delay: calc(.35s + var(--i) * .16s); }
      .card:not(.play) .kw li { opacity: 0; transform: translateY(-6px); }
      .card:not(.play) .kw svg { transform: scale(0); }

      .old span::after { transition: transform .5s .3s; }
      .card:not(.play) .old span::after { transform: scaleX(0); }
      .ch { transition: opacity 0s calc(1s + var(--i) * 40ms); }
      .card:not(.play) .ch { opacity: 0; }
      .play .caret { animation: caret .8s steps(1) 1s 4; }
      .impact { transition: opacity .4s 2.6s, transform .4s 2.6s; }
      .card:not(.play) .impact { opacity: 0; transform: translateY(4px); }

      .checks li { transition: opacity .3s; transition-delay: calc(.4s + var(--i) * .3s); }
      .checks svg { transition: transform .3s cubic-bezier(.3, 1.6, .5, 1); transition-delay: calc(.5s + var(--i) * .3s); }
      .card:not(.play) .checks li { opacity: .35; }
      .card:not(.play) .checks svg { transform: scale(0); }
      .ok { transition: opacity .4s .2s; }
      .card:not(.play) .ok { opacity: 0; }

      .paper { transition: transform .6s cubic-bezier(.2, .7, .2, 1) .3s; }
      .card:not(.play) .paper { transform: translateY(12px); }
      .dl { transition: transform .5s cubic-bezier(.3, 1.6, .5, 1) .7s; }
      .card:not(.play) .dl { transform: translateY(-6px); }

      .knob { transition: left .5s cubic-bezier(.2, .7, .2, 1) .5s; }
      .toggle .en, .toggle .de { transition: color .3s .55s; }
      .card:not(.play) .knob { left: 3px; }
      .card:not(.play) .toggle .en { color: var(--button-text); }
      .card:not(.play) .toggle .de { color: var(--text-secondary); }
      .chip { transition: opacity .4s, transform .4s; transition-delay: calc(.9s + var(--i) * .2s); }
      .card:not(.play) .chip { opacity: 0; transform: translateY(4px); }

      .lock { transition: transform .4s cubic-bezier(.3, 1.6, .5, 1) .4s; }
      .card:not(.play) .lock { transform: scale(.8); }
    }
    @keyframes caret { 0% { opacity: 1; } 50% { opacity: 0; } }

    @media (max-width: 960px) {
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      .box { padding: 32px; }
      .head { margin-bottom: 32px; }
      .head-side .cta { width: 100%; }
      .grid { grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto; }
      .wide, .tall { grid-column: auto; grid-row: auto; }
      .card { padding: 24px; }
      .tailor-row, .soon-row { grid-template-columns: minmax(0, 1fr); }
      .arrow { justify-self: center; transform: rotate(90deg); }
    }
    @media (max-width: 400px) { .card { padding: 20px; } }
  `,
})
export class FeaturesSection {
  readonly startHref = inject(AuthService).startHref;
  private readonly destroyRef = inject(DestroyRef);
  readonly before = MATCH_BEFORE;
  readonly after = MATCH_AFTER;
  readonly atsScore = ATS_SCORE;
  readonly atsBars = ATS_BARS;
  readonly keywords = KEYWORDS;
  readonly missing = MISSING_KEYWORDS;
  readonly rewrite = translateSignal('home.features.rewrite.after');
  readonly rewriteChars = computed(() => [...this.rewrite()]);
  readonly importChecks = IMPORT_CHECKS;
  readonly tone = scoreTone;
  readonly played = signal(new Set<CardId>());
  readonly atsValue = signal(0);

  play(id: CardId): void {
    this.played.update((ids) => new Set(ids).add(id));
  }

  /** Counts the score ring up from 0 once in view; jumps straight to it for reduced motion. */
  playAts(animate: boolean): void {
    this.play('ats');
    if (!animate) {
      this.atsValue.set(ATS_SCORE);
      return;
    }
    const duration = 1200;
    let start = 0;
    let frame = 0;
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / duration);
      this.atsValue.set(ATS_SCORE * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    this.destroyRef.onDestroy(() => cancelAnimationFrame(frame));
  }
}
