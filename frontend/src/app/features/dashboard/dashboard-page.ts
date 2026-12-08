import { Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../../core/auth.service';
import { CvApi } from '../../core/cv-api';
import { I18n, LocalizePath } from '../../core/i18n';
import { ONBOARDING_STEPS, OnboardingAnswers } from '../../core/onboarding-options';
import { ApplicationsTable } from './applications-table';

/**
 * /dashboard: greeting, the "Applying for a job?" banner and the application tracker.
 * Saved CVs live in My documents.
 */
@Component({
  selector: 'app-dashboard-page',
  imports: [ApplicationsTable, LocalizePath, TranslocoPipe],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  private readonly api = inject(CvApi);
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18n);
  private readonly transloco = inject(TranslocoService);
  readonly answers = signal<OnboardingAnswers | null>(null);

  readonly firstName = computed(() => {
    const name = this.auth.user()?.user_metadata?.['full_name'];
    return typeof name === 'string' ? (name.trim().split(/s+/)[0] ?? '') : '';
  });
  readonly subline = computed(() => {
    this.i18n.lang();
    return personalLine(this.answers(), (key, params) => this.transloco.translate(key, params));
  });

  constructor() {
    this.api.onboarding().then(
      (state) => this.answers.set(state.answers),
      () => undefined,
    );
  }
}

type Translate = (key: string, params?: Record<string, unknown>) => string;

/** The greeting's second line, from the onboarding answers. */
export function personalLine(answers: OnboardingAnswers | null, t: Translate): string {
  const fallback = t('dashboard.line.fallback');
  if (!answers) return fallback;
  const list = (items: string[], word: string) =>
    items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${t(`dashboard.line.${word}`)} ${items.at(-1)}`;
  const roleStep = ONBOARDING_STEPS.find((s) => s.field === 'roles');
  const labels = roleStep && roleStep.kind === 'multi' ? roleStep.options : [];
  const roles = answers.roles
    .filter((r) => r !== 'other')
    .filter((r) => labels.some((o) => o.key === r))
    .map((r) => t(`onboarding.roles.o.${r}.label`));
  const remote = answers.locations.some((l) => l.toLowerCase() === 'remote');
  const places = answers.locations.filter((l) => l.toLowerCase() !== 'remote');

  if (roles.length || places.length || remote) {
    const shown = list(roles.slice(0, 2), 'and');
    const roleText = roles.length > 2 ? t('dashboard.line.more', { list: shown }) : shown;
    const placeText = list(places.slice(0, 2), 'or');
    const where = places.length
      ? t(remote ? 'dashboard.line.inOrRemote' : 'dashboard.line.in', { places: placeText })
      : remote
        ? t('dashboard.line.remote')
        : '';
    return roles.length
      ? t('dashboard.line.roles', { roles: roleText, where })
      : t('dashboard.line.anyRoles', { where });
  }
  switch (answers.challenge) {
    case 'cv_quality':
    case 'ats':
    case 'tailor':
    case 'job_search':
      return t(`dashboard.line.${answers.challenge}`);
    default:
      return fallback;
  }
}
