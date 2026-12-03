import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalizePath } from '../../core/i18n';
import { AuthService, signupUrl } from '../../core/auth.service';
import { CvFlow } from '../../core/cv-flow';
import { CvPrint } from '../../shared/cv-print';
import { CvSheet } from '../../shared/cv-sheet';
import { CV_TEMPLATES, CvTemplateId, SAMPLE_CV, TEMPLATES_HREF } from '../../core/cv-templates';
import { CHECK_HREF } from '../../core/menu-config';
import { TemplateIcon } from '../../shared/template-icon';

/** The /check link that opens the checker with a template chosen (behind sign-up for guests). */
export const useTemplatePath = (id: string) => `${CHECK_HREF}?template=${id}`;

interface Variant {
  id: string;
  name: string;
  description: string;
}

interface TemplateSection {
  template: CvTemplateId;
  pill: string;
  headline: string;
  text: string;
  /** Preview-only styles of the template, drawn by the ::ng-deep rules in templates-page.scss. */
  variants: readonly Variant[];
}

/** The variants of each template; texts are templatesPage.sections.<template>.* translation keys. */
const VARIANTS: Readonly<Record<CvTemplateId, readonly string[]>> = {
  classic: ['standard'],
  simple: ['classic', 'centered', 'minimal'],
  modern: ['accent', 'tinted', 'bold'],
  compact: ['dense', 'boxed'],
  creative: ['bar', 'deep', 'strip'],
};

const SECTIONS: readonly TemplateSection[] = (Object.keys(VARIANTS) as CvTemplateId[]).map((template) => {
  const key = `templatesPage.sections.${template}`;
  return {
    template,
    pill: `${key}.pill`,
    headline: `${key}.headline`,
    text: `${key}.text`,
    variants: VARIANTS[template].map((id) => ({
      id,
      name: `${key}.variants.${id}.name`,
      description: `${key}.variants.${id}.description`,
    })),
  };
});

/** Accent colors for the previews; each is a color token. */
const COLORS = [
  { id: 'indigo', label: 'templatesPage.colors.indigo', value: 'var(--cv-indigo)' },
  { id: 'navy', label: 'templatesPage.colors.navy', value: 'var(--cv-navy)' },
  { id: 'teal', label: 'templatesPage.colors.teal', value: 'var(--success-text)' },
  { id: 'red', label: 'templatesPage.colors.red', value: 'var(--danger-text)' },
  { id: 'amber', label: 'templatesPage.colors.amber', value: 'var(--warning-text)' },
  { id: 'charcoal', label: 'templatesPage.colors.charcoal', value: 'var(--text)' },
] as const;

const FONTS = [
  { id: 'sans', label: 'templatesPage.fonts.sans', value: 'var(--font-cv)' },
  { id: 'serif', label: 'templatesPage.fonts.serif', value: "Georgia, 'Times New Roman', serif" },
  { id: 'arial', label: 'templatesPage.fonts.arial', value: 'Arial, Helvetica, sans-serif' },
] as const;

const FEATURES = [
  { icon: 'ats', title: 'templatesPage.features.ats.title', text: 'templatesPage.features.ats.text' },
  { icon: 'pdf', title: 'templatesPage.features.pdf.title', text: 'templatesPage.features.pdf.text' },
  { icon: 'ai', title: 'templatesPage.features.ai.title', text: 'templatesPage.features.ai.text' },
] as const;

const FAQ = Array.from({ length: 4 }, (_, i) => ({ q: `templatesPage.faq.${i}.q`, a: `templatesPage.faq.${i}.a` }));

type ColorId = (typeof COLORS)[number]['id'];
type FontId = (typeof FONTS)[number]['id'];

/**
 * /templates: one long page with every template type as its own section (#simple, #modern…),
 * a sticky bar that restyles all previews live, and features + FAQ at the end.
 */
@Component({
  selector: 'app-templates-page',
  imports: [CvSheet, LocalizePath, TemplateIcon, TranslocoPipe],
  templateUrl: './templates-page.html',
  styleUrl: './templates-page.scss',
  host: {
    '[style.--cv-accent]': 'accent()',
    '[style.--cv-font]': 'font()',
    '[class.no-dividers]': '!dividers()',
    '[class.indent]': 'indent()',
  },
})
export class TemplatesPage {
  readonly sections = SECTIONS.map((section) => ({
    ...section,
    name: (({ label, name }) => label ?? name)(CV_TEMPLATES.find((t) => t.id === section.template)!),
  }));
  readonly colors = COLORS;
  readonly fonts = FONTS;
  readonly features = FEATURES;
  readonly faq = FAQ;
  readonly sample = SAMPLE_CV;
  readonly auth = inject(AuthService);

  readonly color = signal<ColorId>('indigo');
  readonly fontId = signal<FontId>('sans');
  readonly dividers = signal(true);
  readonly indent = signal(false);
  readonly accent = computed(() => COLORS.find((c) => c.id === this.color())!.value);
  readonly font = computed(() => FONTS.find((f) => f.id === this.fontId())!.value);
  /** The visible slide of each carousel, by template. */
  readonly active = signal<Partial<Record<CvTemplateId, number>>>({});
  readonly downloading = signal<string | null>(null);
  readonly error = signal('');

  private readonly flow = inject(CvFlow);
  private readonly printer = inject(CvPrint);

  constructor() {
    // Coming from another page (/templates#modern, or an old /templates/modern link): the
    // router jumps there instantly, so restart from the top and scroll to the section smoothly.
    const fragment = inject(ActivatedRoute).snapshot.fragment;
    afterNextRender(() => {
      const target = fragment && document.getElementById(fragment);
      if (!target) return;
      queueMicrotask(() => {
        scrollTo({ top: 0, behavior: 'instant' });
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  customizeHref(template: CvTemplateId): string {
    return this.auth.gate(useTemplatePath(template));
  }

  /** Guests sign up first and come back to this section. */
  downloadHref(template: CvTemplateId): string {
    return signupUrl(`${TEMPLATES_HREF}#${template}`);
  }

  /** Remembered on this device too, so the choice survives sign-up and email confirmation. */
  choose(template: CvTemplateId): void {
    this.flow.setTemplate(template);
  }

  setFont(event: Event): void {
    this.fontId.set((event.target as HTMLSelectElement).value as FontId);
  }

  move(track: HTMLElement, direction: 1 | -1): void {
    const slide = track.firstElementChild as HTMLElement | null;
    if (!slide) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: direction * (slide.offsetWidth + gap), behavior: 'smooth' });
  }

  scrolled(template: CvTemplateId, track: HTMLElement): void {
    const slide = track.firstElementChild as HTMLElement | null;
    if (!slide) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const last = track.children.length - 1;
    // At the end the last slide may not reach the left edge; count it as active anyway.
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    const index = atEnd ? last : Math.round(track.scrollLeft / (slide.offsetWidth + gap));
    this.active.update((active) => ({ ...active, [template]: Math.min(index, last) }));
  }

  activeIndex(template: CvTemplateId): number {
    return this.active()[template] ?? 0;
  }

  /** The sample CV as a PDF in this template. */
  async download(template: CvTemplateId, key: string): Promise<void> {
    if (this.downloading()) return;
    this.downloading.set(key);
    this.error.set('');
    try {
      // Printed from the same CvSheet as the thumbnails (CvPrint), so the PDF matches them.
      await this.printer.print(this.sample, template, null, `${template}-cv-template`);
    } catch {
      this.error.set('templatesPage.pdfError');
    } finally {
      this.downloading.set(null);
    }
  }
}
