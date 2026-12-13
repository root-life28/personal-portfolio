import {
  getNextTheme,
  getThemeToggleLabel,
  normalizeTheme,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  type ThemeMode,
} from '../lib/theme.ts';

function readActiveTheme(): ThemeMode {
  return normalizeTheme(document.documentElement.dataset.theme);
}

function persistTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Gracefully ignore unavailable/restricted localStorage (private mode, sandboxed frames).
  }
}

function syncToggleButtons(theme: ThemeMode): void {
  const label = getThemeToggleLabel(theme);
  const isLight = theme === 'light';
  const buttons = document.querySelectorAll<HTMLButtonElement>(
    '[data-theme-toggle]',
  );
  for (const button of buttons) {
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.setAttribute('aria-pressed', String(isLight));
    button.dataset.activeTheme = theme;
  }
}

function applyTheme(theme: ThemeMode, persist = true): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  if (persist) {
    persistTheme(theme);
  }
  syncToggleButtons(theme);
  window.dispatchEvent(
    new CustomEvent<{ theme: ThemeMode }>(THEME_CHANGE_EVENT, {
      detail: { theme },
    }),
  );
}

function initThemeToggles(): void {
  const root = document.documentElement;
  if (root.dataset.themeToggleReady === 'true') {
    syncToggleButtons(readActiveTheme());
    return;
  }
  root.dataset.themeToggleReady = 'true';

  syncToggleButtons(readActiveTheme());

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('[data-theme-toggle]');
    if (!button) return;
    const next = getNextTheme(readActiveTheme());
    applyTheme(next, true);
  });

  // Keep tabs synchronized when user switches theme in another tab
  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    applyTheme(normalizeTheme(event.newValue), false);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initThemeToggles, {
    once: true,
  });
} else {
  initThemeToggles();
}
