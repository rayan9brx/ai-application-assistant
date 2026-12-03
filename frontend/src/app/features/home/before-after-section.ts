import { Component, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { BulletRewriteMock } from './bullet-rewrite-mock';
import { Reveal } from './reveal';
import { SectionHead } from './section-head';

/** One bullet point before and after Rezumo's rewrite. */
@Component({
  selector: 'app-before-after-section',
  imports: [BulletRewriteMock, Reveal, SectionHead, TranslocoPipe],
  template: `
    <section aria-labelledby="before-after-title">
      <app-section-head [pill]="'home.beforeAfter.pill' | transloco" [title]="'home.beforeAfter.title' | transloco" headingId="before-after-title">
        <p>{{ 'home.beforeAfter.text' | transloco }}</p>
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
