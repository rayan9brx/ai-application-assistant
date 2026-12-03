import { TranslocoTestingModule } from '@jsverse/transloco';
import de from '../../assets/i18n/de.json';
import en from '../../assets/i18n/en.json';

/** Real translations for specs, loaded synchronously (English active). */
export function translocoTesting() {
  return TranslocoTestingModule.forRoot({
    langs: { en, de },
    translocoConfig: { availableLangs: ['en', 'de'], defaultLang: 'en', fallbackLang: 'en' },
    preloadLangs: true,
  });
}
