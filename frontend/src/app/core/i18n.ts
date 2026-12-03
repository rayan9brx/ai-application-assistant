import {
  EnvironmentProviders,
  Injectable,
  Pipe,
  PipeTransform,
  computed,
  inject,
  isDevMode,
  makeEnvironmentProviders,
} from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { Title } from '@angular/platform-browser';
import { CanActivateFn, Router, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslocoLoader, TranslocoService, Translation, provideTransloco } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Lang, alternateUrl, langOf, localizeUrl } from './i18n-paths';
import { Navigation } from './navigation';

export type { Lang } from './i18n-paths';

// German dates and numbers for the date/number pipes (`| date: 'short' : undefined : i18n.locale()`).
registerLocaleData(localeDe);

/** localStorage key of the language the visitor picked in the switch. */
const LANG_KEY = 'rezumo.lang';

/** The texts live in src/assets/i18n/<lang>.json and are bundled as lazy chunks (works when prerendering too). */
@Injectable({ providedIn: 'root' })
class JsonLoader implements TranslocoLoader {
  getTranslation(lang: string): Promise<Translation> {
    const file = lang === 'de' ? import('../../assets/i18n/de.json') : import('../../assets/i18n/en.json');
    return file.then((module) => module.default as Translation);
  }
}

/** Route titles are translation keys starting with "title."; other titles are used as they are. */
@Injectable({ providedIn: 'root' })
class I18nTitleStrategy extends TitleStrategy {
  // Not I18n: it needs the Router, which needs this strategy.
  private readonly title = inject(Title);
  private readonly transloco = inject(TranslocoService);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot);
    if (title) this.title.setTitle(translateTitle(this.transloco, title));
  }
}

function translateTitle(transloco: TranslocoService, title: string): string {
  return title.startsWith('title.') ? transloco.translate(title) : title;
}

export function provideI18n(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTransloco({
      config: {
        availableLangs: ['en', 'de'],
        defaultLang: 'en',
        fallbackLang: 'en',
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
        missingHandler: { useFallbackTranslation: true, logMissingKey: isDevMode() },
      },
      loader: JsonLoader,
    }),
    { provide: TitleStrategy, useClass: I18nTitleStrategy },
  ]);
}

/** The current language (from the URL) and helpers for translated text and localized links. */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly transloco = inject(TranslocoService);
  private readonly navigation = inject(Navigation);
  readonly lang = computed<Lang>(() => langOf(this.navigation.path() + this.navigation.search()));
  /** For Intl and Angular's date pipe. */
  readonly locale = computed(() => (this.lang() === 'de' ? 'de-DE' : 'en-US'));

  /** Loads the language's texts and makes it the active one. */
  async use(lang: Lang): Promise<void> {
    await firstValueFrom(this.transloco.load(lang));
    if (lang !== 'en') await firstValueFrom(this.transloco.load('en'));
    this.transloco.setActiveLang(lang);
  }

  t(key: string, params?: Record<string, unknown>): string {
    return this.transloco.translate(key, params);
  }

  title(title: string): string {
    return translateTitle(this.transloco, title);
  }

  /** An internal link in the current language. */
  path(url: string): string {
    return localizeUrl(url, this.lang());
  }

  /** The current page in the other language. */
  alternate(lang: Lang): { url: string; exact: boolean } {
    return alternateUrl(this.navigation.path() + this.navigation.search(), lang);
  }

  /** The language picked in the switch, if any. */
  stored(): Lang | null {
    try {
      const value = localStorage.getItem(LANG_KEY);
      return value === 'en' || value === 'de' ? value : null;
    } catch {
      return null;
    }
  }

  remember(lang: Lang): void {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Private mode or blocked storage: the choice just isn't remembered.
    }
  }
}

let firstNavigation = true;

/**
 * On every route: loads and activates the language of the target URL before the page renders.
 * On the first page of a visit, a language picked earlier in the switch wins: the visitor goes
 * to that version of the page (when it exists). The browser language never redirects.
 */
export const langGuard: CanActivateFn = async (_route, state) => {
  const i18n = inject(I18n);
  const router = inject(Router);
  if (firstNavigation) {
    firstNavigation = false;
    const stored = i18n.stored();
    if (stored && stored !== langOf(state.url)) {
      const target = alternateUrl(state.url, stored);
      if (target.exact) return router.parseUrl(target.url);
    }
  }
  await i18n.use(langOf(state.url));
  return true;
};

/** `href="{{ '/pricing' | lp }}"`: the link in the current language (/de/pricing in German). */
@Pipe({ name: 'lp', pure: false })
export class LocalizePath implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(url: string): string {
    return this.i18n.path(url);
  }
}
