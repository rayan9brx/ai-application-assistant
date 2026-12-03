import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalizePath } from '../../core/i18n';
import { AuthService } from '../../core/auth.service';
import { CheckIcon } from '../../shared/check-icon';
import { HeroVisual } from './hero-visual';
import { Reveal } from './reveal';

@Component({
  selector: 'app-hero',
  imports: [CheckIcon, HeroVisual, LocalizePath, TranslocoPipe],
  hostDirectives: [Reveal],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero {
  private readonly auth = inject(AuthService);
  /** Tailoring, through sign-up for guests. */
  readonly tailorHref = computed(() => this.auth.gate('/tailor'));
  /** The free ATS check, through sign-up for guests. */
  readonly checkHref = this.auth.startHref;
  readonly trust = [0, 1, 2, 3].map((i) => `home.hero.trust.${i}`);
}
