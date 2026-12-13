/**
 * Single authoritative theme configuration shared by no-flash head boot scripts,
 * client toggle controls, and unit/E2E verification.
 */

export type ThemeMode = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'portfolio-theme';
export const DEFAULT_THEME: ThemeMode = 'dark';
export const THEME_CHANGE_EVENT = 'portfolio:theme-change';

export function normalizeTheme(value: unknown): ThemeMode {
  return value === 'light' ? 'light' : 'dark';
}

export function getNextTheme(current: ThemeMode): ThemeMode {
  return current === 'light' ? 'dark' : 'light';
}

export function getThemeToggleLabel(current: ThemeMode): string {
  return current === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
}

/**
 * Compact synchronous head script executed before first paint to restore any
 * persisted user theme preference without flashing. Falls back gracefully to
 * dark mode when localStorage is unavailable or throws.
 */
export const THEME_INIT_SCRIPT = `(function(){var t='dark';try{var s=window.localStorage.getItem('${THEME_STORAGE_KEY}');if(s==='light'||s==='dark'){t=s;}}catch(e){}var r=document.documentElement;r.dataset.theme=t;r.style.colorScheme=t;})();`;
