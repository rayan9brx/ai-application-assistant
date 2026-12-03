import { Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalizePath } from '../../core/i18n';
import { CV_TEMPLATES, EXAMPLES_HREF, SAMPLE_CV, TEMPLATES_HREF } from '../../core/cv-templates';
import { CvSheet } from '../../shared/cv-sheet';
import { TemplateIcon } from '../../shared/template-icon';
import { Reveal } from './reveal';
import { SectionHead } from './section-head';

interface Category {
  slug: string;
  /** English name; the shown label is home.templates.categories.<slug>. */
  label: string;
  /** True when /examples already has an example CV for it. */
  ready?: boolean;
}

const CATEGORIES: readonly Category[] = [
  { slug: 'software-development', label: 'Software Development', ready: true },
  { slug: 'data-analytics', label: 'Data & Analytics', ready: true },
  { slug: 'working-student', label: 'Working Student (Werkstudent)', ready: true },
  { slug: 'it-support', label: 'IT Support' },
  { slug: 'design-ux', label: 'Design & UX' },
  { slug: 'marketing', label: 'Marketing' },
  { slug: 'sales', label: 'Sales' },
  { slug: 'finance', label: 'Finance' },
  { slug: 'hr', label: 'HR' },
  { slug: 'project-management', label: 'Project Management' },
  { slug: 'customer-service', label: 'Customer Service' },
  { slug: 'internship', label: 'Internship' },
];

/** The five template previews (Classic first) and the CV example categories. */
@Component({
  selector: 'app-templates-section',
  imports: [CvSheet, LocalizePath, SectionHead, TemplateIcon, TranslocoPipe],
  hostDirectives: [Reveal],
  template: `
    <section aria-labelledby="templates-title">
      <app-section-head [pill]="'home.templates.pill' | transloco" [title]="'home.templates.title' | transloco" headingId="templates-title" />
      <ul class="templates" role="list">
        @for (t of templates; track t.id) {
          <li>
            <a class="template" [href]="templatesHref + '#' + t.id | lp">
              <app-cv-sheet class="thumb" [text]="sample" [template]="t.id" crop="3 / 4" [decorative]="true" />
              <span class="foot">
                <app-template-icon [template]="t.id" />
                <span class="name">{{ t.name | transloco }}</span>
                @if (t.id === 'classic') { <span class="recommended">{{ 'home.templates.recommended' | transloco }}</span> }
              </span>
            </a>
          </li>
        }
      </ul>

      <div class="examples">
        <h3>{{ 'home.templates.byRole' | transloco }}</h3>
        <ul class="pills" role="list">
          @for (c of categories; track c.slug) {
            <li><a class="pill" [href]="examplesHref + '?category=' + c.slug | lp">{{ 'home.templates.categories.' + c.slug | transloco }}</a></li>
          }
        </ul>
        <a class="text-link" [href]="examplesHref | lp">{{ 'home.templates.browseAll' | transloco }} <span aria-hidden="true">→</span></a>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    .templates { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
    .template { display: block; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface); color: var(--text); text-decoration: none; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
    .template:hover { border-color: var(--accent); color: var(--text); box-shadow: var(--shadow-sm); transform: translateY(-2px); }
    .thumb { border-bottom: 1px solid var(--border); pointer-events: none; }
    .foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px; }
    .name { font-weight: 600; }
    .recommended { padding: 2px 8px; border-radius: 999px; background: var(--success-bg); color: var(--success-text); font-size: var(--fs-caption); font-weight: 700; }

    .examples { display: grid; justify-items: center; gap: var(--space-4); margin-top: var(--space-7); text-align: center; }
    h3 { font-size: var(--fs-h3); font-weight: 600; color: var(--text); }
    .pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 880px; margin: 0; padding: 0; list-style: none; }
    .pill { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 6px 14px; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); color: var(--text); font-size: var(--fs-small); font-weight: 600; text-decoration: none; }
    a.pill:hover { border-color: var(--accent); background: var(--accent-soft); color: var(--text); }

    @media (prefers-reduced-motion: reduce) { .template:hover { transform: none; } }
    /* Phones and tablets: one swipeable row instead of tiny cards. */
    @media (max-width: 1000px) {
      .templates { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: minmax(180px, 42%); overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 8px; }
      .templates li { scroll-snap-align: start; }
    }
    @media (max-width: 520px) { .templates { grid-auto-columns: 70%; } }
  `,
})
export class TemplatesSection {
  readonly templates = CV_TEMPLATES;
  readonly sample = SAMPLE_CV;
  readonly templatesHref = TEMPLATES_HREF;
  readonly examplesHref = EXAMPLES_HREF;
  /** Only roles with a real example page; the others stay listed above until they're ready. */
  readonly categories = CATEGORIES.filter((c) => c.ready);
}
