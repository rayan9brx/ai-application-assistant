import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';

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
  private readonly osDark = signal(matchMedia(DARK_QUERY).matches);

  constructor() {
    const query = matchMedia(DARK_QUERY);
    const change = (event: MediaQueryListEvent) => this.osDark.set(event.matches);
    query.addEventListener('change', change);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', change));

    effect(() => {
      const choice = this.choice();
      const dark = choice === 'dark' || (choice === 'system' && this.osDark());
      document.documentElement.classList.toggle('theme-dark', dark);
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
