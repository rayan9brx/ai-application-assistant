import { Component, signal } from '@angular/core';
import { BulletRewriteMock } from './bullet-rewrite-mock';
import { Reveal } from './reveal';
import { SectionHead } from './section-head';

/** One bullet point before and after Rezumo's rewrite. */
@Component({
  selector: 'app-before-after-section',
  imports: [BulletRewriteMock, Reveal, SectionHead],
  template: `
    <section aria-labelledby="before-after-title">
      <app-section-head pill="Before / after" title="From a vague duty to a clear result" headingId="before-after-title">
        <p>Rezumo turns weak bullet points into concrete achievements, using only what you tell it.</p>
      </app-section-head>
      <div class="mock-wrap" appReveal (revealed)="start($event)">
        @defer (on viewport) {
          <app-bullet-rewrite-mock [play]="playing()" [animate]="animate()" />
        } @placeholder {
          <div class="placeholder" aria-hidden="true"></div>
        }
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    .mock-wrap { max-width: 640px; margin-inline: auto; }
    .placeholder { min-height: 300px; }
  `,
})
export class BeforeAfterSection {
  readonly playing = signal(false);
  readonly animate = signal(true);

  start(animate: boolean): void {
    this.animate.set(animate);
    this.playing.set(true);
  }
}
