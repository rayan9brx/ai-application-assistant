import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { Seo } from '../../core/seo';
import { FaqItem } from '../pricing/pricing-config';
import { Reveal } from './reveal';

const HOME_FAQ: readonly FaqItem[] = [
  {
    question: 'What does Rezumo do?',
    answer:
      'You paste a job ad and upload your CV. Rezumo shows your match score, finds missing keywords, and rewrites your CV to fit the job. You review every change and download a clean PDF.',
  },
  {
    question: 'Is Rezumo free?',
    answer: 'Yes. Rezumo is in free beta, and all features are free right now. No credit card needed.',
  },
  {
    question: 'Will my CV pass applicant tracking systems?',
    answer:
      'Rezumo uses simple, ATS-friendly layouts and checks for missing keywords, so ATS software can read your CV correctly. No tool can guarantee an interview, but you avoid the most common reasons CVs get filtered out.',
  },
  {
    question: 'Does the AI make things up?',
    answer:
      'No. Rezumo only rewrites what’s already in your CV. It never adds jobs, skills or numbers you didn’t give it, and you accept or reject every change.',
  },
  {
    question: 'How is it different from ChatGPT?',
    answer:
      'ChatGPT gives you text. Rezumo gives you an ATS score, keyword matching, a change-by-change review and a ready PDF in one place, with no prompts to write.',
  },
  {
    question: 'Does it work for German CVs?',
    answer:
      'Yes. Rezumo supports German and English CVs, including the tabular Lebenslauf, Werkstudent and internship applications.',
  },
  {
    question: 'Is my data private?',
    answer:
      'Your data is stored in the EU. To generate results, your CV text is processed by our AI provider (Anthropic). You can delete your account and all your data at any time.',
  },
  {
    question: 'Can I download a PDF or Word file?',
    answer: 'You can download an ATS-friendly PDF. Word export is coming soon.',
  },
];

