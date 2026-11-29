import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { CheckIcon } from '../../shared/check-icon';
import { HeroVisual } from './hero-visual';
import { Reveal } from './reveal';

@Component({
  selector: 'app-hero',
  imports: [CheckIcon, HeroVisual],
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
  readonly trust = ['Free to start', 'No credit card', 'Data stored in the EU', 'English & German CVs'];
}
