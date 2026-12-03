/**
 * Language in the URL: English pages live at /, German pages at /de (e.g. /de/pricing).
 * The legal pages are the exception: they have their own EN/DE texts and show the German one
 * with ?lang=de. Pure functions, also used at build time (prerendering, SEO data).
 */

export type Lang = 'en' | 'de';
export const LANGS: readonly Lang[] = ['en', 'de'];
export const DEFAULT_LANG: Lang = 'en';

/** Pages with their own German text and therefore their own German path. */
const PAIRS: readonly (readonly [en: string, de: string])[] = [
  ['/tailor-cv-to-job-description', '/de/lebenslauf-an-stellenanzeige-anpassen'],
  ['/ats-cv-checker', '/de/lebenslauf-ats-check'],
];
/** Pages that exist in one language only. */
const EN_ONLY = ['/compare/rezumo-vs-chatgpt'];
const DE_ONLY = ['/de/lebenslauf-werkstudent'];
export const LEGAL_PATHS = ['/imprint', '/privacy', '/terms'];

function split(url: string): { path: string; params: URLSearchParams; hash: string } {
  const parsed = new URL(url, 'http://x');
  return { path: parsed.pathname, params: parsed.searchParams, hash: parsed.hash };
}

function join(path: string, params: URLSearchParams, hash: string): string {
  const query = params.toString();
  return path + (query ? `?${query}` : '') + hash;
}

function internal(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/\\') && !url.startsWith('/api');
}

/** The language of a URL (path plus optional query). */
export function langOf(url: string): Lang {
  const { path, params } = split(url);
  if (path === '/de' || path.startsWith('/de/')) return 'de';
  if (LEGAL_PATHS.includes(path) && params.get('lang') === 'de') return 'de';
  return 'en';
}

/** The path without its /de prefix (/de/pricing → /pricing), for path checks that hold in both languages. */
export function unprefixed(path: string): string {
  if (path === '/de') return '/';
  return path.startsWith('/de/') ? path.slice(3) : path;
}

/** The English path of a German one, or null when the page has no English version. */
function englishPath(path: string): string | null {
  const pair = PAIRS.find(([, de]) => de === path);
  if (pair) return pair[0];
  if (DE_ONLY.includes(path)) return null;
  if (path === '/de') return '/';
  return path.startsWith('/de/') ? path.slice(3) : path;
}

/** The German path of an English one, or null when the page has no German version. */
function germanPath(path: string): string | null {
  const pair = PAIRS.find(([en]) => en === path);
  if (pair) return pair[1];
  if (EN_ONLY.includes(path) || LEGAL_PATHS.includes(path)) return null;
  return path === '/' ? '/de' : `/de${path}`;
}

/**
 * A link target in the given language. Links that already name a language (a /de path, a legal
 * page with ?lang=de) and pages without a version in that language stay as they are.
 */
export function localizeUrl(url: string, lang: Lang): string {
  if (lang === 'en' || !internal(url) || langOf(url) === 'de') return url;
  const { path, params, hash } = split(url);
  if (LEGAL_PATHS.includes(path)) {
    params.set('lang', 'de');
    return join(path, params, hash);
  }
  return join(germanPath(path) ?? path, params, hash);
}

/**
 * The same page in the other language, for the language switch; falls back to that language's
 * homepage when the page exists in one language only. `exact` is false then.
 */
export function alternateUrl(url: string, lang: Lang): { url: string; exact: boolean } {
  const { path, params, hash } = split(url);
  if (langOf(url) === lang) return { url, exact: true };
  if (LEGAL_PATHS.includes(path)) {
    if (lang === 'de') params.set('lang', 'de');
    else params.delete('lang');
    return { url: join(path, params, hash), exact: true };
  }
  const target = lang === 'de' ? germanPath(path) : englishPath(path);
  if (target === null) return { url: lang === 'de' ? '/de' : '/', exact: false };
  return { url: join(target, params, hash), exact: true };
}