/** The homepage FAQ and the closing call to action. */
@Component({
  selector: 'app-faq-section',
  hostDirectives: [Reveal],
  template: `
    <section class="faq" aria-labelledby="faq-title">
      <div class="faq-intro">
        <p class="faq-label">FAQ</p>
        <h2 id="faq-title" class="faq-title">Questions, answered.</h2>
        <p class="faq-contact">Still unsure? <a href="mailto:brx.rayan@gmail.com">Email us.</a></p>
      </div>

      <div class="faq-list">
        @for (item of items; track item.question; let i = $index) {
          <div class="faq-item" [class.open]="openIndex() === i">
            <h3>
              <button
                type="button"
                class="faq-q"
                [id]="'home-faq-q-' + i"
                [attr.aria-expanded]="openIndex() === i"
                [attr.aria-controls]="'home-faq-a-' + i"
                (click)="toggle(i)"
              >
                <span>{{ item.question }}</span>
                <span class="faq-icon" aria-hidden="true"></span>
              </button>
            </h3>
            <div
              class="faq-a"
              role="region"
              [id]="'home-faq-a-' + i"
              [attr.aria-labelledby]="'home-faq-q-' + i"
              [attr.inert]="openIndex() === i ? null : ''"
            >
              <div class="faq-a-inner"><p>{{ item.answer }}</p></div>
            </div>
          </div>
        }
      </div>
    </section>

    <section class="final" aria-labelledby="final-title">
      <h2 id="final-title">Your next interview starts with a better CV</h2>
      <p class="final-sub">Paste a job description, get a tailored, ATS-ready CV in seconds.</p>
      <div class="final-actions">
        <a class="final-cta" [href]="tailorHref()">
          Tailor my CV for free
          <svg class="arrow" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
            <path d="M4 10h11m-4-4.5L15.5 10 11 14.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </a>
        <a class="final-ghost" [href]="checkHref()">Check my CV</a>
      </div>
      <p class="final-trust">Free to start · No credit card · Works in EN &amp; DE</p>
    </section>
  `,
  styles: `
    :host { display: block; }
    .faq {
      display: grid; grid-template-columns: minmax(0, 30fr) minmax(0, 70fr); gap: 64px; align-items: start;
      width: 100%; max-width: var(--container); margin-inline: auto; padding: 80px var(--gutter);
    }
    .faq-intro { position: sticky; top: 96px; }
    .faq-label { margin: 0 0 16px; font-size: .8125rem; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; color: var(--text-secondary); }
    .faq-title { margin: 0; font-size: 2.75rem; font-weight: 400; line-height: 1.05; letter-spacing: -.03em; color: var(--text); }
    .faq-contact { margin: 20px 0 0; font-size: .9375rem; color: var(--text-secondary); }
    .faq-contact a { color: var(--primary-600); text-decoration: none; }
    .faq-contact a:hover { text-decoration: underline; text-underline-offset: 3px; }
    .faq-list { border-top: 1px solid var(--text); }
    .faq-item { border-bottom: 1px solid var(--border); }
    .faq-item h3 { margin: 0; font: inherit; }
    .faq-q {
      display: flex; align-items: center; justify-content: space-between; gap: 24px;
      width: 100%; padding: 18px 0; border: 0; background: none; cursor: pointer;
      font: inherit; font-size: 1.0625rem; font-weight: 400; line-height: 1.3; text-align: left; color: var(--text);
    }
    .faq-q:focus-visible { outline: 2px solid var(--primary-600); outline-offset: 4px; border-radius: 4px; }
    .faq-icon { position: relative; flex: none; width: 18px; height: 18px; }
    .faq-icon::before, .faq-icon::after {
      content: ''; position: absolute; top: 50%; left: 0; width: 100%; height: 1.5px; margin-top: -.75px;
      background: currentColor; transition: transform .3s ease;
    }
    .faq-icon::after { transform: rotate(90deg); }
    .open .faq-icon::after { transform: rotate(0deg); }
    .faq-a { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .35s ease; }
    .open .faq-a { grid-template-rows: 1fr; }
    .faq-a-inner { overflow: hidden; }
    .faq-a p {
      max-width: 640px; margin: 0; padding: 0 0 18px;
      font-size: .9375rem; line-height: 1.6; color: var(--text-secondary);
      opacity: 0; transition: opacity .3s ease;
    }
    .open .faq-a p { opacity: 1; }
    @media (max-width: 900px) {
      .faq { grid-template-columns: 1fr; gap: 32px; padding-block: 56px; }
      .faq-intro { position: static; }
      .faq-title { font-size: 2rem; }
    }
    .final {
      position: relative; isolation: isolate; overflow: hidden;
      display: grid; justify-items: center; gap: 20px;
      margin-top: 120px; padding: 80px 40px; border-radius: 28px;
      background: linear-gradient(135deg, var(--primary-600) 0%, var(--primary-700) 55%, var(--primary-800) 100%);
      color: var(--white); text-align: center;
    }
    .final::before, .final::after { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; }
    .final::before {
      background: radial-gradient(60% 70% at 50% 0%, color-mix(in srgb, var(--primary-300) 45%, transparent), transparent 70%);
    }
    .final::after {
      background-image: radial-gradient(color-mix(in srgb, var(--white) 18%, transparent) 1px, transparent 1px);
      background-size: 22px 22px;
      mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, var(--black), transparent 75%);
      -webkit-mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, var(--black), transparent 75%);
    }
    .final h2 { max-width: 20ch; font-size: clamp(1.875rem, 4vw, 2.75rem); font-weight: 700; line-height: 1.1; letter-spacing: -.04em; text-wrap: balance; }
    .final-sub { max-width: 44ch; margin: 0; font-size: 1.125rem; line-height: 1.5; color: var(--primary-50); text-wrap: balance; }
    .final-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 12px; }
    .final-cta, .final-ghost {
      display: inline-flex; align-items: center; justify-content: center; gap: 10px;
      min-height: 56px; padding: 16px 36px; border-radius: 999px;
      font-size: 1.0625rem; font-weight: 700; text-decoration: none;
      transition: transform .18s ease, box-shadow .18s ease, background-color .18s ease, color .18s ease;
    }
    .final-cta {
      background: var(--white); color: var(--primary-700);
      box-shadow: 0 10px 28px color-mix(in srgb, var(--primary-900) 35%, transparent);
    }
    .final-cta .arrow { transition: transform .18s ease; }
    .final-cta:hover {
      color: var(--primary-900); transform: translateY(-2px);
      box-shadow: 0 16px 36px color-mix(in srgb, var(--primary-900) 45%, transparent);
    }
    .final-cta:hover .arrow { transform: translateX(4px); }
    .final-ghost {
      background: transparent; color: var(--white);
      border: 1.5px solid color-mix(in srgb, var(--white) 70%, transparent);
    }
    .final-ghost:hover { background: color-mix(in srgb, var(--white) 12%, transparent); border-color: var(--white); transform: translateY(-2px); }
    .final-cta:focus-visible, .final-ghost:focus-visible { outline: 3px solid var(--white); outline-offset: 3px; }
    .final-trust { margin: 4px 0 0; font-size: .875rem; font-weight: 500; color: var(--white); }
    @media (prefers-reduced-motion: reduce) {
      .faq-a, .faq-a p, .faq-icon::before, .faq-icon::after { transition: none; }
      .final-cta, .final-ghost, .final-cta .arrow { transition: none; }
      .final-cta:hover, .final-ghost:hover, .final-cta:hover .arrow { transform: none; }
    }
    @media (max-width: 640px) {
      .final { margin-top: 72px; padding: 48px 20px; border-radius: 20px; gap: 16px; }
      .final-sub { font-size: 1rem; }
      .final-actions { flex-direction: column; align-self: stretch; }
      .final-cta, .final-ghost { width: 100%; padding: 14px 24px; }
    }
  `,
})
export class FaqSection implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly seo = inject(Seo);
  readonly tailorHref = computed(() => this.auth.gate('/tailor'));
  readonly checkHref = this.auth.startHref;
  readonly items = HOME_FAQ;
  /** Only one answer is open at a time; the first starts open. */
  readonly openIndex = signal<number | null>(0);

  /** The questions also become FAQPage structured data. */
  ngOnInit(): void {
    this.seo.addFaq(this.items);
  }

  toggle(index: number): void {
    this.openIndex.update((current) => (current === index ? null : index));
  }
}
