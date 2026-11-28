/**
 * The public, indexable pages: prerendered at build time (app.routes.server.ts) and given their
 * meta description, canonical URL and hreflang links by Seo. Keep public/sitemap.xml and
 * public/llms.txt in sync when you add or remove a page here.
 */

/** The site's public origin, for canonical URLs, og:url and JSON-LD. Change it if the domain changes. */
export const SITE_URL = 'https://rezumo.com';

export type PageLang = 'en' | 'de';

export interface PublicPage {
  /** Path with a leading slash, without query string ('/' for the homepage). */
  path: string;
  lang: PageLang;
  description: string;
  /** The same page in each language (path + optional query); the page itself is included. */
  alternates?: Partial<Record<PageLang, string>>;
}

export const PUBLIC_PAGES: readonly PublicPage[] = [
  {
    path: '/',
    lang: 'en',
    description:
      'Rezumo is an AI CV builder for job seekers in Germany. Tailor your CV to any job ad, check it for ATS compatibility and export an ATS-friendly PDF. Free to start.',
  },
  {
    path: '/pricing',
    lang: 'en',
    description:
      'Rezumo pricing: start free with one CV, an AI CV score and PDF download. Pro adds unlimited AI rewrites and CV tailoring; Lifetime is a one-time payment.',
  },
  {
    path: '/templates',
    lang: 'en',
    description:
      'ATS-friendly CV templates, including the tabular German Lebenslauf layout. Pick a template, fill it in and export a PDF that applicant tracking systems can read.',
  },
  {
    path: '/examples',
    lang: 'en',
    description: 'CV examples that show how a clear, ATS-friendly CV is structured, for jobs in Germany and beyond.',
  },
  {
    path: '/tools',
    lang: 'en',
    description: 'All Rezumo tools for your job application: CV Checker, keyword scanner, CV tailoring and more.',
  },
  {
    path: '/tailor-cv-to-job-description',
    lang: 'en',
    description:
      'Tailor your CV to a job description with AI: paste the job ad, see your match score and missing keywords, and accept or reject every suggested change.',
    alternates: { en: '/tailor-cv-to-job-description', de: '/de/lebenslauf-an-stellenanzeige-anpassen' },
  },
  {
    path: '/ats-cv-checker',
    lang: 'en',
    description:
      'Free ATS CV checker: find out how an applicant tracking system reads your CV, get a score and a list of fixes before you apply.',
    alternates: { en: '/ats-cv-checker', de: '/de/lebenslauf-ats-check' },
  },
  {
    path: '/compare/rezumo-vs-chatgpt',
    lang: 'en',
    description:
      'Rezumo vs ChatGPT for your CV: a factual comparison of what each tool does, from ATS checks and tailoring to templates, PDF export and where data is stored.',
  },
  {
    path: '/de/lebenslauf-an-stellenanzeige-anpassen',
    lang: 'de',
    description:
      'Lebenslauf an die Stellenanzeige anpassen mit KI: Anzeige einfügen, Match-Score und fehlende Keywords sehen und jede Änderung einzeln annehmen oder ablehnen.',
    alternates: { en: '/tailor-cv-to-job-description', de: '/de/lebenslauf-an-stellenanzeige-anpassen' },
  },
  {
    path: '/de/lebenslauf-ats-check',
    lang: 'de',
    description:
      'Kostenloser ATS-Check für deinen Lebenslauf: So liest ein Bewerbermanagementsystem deinen Lebenslauf. Score und konkrete Verbesserungen vor der Bewerbung.',
    alternates: { en: '/ats-cv-checker', de: '/de/lebenslauf-ats-check' },
  },
  {
    path: '/de/lebenslauf-werkstudent',
    lang: 'de',
    description:
      'Lebenslauf für Werkstudentenjobs: Aufbau, was hineingehört und wie du ihn an die Stellenanzeige anpasst, mit ATS-freundlicher PDF-Vorlage.',
  },
  {
    path: '/imprint',
    lang: 'en',
    description: 'Imprint (Impressum) of Rezumo: the provider and contact details required by German law.',
    alternates: { en: '/imprint', de: '/imprint?lang=de' },
  },
  {
    path: '/privacy',
    lang: 'en',
    description: 'Privacy policy (Datenschutzerklärung) of Rezumo: what data we process, why, where it is stored and your rights under the GDPR.',
    alternates: { en: '/privacy', de: '/privacy?lang=de' },
  },
  {
    path: '/terms',
    lang: 'en',
    description: 'Terms of Service (AGB) of Rezumo.',
    alternates: { en: '/terms', de: '/terms?lang=de' },
  },
];

export function publicPage(path: string): PublicPage | undefined {
  return PUBLIC_PAGES.find((page) => page.path === path);
}
