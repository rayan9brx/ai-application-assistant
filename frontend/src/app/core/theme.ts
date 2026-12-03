import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeChoice = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'rezumo.theme.v1';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * The colour theme: Light (default), Dark, or System (follows the OS). The choice is saved in
 * localStorage; the resolved theme puts .theme-dark on <html>, so every token switches at once.
 * CV pages keep .theme-light and stay white paper.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly choice = signal<ThemeChoice>(readChoice());
  private readonly osDark = signal(false);
  /** Whether the dark theme is showing (the choice, or the OS for System). */
  readonly dark = computed(() => this.choice() === 'dark' || (this.choice() === 'system' && this.osDark()));

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    // Prerendering has no matchMedia: the page is rendered light, the browser then applies the choice.
    if (typeof matchMedia === 'function') {
      const query = matchMedia(DARK_QUERY);
      this.osDark.set(query.matches);
      const change = (event: MediaQueryListEvent) => this.osDark.set(event.matches);
      query.addEventListener('change', change);
      inject(DestroyRef).onDestroy(() => query.removeEventListener('change', change));
    }

    effect(() => {
      root.classList.toggle('theme-dark', this.dark());
    });
  }

  set(choice: ThemeChoice): void {
    this.choice.set(choice);
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Storage blocked: the choice still applies for this visit.
    }
  }
}

function readChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'system') return stored;
  } catch {
    // Storage blocked: fall back to the default.
  }
  return 'light';
}
