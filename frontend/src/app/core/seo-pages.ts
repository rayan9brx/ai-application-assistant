/**
 * The public, indexable pages: prerendered at build time (app.routes.server.ts) and given their
 * meta description, canonical URL and hreflang links by Seo. The descriptions are translation
 * keys (`seo.<key>` in src/assets/i18n/<lang>.json). Keep public/sitemap.xml and public/llms.txt
 * in sync when you add or remove a page here.
 */
import { Lang } from './i18n-paths';

/** The site's public origin, for canonical URLs, og:url and JSON-LD. Change it if the domain changes. */
export const SITE_URL = 'https://rezumo.eu';

export type PageLang = Lang;

export interface PublicPage {
  /** Path with a leading slash, without query string ('/' for the homepage). */
  path: string;
  lang: PageLang;
  /** The description is `seo.<key>` in the page's language. */
  key: string;
  /** The same page in each language (path + optional query); the page itself is included. */
  alternates?: Partial<Record<PageLang, string>>;
}

/** Pages with the same content in both languages: English at the path, German under /de. */
const SHARED: readonly { path: string; key: string }[] = [
  { path: '/', key: 'home' },
  { path: '/pricing', key: 'pricing' },
  { path: '/templates', key: 'templates' },
  { path: '/examples', key: 'examples' },
  { path: '/tools', key: 'tools' },
];

const germanPath = (path: string) => (path === '/' ? '/de' : `/de${path}`);

const pair = (en: string, de: string) => ({ en, de });
const TAILOR = pair('/tailor-cv-to-job-description', '/de/lebenslauf-an-stellenanzeige-anpassen');
const ATS = pair('/ats-cv-checker', '/de/lebenslauf-ats-check');

export const PUBLIC_PAGES: readonly PublicPage[] = [
  ...SHARED.flatMap(({ path, key }): PublicPage[] => {
    const alternates = pair(path, germanPath(path));
    return [
      { path, lang: 'en', key, alternates },
      { path: germanPath(path), lang: 'de', key, alternates },
    ];
  }),
  { path: TAILOR.en, lang: 'en', key: 'tailorGuide', alternates: TAILOR },
  { path: ATS.en, lang: 'en', key: 'atsGuide', alternates: ATS },
  { path: '/compare/rezumo-vs-chatgpt', lang: 'en', key: 'vsChatgpt' },
  { path: TAILOR.de, lang: 'de', key: 'tailorGuide', alternates: TAILOR },
  { path: ATS.de, lang: 'de', key: 'atsGuide', alternates: ATS },
  { path: '/de/lebenslauf-werkstudent', lang: 'de', key: 'werkstudent' },
  // The legal pages show their German text with ?lang=de (one prerendered page each).
  { path: '/imprint', lang: 'en', key: 'imprint', alternates: pair('/imprint', '/imprint?lang=de') },
  { path: '/privacy', lang: 'en', key: 'privacy', alternates: pair('/privacy', '/privacy?lang=de') },
  { path: '/terms', lang: 'en', key: 'terms', alternates: pair('/terms', '/terms?lang=de') },
];

export function publicPage(path: string): PublicPage | undefined {
  return PUBLIC_PAGES.find((page) => page.path === path);
}
