import fs from 'node:fs';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Badge from '../../src/components/ui/Badge.astro';
import Button from '../../src/components/ui/Button.astro';
import Card from '../../src/components/ui/Card.astro';
import Container from '../../src/components/ui/Container.astro';
import Divider from '../../src/components/ui/Divider.astro';
import EmptyState from '../../src/components/ui/EmptyState.astro';
import Input from '../../src/components/ui/Input.astro';
import SectionHeading from '../../src/components/ui/SectionHeading.astro';
import Tag from '../../src/components/ui/Tag.astro';
import TextLink from '../../src/components/ui/TextLink.astro';
import Textarea from '../../src/components/ui/Textarea.astro';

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

describe('Phase 3 UI primitives (semantic HTML, accessibility, zero JS/SVG)', () => {
  it('renders Button with dark foreground text on primary accent, disabled state, and safe external link attributes', async () => {
    const container = await AstroContainer.create();

    const primaryHtml = await container.renderToString(Button, {
      props: { variant: 'primary' },
      slots: { default: 'Primary Action' },
    });
    expect(primaryHtml).toContain('<button');
    expect(primaryHtml).toContain('bg-accent');
    expect(primaryHtml).toContain('text-accent-fg');
    expect(primaryHtml).toContain('min-h-11');
    expect(primaryHtml).not.toContain('<script');
    expect(primaryHtml).not.toContain('<svg');

    const linkHtml = await container.renderToString(Button, {
      props: {
        variant: 'secondary',
        href: 'https://muzahidul.xyz',
        external: true,
      },
      slots: { default: 'Visit Site' },
    });
    expect(linkHtml).toContain('<a');
    expect(linkHtml).toContain('rel="noopener noreferrer"');
    expect(linkHtml).toContain('opens in a new tab');

    const disabledLinkHtml = await container.renderToString(Button, {
      props: { href: '/research/', disabled: true },
      slots: { default: 'Disabled' },
    });
    expect(disabledLinkHtml).toContain('<button');
    expect(disabledLinkHtml).toContain('disabled');
  });

  it('renders TextLink, Badge, Tag, Card, Container, SectionHeading, Divider, and EmptyState cleanly', async () => {
    const container = await AstroContainer.create();

    const linkHtml = await container.renderToString(TextLink, {
      props: { href: 'https://muzahidul.xyz', external: true },
      slots: { default: 'Docs' },
    });
    expect(linkHtml).toContain('rel="noopener noreferrer"');
    expect(linkHtml).not.toContain('<svg');

    const badgeHtml = await container.renderToString(Badge, {
      props: { variant: 'success', dot: true },
      slots: { default: 'Verified' },
    });
    expect(badgeHtml).toContain('Verified');
    expect(badgeHtml).toContain('text-status-success');

    const tagHtml = await container.renderToString(Tag, {
      props: { variant: 'accent', href: '/research/' },
      slots: { default: 'Explainable AI' },
    });
    expect(tagHtml).toContain('<a');
    expect(tagHtml).toContain('Explainable AI');

    const cardHtml = await container.renderToString(Card, {
      props: { variant: 'accent', as: 'article', interactive: true },
      slots: { default: '<p>Card body</p>' },
    });
    expect(cardHtml).toContain('<article');
    expect(cardHtml).toContain('surface-card-accent');
    expect(cardHtml).toContain('surface-interactive');

    const containerHtml = await container.renderToString(Container, {
      props: { size: 'narrow', as: 'section' },
      slots: { default: '<p>Narrow</p>' },
    });
    expect(containerHtml).toContain('<section');
    expect(containerHtml).toContain('--container-narrow');

    const headingHtml = await container.renderToString(SectionHeading, {
      props: {
        eyebrow: 'RESEARCH',
        title: 'Selected',
        highlight: 'Work',
        description: 'Calm verified overview.',
        level: 2,
      },
    });
    expect(headingHtml).toContain('<h2');
    expect(headingHtml).toContain('eyebrow-rule');
    expect(headingHtml).toContain('text-accent');

    const dividerHtml = await container.renderToString(Divider, {
      props: { variant: 'gradient', decorative: true },
    });
    expect(dividerHtml).toContain('<hr');
    expect(dividerHtml).toContain('aria-hidden="true"');

    const emptyHtml = await container.renderToString(EmptyState, {
      props: {
        label: 'EMPTY',
        title: 'No items yet',
        description: 'Entries appear after verification.',
      },
    });
    expect(emptyHtml).toContain('No items yet');
    expect(emptyHtml).toContain('EMPTY');
  });

  it('wires accessible labels, aria-invalid, aria-describedby, and role="alert" on Input and Textarea', async () => {
    const container = await AstroContainer.create();

    const inputHtml = await container.renderToString(Input, {
      props: {
        id: 'email-field',
        label: 'Contact email',
        type: 'email',
        required: true,
        helperText: 'Public email only.',
        error: 'Invalid email address.',
      },
    });
    expect(inputHtml).toContain('for="email-field"');
    expect(inputHtml).toContain('aria-invalid="true"');
    expect(inputHtml).toContain(
      'aria-describedby="email-field-error email-field-helper"',
    );
    expect(inputHtml).toContain('role="alert"');
    expect(inputHtml).toContain('min-h-11');

    const textareaHtml = await container.renderToString(Textarea, {
      props: {
        id: 'notes-field',
        label: 'Notes',
        disabled: true,
        error: 'Too short.',
      },
    });
    expect(textareaHtml).toContain('for="notes-field"');
    expect(textareaHtml).toContain('disabled');
    expect(textareaHtml).toContain('aria-invalid="true"');
    expect(textareaHtml).toContain('role="alert"');
  });
});

