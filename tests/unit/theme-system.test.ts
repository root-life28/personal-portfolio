import fs from 'node:fs';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ExperienceIcon from '../../src/components/experience/ExperienceIcon.astro';
import Header from '../../src/components/layout/Header.astro';
import ProjectIcon from '../../src/components/projects/ProjectIcon.astro';
import SocialIcon from '../../src/components/ui/SocialIcon.astro';
import ThemeToggle from '../../src/components/ui/ThemeToggle.astro';
import UiIcon from '../../src/components/ui/UiIcon.astro';
import {
  DEFAULT_THEME,
  THEME_CHANGE_EVENT,
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  getNextTheme,
  getThemeToggleLabel,
  normalizeTheme,
} from '../../src/lib/theme.ts';
import type { SocialRecord } from '../../src/types/content.ts';

function relativeLuminance(hex: string): number {
  const parts = hex
    .replace('#', '')
    .match(/../g)!
    .map((pair) => {
      const channel = parseInt(pair, 16) / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * parts[0]! + 0.7152 * parts[1]! + 0.0722 * parts[2]!;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('theme utilities and pre-paint init script', () => {
  it('defaults to dark mode and normalizes persisted values safely', () => {
    expect(DEFAULT_THEME).toBe('dark');
    expect(THEME_STORAGE_KEY).toBe('portfolio-theme');
    expect(THEME_CHANGE_EVENT).toBe('portfolio:theme-change');

    expect(normalizeTheme('light')).toBe('light');
    expect(normalizeTheme('dark')).toBe('dark');
    expect(normalizeTheme(null)).toBe('dark');
    expect(normalizeTheme(undefined)).toBe('dark');
    expect(normalizeTheme('unexpected')).toBe('dark');

    expect(getNextTheme('dark')).toBe('light');
    expect(getNextTheme('light')).toBe('dark');
    expect(getThemeToggleLabel('dark')).toBe('Switch to light mode');
    expect(getThemeToggleLabel('light')).toBe('Switch to dark mode');
  });

  it('guards localStorage access inside THEME_INIT_SCRIPT and sets data-theme + colorScheme', () => {
    expect(THEME_INIT_SCRIPT).toContain('try');
    expect(THEME_INIT_SCRIPT).toContain('catch');
    expect(THEME_INIT_SCRIPT).toContain(THEME_STORAGE_KEY);
    expect(THEME_INIT_SCRIPT).toContain('dataset.theme');
    expect(THEME_INIT_SCRIPT).toContain('colorScheme');
  });
});

describe('light theme WCAG 2.2 AA contrast & zero CSS inversion filters', () => {
  it('meets >= 4.5:1 contrast for all light-theme normal-text semantic pairs', () => {
    const tokensCss = fs.readFileSync(
      path.resolve(process.cwd(), 'src/styles/tokens.css'),
      'utf8',
    );
    const lightBlockStart = tokensCss.indexOf(":root[data-theme='light']");
    expect(lightBlockStart).toBeGreaterThan(0);
    const lightBlock = tokensCss.slice(lightBlockStart);

    const extractHex = (name: string): string => {
      const match = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(
        lightBlock,
      );
      expect(match, `Missing light token ${name}`).not.toBeNull();
      return match![1]!;
    };

    const bgCanvas = extractHex('--color-bg-canvas');
    const bgSurface = extractHex('--color-bg-surface');
    const bgSubtle = extractHex('--color-bg-surface-subtle');
    const accent = extractHex('--color-accent');
    const accentHover = extractHex('--color-accent-hover');
    const accentActive = extractHex('--color-accent-active');
    const accentFg = extractHex('--color-accent-fg');
    const textPrimary = extractHex('--color-text-primary');
    const textBody = extractHex('--color-text-body');
    const textSecondary = extractHex('--color-text-secondary');
    const textMuted = extractHex('--color-text-muted');
    const success = extractHex('--color-status-success');
    const warning = extractHex('--color-status-warning');
    const error = extractHex('--color-status-error');

    const requiredPairs: [string, string, string][] = [
      ['light primary on canvas', textPrimary, bgCanvas],
      ['light primary on surface', textPrimary, bgSurface],
      ['light body on canvas', textBody, bgCanvas],
      ['light body on surface', textBody, bgSurface],
      ['light body on subtle', textBody, bgSubtle],
      ['light secondary on canvas', textSecondary, bgCanvas],
      ['light secondary on surface', textSecondary, bgSurface],
      ['light muted on canvas', textMuted, bgCanvas],
      ['light muted on surface', textMuted, bgSurface],
      ['light accent on canvas', accent, bgCanvas],
      ['light accent on surface', accent, bgSurface],
      ['light fg on accent button', accentFg, accent],
      ['light fg on accent hover', accentFg, accentHover],
      ['light fg on accent active', accentFg, accentActive],
      ['light fg on danger button', accentFg, error],
      ['light success on surface', success, bgSurface],
      ['light warning on surface', warning, bgSurface],
      ['light error on surface', error, bgSurface],
    ];

    for (const [label, fg, bg] of requiredPairs) {
      expect(
        contrastRatio(fg, bg),
        `${label} (${fg} on ${bg}) must meet WCAG AA 4.5:1`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('uses zero CSS color inversion filters across all stylesheets', () => {
    const stylesDir = path.resolve(process.cwd(), 'src/styles');
    for (const file of fs.readdirSync(stylesDir)) {
      if (!file.endsWith('.css')) continue;
      const css = fs.readFileSync(path.join(stylesDir, file), 'utf8');
      expect(css).not.toMatch(/invert\s*\(/i);
    }
  });
});

describe('ThemeToggle, Header placement, and paired dark/light icon components', () => {
  it('renders ThemeToggle with accessible attributes, native sun/moon rasters, and zero SVGs', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ThemeToggle, {
      props: { variant: 'icon' },
    });

    expect(html).toContain('data-theme-toggle');
    expect(html).toContain('aria-label="Switch to light mode"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('theme-only-dark');
    expect(html).toContain('theme-only-light');
    expect(html).not.toContain('<svg');
  });

  it('renders Header with desktop toggle immediately after Google Scholar and a visible mobile toggle outside the drawer', async () => {
    const container = await AstroContainer.create();
    const socialLinks: SocialRecord[] = [
      {
        id: 'social:github',
        slug: 'github',
        platform: 'GitHub',
        label: 'GitHub',
        url: 'https://github.com/root-life28',
        featured: false,
        order: 1,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
      {
        id: 'social:linkedin',
        slug: 'linkedin',
        platform: 'LinkedIn',
        label: 'LinkedIn',
        url: 'https://www.linkedin.com/in/muzahidul28/',
        featured: false,
        order: 2,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
      {
        id: 'social:scholar',
        slug: 'google-scholar',
        platform: 'Google Scholar',
        label: 'Google Scholar',
        url: 'https://scholar.google.com/citations?user=tl-6nl0AAAAJ&hl=en',
        featured: false,
        order: 3,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];

    const html = await container.renderToString(Header, {
      props: {
        ownerName: 'Md Muzahidul Islam',
        currentPath: '/',
        basePath: '/',
        socialLinks,
      },
    });

    expect(html).not.toContain('<svg');
    // Desktop toggle + mobile header toggle + labeled mobile drawer toggle = 3 controls
    const toggleMatches = html.match(/data-theme-toggle/g) ?? [];
    expect(toggleMatches.length).toBe(3);

    // Desktop toggle appears immediately after Google Scholar link
    const scholarPos = html.indexOf('scholar.google.com');
    const firstTogglePos = html.indexOf('data-theme-toggle');
    expect(scholarPos).toBeGreaterThan(-1);
    expect(firstTogglePos).toBeGreaterThan(scholarPos);

    // Mobile toggle appears BEFORE the <details class="mobile-nav-details"> menu (visible without opening menu)
    const detailsPos = html.indexOf('mobile-nav-details');
    const secondTogglePos = html.indexOf(
      'data-theme-toggle',
      firstTogglePos + 1,
    );
    expect(secondTogglePos).toBeGreaterThan(firstTogglePos);
    expect(secondTogglePos).toBeLessThan(detailsPos);
  });

  it('renders native dark & light image pairs in SocialIcon, UiIcon, ProjectIcon, and ExperienceIcon with zero SVGs', async () => {
    const container = await AstroContainer.create();

    const socialHtml = await container.renderToString(SocialIcon, {
      props: { kind: 'github', size: 20 },
    });
    const uiHtml = await container.renderToString(UiIcon, {
      props: { kind: 'external-link', size: 14 },
    });
    const projectHtml = await container.renderToString(ProjectIcon, {
      props: { name: 'cloud', size: 'sm' },
    });
    const expHtml = await container.renderToString(ExperienceIcon, {
      props: { name: 'organization', size: 'sm' },
    });

    for (const html of [socialHtml, uiHtml, projectHtml, expHtml]) {
      expect(html).toContain('theme-only-dark');
      expect(html).toContain('theme-only-light');
      expect(html).not.toContain('<svg');
    }
  });
});
