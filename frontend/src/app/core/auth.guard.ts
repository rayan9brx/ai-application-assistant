import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, signupUrl } from './auth.service';
import { langOf, localizeUrl } from './i18n-paths';

/** The app's pages (checker, dashboard, settings): guests go to /signup and come back afterwards. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  return auth.signedIn() ? true : router.parseUrl(localizeUrl(signupUrl(state.url), langOf(state.url)));
};

/** Log-in and sign-up pages: someone already signed in goes straight on. */
export const guestGuard: CanActivateFn = async (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  const next = localizeUrl(safeNext(route.queryParamMap.get('returnUrl')), langOf(state.url));
  return auth.signedIn() ? router.parseUrl(next) : true;
};

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(next: string | null | undefined, fallback = '/dashboard'): string {
  // "//host" and "/\host" would leave the site.
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
    ? next
    : fallback;
}
