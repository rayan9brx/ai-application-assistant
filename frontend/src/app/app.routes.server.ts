import { RenderMode, ServerRoute } from '@angular/ssr';
import { PUBLIC_PAGES } from './core/seo-pages';

/**
 * Public pages are prerendered to static HTML at build time, so search engines and AI crawlers
 * read real content. Everything else (the signed-in app, auth pages) renders in the browser
 * from index.csr.html: point the host's SPA fallback there.
 */
export const serverRoutes: ServerRoute[] = [
  ...PUBLIC_PAGES.map((page): ServerRoute => ({ path: page.path.slice(1), renderMode: RenderMode.Prerender })),
  { path: '**', renderMode: RenderMode.Client },
];
