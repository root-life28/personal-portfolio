# Theme Management Guide

Status: Implemented in Phase 5T (2026-12-13).

This document explains how the global Dark/Light theme system works, how future pages (such as Credentials and Contact) inherit it automatically, and how to extend semantic tokens or paired raster assets without violating accessibility or `SEC-001` constraints.

---

## 1. Architecture Overview

The portfolio uses a single, centralized theme architecture across every route (`PortfolioLayout.astro` and `BaseLayout.astro`):

1. **Root attribute & CSS color-scheme:**
   - `<html lang="en" data-theme="dark">` sets **Dark mode** as the static HTML default (works with JavaScript disabled).
   - Switching to Light mode sets `document.documentElement.dataset.theme = 'light'` and `document.documentElement.style.colorScheme = 'light'`.
   - Native browser controls (scrollbars, `<select>` popups, form accents) follow `color-scheme: dark | light`.
2. **Pre-paint initialization (`src/lib/theme.ts`):**
   - `THEME_INIT_SCRIPT` is inlined once in `<head>` of `PortfolioLayout.astro` and `BaseLayout.astro` before body paint.
   - Reads `window.localStorage.getItem('portfolio-theme')` inside a `try / catch` block (gracefully falls back to `'dark'` when storage is blocked or unavailable).
   - Prevents flash of incorrect theme (FOIT) on initial load, page navigation, and full reload.
3. **Interactive toggle controller (`src/scripts/theme-toggle.ts`):**
   - Idempotently binds all `[data-theme-toggle]` buttons (desktop header, mobile header, mobile navigation drawer).
   - Updates `data-theme`, `colorScheme`, `aria-pressed`, `aria-label`, `title`, safe `localStorage.setItem`, and dispatches the custom `portfolio:theme-change` event on `window`.
   - Listens to cross-tab `storage` events so multiple open tabs stay synchronized.
4. **Header placement (`src/components/layout/Header.astro` & `src/components/ui/ThemeToggle.astro`):**
   - **Desktop (`lg+`):** Compact `40×40px` icon button rendered immediately after the Google Scholar icon behind a subtle vertical separator.
   - **Mobile & tablet (`< lg`):** Dedicated `44×44px` icon button rendered directly beside the menu trigger so users can switch themes without opening the mobile drawer, plus a labeled toggle inside the drawer.
   - **Icons:** Displays a `20px` Sun raster icon in Dark mode (action: switch to Light mode) and a `20px` Moon raster icon in Light mode (action: switch to Dark mode).

---

## 2. Semantic CSS Custom Properties (`src/styles/tokens.css`)

All theme-sensitive colors are declared in `:root, :root[data-theme='dark']` and overridden in `:root[data-theme='light']`. Because Tailwind CSS v4 `@theme` utilities resolve to `var(--color-*)`, standard utility classes automatically adapt:

| Category             | Semantic Classes / Custom Properties                                                                                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backgrounds          | `bg-bg-canvas`, `bg-bg-surface`, `bg-bg-surface-subtle`, `bg-bg-surface-elevated`, `bg-[var(--color-panel-bg)]`, `bg-[var(--color-panel-inset-bg)]`, `bg-[var(--color-strip-bg)]`                                               |
| Text                 | `text-text-primary`, `text-[var(--color-text-strong)]`, `text-text-body`, `text-text-secondary`, `text-text-muted`, `text-accent`, `text-accent-soft`, `text-accent-fg`                                                         |
| Borders & Dividers   | `border-[var(--color-border-subtle)]`, `border-[var(--color-border-default)]`, `border-[var(--color-divider)]`, `border-[var(--color-accent-border)]`                                                                           |
| Controls & Chips     | `bg-[var(--color-chip-bg)]`, `border-[var(--color-chip-border)]`, `text-[var(--color-chip-text)]`, `bg-[var(--color-btn-secondary-bg)]`, `border-[var(--color-btn-secondary-border)]`, `text-[var(--color-btn-secondary-text)]` |
| Diagrams & Timelines | `--color-arch-node-bg`, `--color-arch-node-border`, `--color-arch-support-bg`, `--color-arch-connector`, `--color-chart-grid`, `--color-chart-highlight`, `--color-timeline-node-bg`, `--color-timeline-pill-bg`                |

**Prohibited patterns:**

- Do **not** use CSS color inversion filters (`filter: invert(...)` or `hue-rotate(...)`).
- Do **not** hardcode hex values (`#0B0F17`, `#F1F5F9`, `#CBD5E1`, `#38BDF8`, etc.) or raw Tailwind colors (`text-white`, `bg-slate-900`) in UI components or pages.
- Do **not** introduce `.svg` assets or SVGO processing while `SEC-001` remains active.

---

## 3. Native Dark & Light Raster Assets

Every technical icon, social icon, and dotted-wave hero fallback ships native dark-mode and light-mode PNG/WebP pairs swapped via CSS `.theme-only-dark` / `.theme-only-light` classes (in `src/styles/effects.css`):

| Component              | Script                                 | Assets                                                                         |
| ---------------------- | -------------------------------------- | ------------------------------------------------------------------------------ |
| `ThemeToggle.astro`    | `scripts/generate-theme-icons.ts`      | `src/assets/icons/theme/{sun,moon}.png`                                        |
| `SocialIcon.astro`     | `scripts/generate-social-icons.ts`     | `src/assets/icons/{github,linkedin,google-scholar,email,contact}{,-light}.png` |
| `UiIcon.astro`         | `scripts/generate-ui-icons.ts`         | `src/assets/icons/ui/{citation,document,external-link,copy}{,-light}.png`      |
| `ProjectIcon.astro`    | `scripts/generate-project-icons.ts`    | `src/assets/icons/projects/*{,-light}.png`                                     |
| `ExperienceIcon.astro` | `scripts/generate-experience-icons.ts` | `src/assets/icons/experience/*{,-light}.png`                                   |
| Hero Wave Fallbacks    | `scripts/generate-hero-wave.ts`        | `src/assets/images/hero-wave-fallback{,-light}.png`                            |

---

## 4. Animated Hero Wave Synchronization (`src/scripts/hero-wave.ts`)

- Reads the active theme from `document.documentElement.dataset.theme` on boot and listens for `portfolio:theme-change` events.
- Switches between dark electric-cyan and light ocean-blue (`#0369A1` / `#0284C7`) Canvas dot, grid, and rim-glow palettes immediately on toggle without spawning duplicate `requestAnimationFrame` loops.
- When `prefers-reduced-motion: reduce` is active or the user clicks **Pause**, the animated canvas pauses and the matching dark or light static raster fallback remains visible.

---

## 5. Adding Future Pages (Credentials, Contact, etc.)

Any new page wrapped in `PortfolioLayout.astro` automatically receives:

- Pre-paint theme restoration with zero flash.
- Synchronized desktop and mobile header `ThemeToggle` controls.
- Theme-aware Header, Footer, Hero scrims, Cards, Buttons, Badges, Tags, Inputs, Textareas, Selects, and Empty States.

Use semantic tokens exclusively and test every new route in both `data-theme="dark"` and `data-theme="light"` via Playwright before release.
