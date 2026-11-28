/**
 * Build-time prerendering runs in Node, where browser globals don't exist. Some components
 * use them for animations, scroll spying and media queries; these no-ops let those pages render
 * their HTML. Imported only by main.server.ts, never shipped to the browser.
 */
const g = globalThis as Record<string, unknown>;
const noop = () => undefined;

class NoopObserver {
  observe = noop;
  unobserve = noop;
  disconnect = noop;
  takeRecords = () => [];
}

const defaults: Record<string, unknown> = {
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: noop,
  addEventListener: noop,
  removeEventListener: noop,
  scrollTo: noop,
  scrollX: 0,
  scrollY: 0,
  innerWidth: 1280,
  innerHeight: 800,
  matchMedia: (media: string) => ({
    matches: false,
    media,
    onchange: null,
    addEventListener: noop,
    removeEventListener: noop,
    addListener: noop,
    removeListener: noop,
    dispatchEvent: () => false,
  }),
  getComputedStyle: () => ({ getPropertyValue: () => '' }),
  IntersectionObserver: NoopObserver,
  ResizeObserver: NoopObserver,
  MutationObserver: NoopObserver,
};

for (const [name, value] of Object.entries(defaults)) {
  if (!(name in g)) g[name] = value;
}
