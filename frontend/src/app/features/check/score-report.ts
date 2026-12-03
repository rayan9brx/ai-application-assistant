import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CvScore } from '../../core/cv-flow';
import { ParsedField, ParsedFieldRow } from '../../shared/parsed-field-row';
import { ScoreGauge } from '../../shared/score-gauge';
import { ScoreRing } from '../../shared/score-ring';
import { scoreTone } from '../../core/score-tone';
import { SkillPill } from '../../shared/skill-pill';

const CATEGORY_LABELS: [keyof CvScore['categories'], string][] = [
  ['content', 'check.report.cat.content'],
  ['format', 'check.report.cat.format'],
  ['optimization', 'check.report.cat.optimization'],
  ['bestPractices', 'check.report.cat.bestPractices'],
  ['applicationReady', 'check.report.cat.applicationReady'],
];
const FIELD_LABELS: [keyof CvScore['fields'], string][] = [
  ['name', 'check.report.field.name'],
  ['contact', 'check.report.field.contact'],
  ['experience', 'check.report.field.experience'],
  ['education', 'check.report.field.education'],
  ['skills', 'check.report.field.skills'],
];

/** The real score, shown with the same gauge, rings, rows and pills as the landing page. */
@Component({
  selector: 'app-score-report',
  imports: [ParsedFieldRow, ScoreGauge, ScoreRing, SkillPill, TranslocoPipe],
  templateUrl: './score-report.html',
  styleUrl: './score-report.scss',
})
export class ScoreReport {
  readonly score = input.required<CvScore>();
  readonly previous = input<number | null>(null);

  readonly categories = computed(() =>
    CATEGORY_LABELS.map(([key, label]) => ({ label, value: this.score().categories[key] })),
  );
  readonly fields = computed<ParsedField[]>(() =>
    FIELD_LABELS.map(([key, label]) => {
      const field = this.score().fields[key];
      return {
        label,
        detected: field.detected,
        value: field.detail || (field.detected ? 'check.report.detected' : 'check.report.notFound'),
      };
    }),
  );
  readonly delta = computed(() => {
    const previous = this.previous();
    return previous === null ? null : this.score().overall - previous;
  });
  readonly matchTone = computed(() => scoreTone(this.score().jobMatch?.matchPercent ?? 0));
}
