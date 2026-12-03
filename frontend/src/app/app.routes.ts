import { inject } from '@angular/core';
import { ResolveFn, Router, Routes } from '@angular/router';
import { adminGuard } from './core/admin-role';
import { authGuard, guestGuard } from './core/auth.guard';
import { TEMPLATES_HREF, templateById } from './core/cv-templates';
import { Lang, langGuard } from './core/i18n';
import { localizeUrl } from './core/i18n-paths';
import { itemBySlug } from './core/menu-config';
import { TranslocoService } from '@jsverse/transloco';

/** Route titles are keys in src/assets/i18n/<lang>.json (translated by the title strategy in core/i18n.ts). */
export const SITE_TITLE = 'title.home';

/** The public guide pages (features/content); prerendered like the other public pages. */
const contentPage = () => import('./features/content/content-page').then((m) => m.ContentPage);

const comingSoonTitle: ResolveFn<string> = (route) => {
  const t = inject(TranslocoService);
  const item = itemBySlug(route.paramMap.get('slug') ?? '');
  return t.translate('title.tool', { name: t.translate(item?.title ?? 'comingSoon.title') });
};

/** The pages both languages have; German ones under /de. */
const pageRoutes = (lang: Lang): Routes => [
  { path: '', title: SITE_TITLE, loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage) },
  {
    path: 'check',
    title: 'title.check',
    canActivate: [authGuard],
    loadComponent: () => import('./features/check/cv-check-page').then((m) => m.CvCheckPage),
  },
  {
    path: 'tailor',
    title: 'title.tailor',
    canActivate: [authGuard],
    loadComponent: () => import('./features/tailor/tailor-page').then((m) => m.TailorPage),
  },
  {
    path: 'pricing',
    title: 'title.pricing',
    loadComponent: () => import('./features/pricing/pricing-page').then((m) => m.PricingPage),
  },
  {
    path: 'templates',
    title: 'title.templates',
    loadComponent: () => import('./features/templates/templates-page').then((m) => m.TemplatesPage),
  },
  // The old detail pages: /templates/modern → /templates#modern (unknown names → /templates).
  {
    path: 'templates/:name',
    redirectTo: ({ params }) =>
      inject(Router).createUrlTree([localizeUrl(TEMPLATES_HREF, lang)], {
        fragment: templateById(params['name'])?.id,
      }),
  },
  {
    path: 'examples',
    title: 'title.examples',
    loadComponent: () => import('./features/examples/examples-page').then((m) => m.ExamplesPage),
  },
  {
    path: 'examples/cover-letters',
    title: 'title.coverLetterExamples',
    data: { soonTitle: 'comingSoon.coverLetterExamples.title', soonDescription: 'comingSoon.coverLetterExamples.description' },
    loadComponent: () => import('./shared/coming-soon').then((m) => m.ComingSoon),
  },
  {
    path: 'tools',
    title: 'title.tools',
    loadComponent: () => import('./features/tools/tools-page').then((m) => m.ToolsPage),
  },
  {
    path: 'tools/:slug',
    title: comingSoonTitle,
    loadComponent: () => import('./shared/coming-soon').then((m) => m.ComingSoon),
  },
  {
    path: 'login',
    title: 'title.login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'signup',
    title: 'title.signup',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/signup-page').then((m) => m.SignupPage),
  },
  {
    path: 'reset-password',
    title: 'title.resetPassword',
    loadComponent: () => import('./features/auth/reset-password-page').then((m) => m.ResetPasswordPage),
  },
  {
    path: 'dashboard',
    title: 'title.dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'documents',
    title: 'title.documents',
    canActivate: [authGuard],
    loadComponent: () => import('./features/documents/documents-page').then((m) => m.DocumentsPage),
  },
  {
    path: 'builder/:cvId',
    title: 'title.builder',
    canActivate: [authGuard],
    loadComponent: () => import('./features/builder/builder-page').then((m) => m.BuilderPage),
  },
  {
    // The top bar's "Cover letters" tab; the tool isn't built yet.
    path: 'cover-letters',
    title: 'title.coverLetters',
    canActivate: [authGuard],
    data: { slug: 'cover-letter-generator' },
    loadComponent: () => import('./shared/coming-soon').then((m) => m.ComingSoon),
  },
  {
    path: 'settings',
    title: 'title.settings',
    canActivate: [authGuard],
    loadComponent: () => import('./features/settings/settings-page').then((m) => m.SettingsPage),
  },
  {
    path: 'admin',
    title: 'title.admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/admin-page').then((m) => m.AdminPage),
  },
];

