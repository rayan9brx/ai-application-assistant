import { Component } from '@angular/core';
import { BeforeAfterSection } from './before-after-section';
import { FaqSection } from './faq-section';
import { FinalCta } from './final-cta';
import { FeaturesSection } from './features-section';
import { Hero } from './hero';
import { HowItWorks } from './how-it-works';
import { ProblemSection } from './problem-section';
import { TemplatesSection } from './templates-section';
import { WhySection } from './why-section';

/**
 * The landing page as one story: hero → problem → how it works → features → before/after →
 * why Rezumo → templates → FAQ and final CTA. Visuals below the fold load when scrolled to.
 */
@Component({
  selector: 'app-home-page',
  imports: [BeforeAfterSection, FaqSection, FeaturesSection, FinalCta, Hero, HowItWorks, ProblemSection, TemplatesSection, WhySection],
  template: `
    <div class="home">
      <app-hero />
      <app-problem-section />
      <app-how-it-works />
      <app-features-section />
      <app-before-after-section />
      <app-why-section />
      @defer (on viewport) {
        <app-templates-section />
      } @placeholder {
        <div class="templates-placeholder" aria-hidden="true"></div>
      }
      <app-faq-section />
      <app-final-cta />
    </div>
  `,
  styles: `
    .home { display: grid; gap: 120px; padding-bottom: 120px; }
    .home > * { min-width: 0; }
    .templates-placeholder { min-height: 720px; }
    @media (max-width: 640px) { .home { gap: 72px; padding-bottom: 72px; } }
  `,
})
export class HomePage {}
