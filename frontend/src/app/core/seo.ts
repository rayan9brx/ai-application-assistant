import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, NavigationStart, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { APP_NAME } from './brand';
import { LEGAL_PATHS, langOf } from './i18n-paths';
import { PageLang, SITE_URL, publicPage } from './seo-pages';

/** A question and its plain-text answer, for FAQPage structured data. */
export interface SeoFaq {
  question: string;
  answer: string;
}

const OG_IMAGE = `${SITE_URL}/og-image.png`;
const OG_LOCALE: Record<PageLang, string> = { en: 'en_US', de: 'de_DE' };

/**
 * Per-page SEO tags, also written into the prerendered HTML: meta description, canonical URL,
 * hreflang alternates, Open Graph / Twitter tags, <html lang> and JSON-LD. The page data lives
 * in seo-pages.ts; FAQ blocks register their questions through addFaq().
 */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly doc = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private faqs: SeoFaq[] = [];

  start(): void {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.faqs = [];
        this.setJsonLd('faq', null);
      } else if (event instanceof NavigationEnd) {
        this.apply(event.urlAfterRedirects);
      }
    });
    if (this.router.navigated) this.apply(this.router.url);
  }

  /** Adds questions to the page's FAQPage data (several FAQ blocks on one page are merged). */
  addFaq(items: readonly SeoFaq[]): void {
    this.faqs.push(...items.map(({ question, answer }) => ({ question, answer })));
    this.setJsonLd('faq', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: this.faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    });
  }

  private apply(url: string): void {
    const path = url.split(/[?#]/)[0] || '/';
    const lang = langOf(url);
    const page = publicPage(path);
    this.doc.documentElement.lang = lang;
    this.removeHeadLinks();
    this.setJsonLd('page', null);
    if (!page) return;

    const routeTitle = this.routeTitle();
    const title = routeTitle?.startsWith('title.') ? this.transloco.translate(routeTitle) : (routeTitle ?? this.doc.title);
    const description = this.transloco.translate(`seo.${page.key}`, {}, lang);
    // The legal pages' German text is its own page: /imprint?lang=de.
    const own = LEGAL_PATHS.includes(path) && lang === 'de' ? `${path}?lang=de` : page.path;
    const canonical = SITE_URL + (own === '/' ? '/' : own);
    this.meta.updateTag({ name: 'description', content: description });
    this.addHeadLink({ rel: 'canonical', href: canonical });
    if (page.alternates) {
      for (const [lang, href] of Object.entries(page.alternates)) {
        this.addHeadLink({ rel: 'alternate', hreflang: lang, href: SITE_URL + href });
      }
      const fallback = page.alternates.en ?? page.path;
      this.addHeadLink({ rel: 'alternate', hreflang: 'x-default', href: SITE_URL + fallback });
    }

    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: canonical });
    this.meta.updateTag({ property: 'og:image', content: OG_IMAGE });
    this.meta.updateTag({ property: 'og:locale', content: OG_LOCALE[lang] });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: OG_IMAGE });

    if (page.key === 'home') this.setJsonLd('page', this.homeJsonLd(description));
  }

  private homeJsonLd(description: string): object {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name: APP_NAME,
          url: `${SITE_URL}/`,
          logo: `${SITE_URL}/icon-512.png`,
        },
        {
          '@type': 'SoftwareApplication',
          name: APP_NAME,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          url: `${SITE_URL}/`,
          description,
          inLanguage: ['en', 'de'],
          publisher: { '@id': `${SITE_URL}/#organization` },
          offers: { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'EUR' },
        },
      ],
    };
  }

  private routeTitle(): string | undefined {
    let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    let title: string | undefined;
    while (route) {
      title = route.title ?? title;
      route = route.firstChild;
    }
    return title;
  }

  private addHeadLink(attributes: Record<string, string>): void {
    const link = this.doc.createElement('link');
    for (const [name, value] of Object.entries(attributes)) link.setAttribute(name, value);
    link.setAttribute('data-seo', '');
    this.doc.head.appendChild(link);
  }

  private removeHeadLinks(): void {
    this.doc.head.querySelectorAll('link[data-seo]').forEach((link) => link.remove());
  }

  private setJsonLd(id: string, data: object | null): void {
    this.doc.head.querySelector(`script[data-seo="${id}"]`)?.remove();
    if (!data) return;
    const script = this.doc.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo', id);
    // "<" escaped so text in the data can never close the script tag.
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    this.doc.head.appendChild(script);
  }
}
