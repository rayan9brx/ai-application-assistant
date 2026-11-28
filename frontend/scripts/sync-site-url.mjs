// Writes SITE_URL (src/app/core/seo-pages.ts, the one place the domain is set) into the static
// SEO files in public/, which can't import it. Runs before every build (npm "prebuild").
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const source = readFileSync(new URL('src/app/core/seo-pages.ts', root), 'utf8');
const siteUrl = source.match(/export const SITE_URL = '([^']+)'/)?.[1];
if (!siteUrl) throw new Error('SITE_URL not found in src/app/core/seo-pages.ts');

// Any earlier https://rezumo.<tld> origin becomes SITE_URL.
const origin = /https:\/\/(?:www\.)?rezumo\.[a-z]+/g;
for (const file of ['public/sitemap.xml', 'public/robots.txt', 'public/llms.txt']) {
  const url = new URL(file, root);
  const text = readFileSync(url, 'utf8');
  const next = text.replace(origin, siteUrl);
  if (next !== text) writeFileSync(url, next);
}
console.log(`SEO files use ${siteUrl}`);
