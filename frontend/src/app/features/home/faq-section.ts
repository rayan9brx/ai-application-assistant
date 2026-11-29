import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { Faq } from '../pricing/faq';
import { FaqItem } from '../pricing/pricing-config';
import { Reveal } from './reveal';
import { SectionHead } from './section-head';

const HOME_FAQ: readonly FaqItem[] = [
  {
    question: 'What is Rezumo?',
    answer:
      'Rezumo is an AI CV builder for job seekers in Germany. It tailors your CV to any job ad, checks it for ATS compatibility and exports an ATS-friendly PDF. Free to start, data stored in the EU.',
  },
  {
    question: 'Is Rezumo free?',
    answer:
      'Yes, you can start for free without a credit card: one CV, an ATS score, a few AI rewrites and PDF download. Paid plans add more AI checks and templates.',
    link: { label: 'See pricing', href: '/pricing' },
  },
  {
    question: 'What is an ATS?',
    answer:
      'An Applicant Tracking System is software many companies use to collect and filter applications. It reads your CV as text and looks for the right sections and keywords before a recruiter sees it.',
  },
  {
    question: 'Is my data safe?',
    answer:
      'Your saved CVs are stored in the EU and only you can see them. For the analysis, your CV text is sent encrypted to our AI provider. You can delete your CVs or your whole account anytime in Settings. We never sell your data.',
  },
  {
    question: 'Does it work for German CVs?',
    answer:
      'Yes. The templates follow the tabular Lebenslauf layout, and the checker works with German and English CVs, including Werkstudent jobs and internships.',
  },
  {
    question: 'How is it different from ChatGPT?',
    answer:
      'ChatGPT can rewrite text, but you write the prompts and format the result yourself. Rezumo checks your CV like an ATS, lists what’s missing, fixes it in place and gives you a ready PDF.',
  },
];

/** The homepage FAQ and the closing call to action. */
@Component({
  selector: 'app-faq-section',
  imports: [Faq, SectionHead],
  hostDirectives: [Reveal],
  template: `
    <section aria-labelledby="faq-title">
      <app-section-head pill="FAQ" title="Questions, answered" headingId="faq-title" />
      <div class="faq"><app-faq [items]="items" /></div>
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
    .faq { max-width: 760px; margin-inline: auto; }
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
export class FaqSection {
  private readonly auth = inject(AuthService);
  readonly tailorHref = computed(() => this.auth.gate('/tailor'));
  readonly checkHref = this.auth.startHref;
  readonly items = HOME_FAQ;
}