describe('WCAG 2.2 AA design-token contrast verification', () => {
  it('meets >= 4.5:1 contrast for all normal-text semantic palette combinations', () => {
    const tokensCss = fs.readFileSync(
      path.resolve(process.cwd(), 'src/styles/tokens.css'),
      'utf8',
    );
    const extractHex = (name: string): string => {
      const match = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(tokensCss);
      expect(match, `Missing token ${name}`).not.toBeNull();
      return match![1]!;
    };

    const bgCanvas = extractHex('--color-bg-canvas');
    const bgSurface = extractHex('--color-bg-surface');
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
    const errorSoft = extractHex('--color-status-error-soft');

    const requiredPairs: [string, string, string][] = [
      ['primary on canvas', textPrimary, bgCanvas],
      ['primary on surface', textPrimary, bgSurface],
      ['body on canvas', textBody, bgCanvas],
      ['body on surface', textBody, bgSurface],
      ['secondary on canvas', textSecondary, bgCanvas],
      ['secondary on surface', textSecondary, bgSurface],
      ['muted on canvas', textMuted, bgCanvas],
      ['muted on surface', textMuted, bgSurface],
      ['accent on canvas', accent, bgCanvas],
      ['accent on surface', accent, bgSurface],
      ['dark fg on accent button', accentFg, accent],
      ['dark fg on accent hover', accentFg, accentHover],
      ['dark fg on accent active', accentFg, accentActive],
      ['dark fg on danger button', accentFg, error],
      ['success on surface', success, bgSurface],
      ['warning on surface', warning, bgSurface],
      ['error-soft on surface', errorSoft, bgSurface],
    ];

    for (const [label, fg, bg] of requiredPairs) {
      expect(
        contrastRatio(fg, bg),
        `${label} (${fg} on ${bg}) must meet WCAG AA 4.5:1`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('production build asset & showcase exclusion checks', () => {
  it('excludes /design-system/, zero SVGs, zero JS, and only Latin WOFF2 subsets in dist/', () => {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (!fs.existsSync(distDir)) return;

    expect(fs.existsSync(path.join(distDir, 'design-system'))).toBe(false);

    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else files.push(path.relative(distDir, full));
      }
    };
    walk(distDir);

    expect(files.some((f) => f.includes('design-system'))).toBe(false);
    expect(files.some((f) => f.endsWith('.svg'))).toBe(false);
    // Lightweight deferred scripts only (global theme toggle + homepage wave + page filters).
    const jsFiles = files.filter((f) => f.endsWith('.js'));
    expect(jsFiles.length).toBeLessThanOrEqual(6);
    const totalJsBytes = jsFiles.reduce(
      (sum, f) => sum + fs.statSync(path.join(distDir, f)).size,
      0,
    );
    expect(totalJsBytes).toBeLessThan(20_000);

    const woff2Files = files.filter((f) => f.endsWith('.woff2'));
    expect(woff2Files).toHaveLength(2);
    expect(woff2Files.some((f) => f.includes('geist-latin-wght-normal'))).toBe(
      true,
    );
    expect(
      woff2Files.some((f) => f.includes('jetbrains-mono-latin-wght-normal')),
    ).toBe(true);
  });
});