/** English-only pages: the English guides and the legal pages (whose German text is ?lang=de). */
const englishRoutes: Routes = [
  {
    path: 'tailor-cv-to-job-description',
    title: 'title.tailorGuide',
    data: { contentPage: 'tailor-en' },
    loadComponent: contentPage,
  },
  {
    path: 'ats-cv-checker',
    title: 'title.atsGuide',
    data: { contentPage: 'ats-en' },
    loadComponent: contentPage,
  },
  {
    path: 'compare/rezumo-vs-chatgpt',
    title: 'title.vsChatgpt',
    data: { contentPage: 'vs-chatgpt' },
    loadComponent: contentPage,
  },
  // Legal pages, in English and German (?lang=de); the texts live in public/legal/*.{en,de}.md.
  {
    path: 'imprint',
    title: 'title.imprint',
    data: { legalDoc: 'imprint', title: 'legal.imprint' },
    loadComponent: () => import('./features/legal/legal-page').then((m) => m.LegalPage),
  },
  /*
   * TODO(privacy): the privacy policy (public/legal/privacy.{en,de}.md) must cover at least:
   * - Cookieless analytics: on each page view the backend stores the path, the referring
   *   website, mobile/desktop, and country and city looked up offline from the IP address
   *   (DB-IP Lite / GeoLite2, with the attribution its licence requires). The IP address
   *   itself is never stored; a visitor hash of IP + user agent + a random salt that is
   *   deleted daily only counts unique visitors per day. No cookies, no third-party scripts.
   *   Legal basis: legitimate interest (Art. 6(1)(f) GDPR). The user's latest country is
   *   also kept on their profile.
   * - AI usage: token counts per AI request (score, fix, tailor), linked to the account, to
   *   monitor costs. No AI prompts or answers are stored.
   * - Smart prompt box: what people type there (cut to 300 characters), the feature it was
   *   routed to, the user id when signed in, and the time; shown to admins without user
   *   details and deleted after 90 days (app.prompts.retention-days=90).
   * - Admin access: admins can see account metadata (email, sign-up and last login, country,
   *   number of CVs, plan) and open a CV's content only for support or abuse handling; every
   *   view is logged with the admin, CV, reason and time. No bulk export of CVs.
   * - Retention: page views are deleted after 12 months (app.analytics.retention-days=365),
   *   visitor salts after one day. CVs and scores are deleted with the account (or CV); AI
   *   usage rows lose their user id when the account is deleted. Decide and state how long the
   *   admin audit log is kept.
   */
  {
    path: 'privacy',
    title: 'title.privacy',
    data: { legalDoc: 'privacy', title: 'legal.privacy' },
    loadComponent: () => import('./features/legal/legal-page').then((m) => m.LegalPage),
  },
  {
    path: 'terms',
    title: 'title.terms',
    data: { legalDoc: 'terms', title: 'legal.terms' },
    loadComponent: () => import('./features/legal/legal-page').then((m) => m.LegalPage),
  },
  // German paths people may type or link to; they open the German version.
  { path: 'impressum', redirectTo: '/imprint?lang=de' },
  { path: 'datenschutz', redirectTo: '/privacy?lang=de' },
  { path: 'agb', redirectTo: '/terms?lang=de' },
];

/** German-only pages: the German guides; the legal pages open in German. */
const germanRoutes: Routes = [
  {
    path: 'lebenslauf-an-stellenanzeige-anpassen',
    title: 'Lebenslauf an Stellenanzeige anpassen · Rezumo',
    data: { contentPage: 'tailor-de' },
    loadComponent: contentPage,
  },
  {
    path: 'lebenslauf-ats-check',
    title: 'Lebenslauf ATS-Check kostenlos · Rezumo',
    data: { contentPage: 'ats-de' },
    loadComponent: contentPage,
  },
  {
    path: 'lebenslauf-werkstudent',
    title: 'Lebenslauf für Werkstudenten · Rezumo',
    data: { contentPage: 'werkstudent-de' },
    loadComponent: contentPage,
  },
  { path: 'imprint', redirectTo: '/imprint?lang=de' },
  { path: 'privacy', redirectTo: '/privacy?lang=de' },
  { path: 'terms', redirectTo: '/terms?lang=de' },
  { path: 'impressum', redirectTo: '/imprint?lang=de' },
  { path: 'datenschutz', redirectTo: '/privacy?lang=de' },
  { path: 'agb', redirectTo: '/terms?lang=de' },
];

export const routes: Routes = [
  {
    path: 'de',
    canActivate: [langGuard],
    runGuardsAndResolvers: 'always',
    // Unknown paths showed the landing page before the router; keep that.
    children: [...pageRoutes('de'), ...germanRoutes, { path: '**', redirectTo: '' }],
  },
  {
    path: '',
    canActivate: [langGuard],
    runGuardsAndResolvers: 'always',
    children: [...pageRoutes('en'), ...englishRoutes, { path: '**', redirectTo: '' }],
  },
];
