import { CHECK_HREF, SIGNUP_HREF } from '../../core/menu-config';

/**
 * Single source of truth for the /pricing page: plans, prices, comparison rows and FAQ.
 * Prices are plain numbers in euros; formatEuro() renders them in German format (9,99 €).
 */
export type Billing = 'monthly' | 'yearly';
export type PlanId = 'free' | 'pro' | 'lifetime';

export type PlanPrice =
  | { kind: 'free' }
  | { kind: 'subscription'; monthly: number; yearlyPerMonth: number; yearlyTotal: number }
  | { kind: 'once'; amount: number };

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  price: PlanPrice;
  features: readonly string[];
  /** Shown as a badge and visually highlights the card. */
  highlight?: string;
  cta: { label: string; href: string; style: 'primary' | 'secondary' };
}

/** The Free plan opens the CV Checker; guests sign up first (PricingCard gates the link). */
const FREE_HREF = CHECK_HREF;
/**
 * Paid plans lead to sign-up for now; nothing is charged yet.
 * TODO(stripe): send Pro and Lifetime to Stripe Checkout (after sign-up) and set profiles.plan
 * from the Stripe webhook on the backend.
 */
const PAID_HREF = SIGNUP_HREF;

/** Texts are translation keys (pricing.plans.<id>.* in src/assets/i18n). */
export const PLANS: readonly Plan[] = [
  {
    id: 'free',
    name: 'pricing.plans.free.name',
    tagline: 'pricing.plans.free.tagline',
    price: { kind: 'free' },
    features: ['pricing.plans.free.features.0', 'pricing.plans.free.features.1', 'pricing.plans.free.features.2', 'pricing.plans.free.features.3', 'pricing.plans.free.features.4'],
    cta: { label: 'pricing.plans.free.cta', href: FREE_HREF, style: 'secondary' },
  },
  {
    id: 'pro',
    name: 'pricing.plans.pro.name',
    tagline: 'pricing.plans.pro.tagline',
    price: { kind: 'subscription', monthly: 9.99, yearlyPerMonth: 6.99, yearlyTotal: 83.88 },
    features: ['pricing.plans.pro.features.0', 'pricing.plans.pro.features.1', 'pricing.plans.pro.features.2', 'pricing.plans.pro.features.3', 'pricing.plans.pro.features.4', 'pricing.plans.pro.features.5', 'pricing.plans.pro.features.6'],
    highlight: 'pricing.plans.pro.highlight',
    cta: { label: 'pricing.plans.pro.cta', href: PAID_HREF, style: 'primary' },
  },
  {
    id: 'lifetime',
    name: 'pricing.plans.lifetime.name',
    tagline: 'pricing.plans.lifetime.tagline',
    price: { kind: 'once', amount: 49 },
    features: ['pricing.plans.lifetime.features.0', 'pricing.plans.lifetime.features.1', 'pricing.plans.lifetime.features.2'],
    cta: { label: 'pricing.plans.lifetime.cta', href: PAID_HREF, style: 'secondary' },
  },
];

/** A cell is included (true), not included (false), or a short limit such as "3". */
export type ComparisonValue = boolean | string;

export interface ComparisonRow {
  feature: string;
  values: Record<PlanId, ComparisonValue>;
}

/** Features and text values are translation keys. */
export const COMPARISON: readonly ComparisonRow[] = [
  { feature: 'pricing.rows.cvs', values: { free: '1', pro: 'pricing.values.unlimited', lifetime: 'pricing.values.unlimited' } },
  { feature: 'pricing.rows.score', values: { free: true, pro: true, lifetime: true } },
  { feature: 'pricing.rows.rewrites', values: { free: '3', pro: 'pricing.values.unlimited', lifetime: 'pricing.values.unlimited' } },
  { feature: 'pricing.rows.summaries', values: { free: false, pro: 'pricing.values.unlimited', lifetime: 'pricing.values.unlimited' } },
  { feature: 'pricing.rows.scanner', values: { free: false, pro: true, lifetime: true } },
  { feature: 'pricing.rows.tailor', values: { free: false, pro: true, lifetime: true } },
  { feature: 'pricing.rows.coverLetter', values: { free: false, pro: true, lifetime: true } },
  { feature: 'pricing.rows.templates', values: { free: 'pricing.values.basic', pro: 'pricing.values.allPremium', lifetime: 'pricing.values.allPremium' } },
  { feature: 'pricing.rows.pdf', values: { free: true, pro: true, lifetime: true } },
  { feature: 'pricing.rows.docx', values: { free: false, pro: true, lifetime: true } },
  { feature: 'pricing.rows.support', values: { free: false, pro: false, lifetime: true } },
  {
    feature: 'pricing.rows.billing',
    values: { free: 'pricing.values.free', pro: 'pricing.values.monthlyOrYearly', lifetime: 'pricing.values.oneTime' },
  },
];

export interface FaqItem {
  question: string;
  answer: string;
  link?: { label: string; href: string };
}

// TODO (GDPR/DSGVO): check the "Is my data safe?" answer (pricing.faq.2) against the privacy policy
// before launch, including how long Anthropic retains API inputs and the region of the Supabase project.
// TODO: add a "Contact us" link to the student discount answer (pricing.faq.5) once there is a real support address.
/** Translation keys: pricing.faq.<n>.question / .answer. */
export const FAQ: readonly FaqItem[] = Array.from({ length: 6 }, (_, i) => ({
  question: `pricing.faq.${i}.question`,
  answer: `pricing.faq.${i}.answer`,
}));

const euro = (fractionDigits: number) =>
  new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });

/** German euro format: 9,99 € and 49 € (whole amounts drop the cents). */
export const formatEuro = (amount: number): string =>
  euro(Number.isInteger(amount) ? 0 : 2).format(amount);

/** Percentage saved by paying yearly, derived from the first subscription plan. */
export const yearlySaving = (): number => {
  for (const plan of PLANS) {
    if (plan.price.kind === 'subscription') {
      return Math.round((1 - plan.price.yearlyPerMonth / plan.price.monthly) * 100);
    }
  }
  return 0;
};
