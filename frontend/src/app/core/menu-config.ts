/**
 * Single source of truth for the "Services" menu, the mobile accordion and the /tools page.
 * Add, edit or remove items here. Tools that aren't built yet use soon(): they link to
 * /tools/<slug>, which shows a "Coming soon" page, and get a "Soon" badge. Switch an item to
 * live() with its real route once it works.
 */
export type MenuColumnId = 'cv' | 'additional';

export interface MenuColumn {
  id: MenuColumnId;
  label: string;
}

export interface MenuItemConfig {
  /** Used for the placeholder route /tools/<slug> and as a stable id. */
  slug: string;
  title: string;
  description: string;
  href: string;
  badge?: string;
  /** The Services menu column; other menus (Templates) list their items themselves. */
  column?: MenuColumnId;
  /** Not built yet: shown with a "Soon" badge instead of `badge`. */
  soon?: boolean;
  /** A public page (like /examples): linked directly instead of behind sign-up. */
  public?: boolean;
}

export const MENU_COLUMNS: readonly MenuColumn[] = [
  { id: 'cv', label: 'menu.columns.cv' },
  { id: 'additional', label: 'menu.columns.additional' },
];

/** The CV checker page: upload, score, fix with AI and download. */
export const CHECK_HREF = '/check';

/** Plain sign-up (paid plans for now). App links use AuthService.gate() instead. */
export const SIGNUP_HREF = '/signup';

/** Title and description are translation keys: menu.items.<slug>.title / .description. */
const texts = (slug: string) => ({ title: `menu.items.${slug}.title`, description: `menu.items.${slug}.description` });

const live = (slug: string, column: MenuColumnId, href: string): MenuItemConfig => ({
  slug,
  ...texts(slug),
  href,
  column,
});

const soon = (slug: string, column: MenuColumnId, badge?: string): MenuItemConfig => ({
  slug,
  ...texts(slug),
  href: `/tools/${slug}`,
  column,
  badge,
  soon: true,
});

export const MENU_ITEMS: readonly MenuItemConfig[] = [
  soon('ai-cv-builder', 'cv'),
  soon('ai-cv-agent', 'cv'),
  live('cv-checker', 'cv', CHECK_HREF),
  live('cv-keyword-scanner', 'cv', CHECK_HREF),
  soon('cv-bullet-point-writer', 'cv'),
  soon('cv-summary-generator', 'cv'),
  soon('cover-letter-generator', 'additional'),
  soon('resignation-letter-generator', 'additional'),
  soon('job-search', 'additional', 'common.new'),
  soon('ai-interview', 'additional'),
];

export const TOOLS_HREF = '/tools';

export const itemsIn = (column: MenuColumnId): MenuItemConfig[] =>
  MENU_ITEMS.filter((item) => item.column === column);

export const itemBySlug = (slug: string): MenuItemConfig | undefined =>
  MENU_ITEMS.find((item) => item.slug === slug);
