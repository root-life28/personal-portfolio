import { expect, test } from '@playwright/test';
import {
  expectLabelledSamplePage,
  isPreviewRoute,
} from './support/preview-mode.ts';

const RESPONSIVE_WIDTHS = [320, 390, 768, 1280, 1440, 1920] as const;

const PREVIEW = isPreviewRoute('/projects/');

test('renders /projects/ (Coming Soon in production, labelled noindexed samples in preview mode) with hero, active nav, canonical URL, and zero SVG/synthetic leaks', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const response = await page.goto('/projects/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Projects — Md Muzahidul Islam');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://muzahidul.xyz/projects/',
  );

  // Single H1 and hero description
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toContainText('Engineering Projects');

  const mainText = (await page.locator('main').textContent()) ?? '';
  if (PREVIEW) {
    // Explicit preview mode: full populated layout, every sample card labelled
    await expectLabelledSamplePage(page, '[data-project-item]');
    await expect(page.locator('[data-featured-projects-section]')).toHaveCount(
      1,
    );
    expect(
      await page.locator('[data-project-category]').count(),
    ).toBeGreaterThan(0);
    expect(mainText).not.toContain('Coming Soon');
  } else {
    // Empty database behavior: hide category filters and sorting controls when no public projects exist
    await expect(page.locator('[data-project-category]')).toHaveCount(0);
    await expect(page.locator('[data-projects-sort]')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'index, follow',
    );

    // Production Option A empty state: zero synthetic records or illustrative metrics
    expect(mainText).toContain('Engineering Projects — Coming Soon');
    expect(mainText).toContain(
      'Selected engineering projects, technical implementations, and research prototypes will be showcased here.',
    );
    await expect(page.locator('[data-sample-label]')).toHaveCount(0);
  }
  expect(mainText).not.toContain('AWAITING VERIFIED ENTRIES');
  expect(mainText).not.toContain('TEMPORARY ROUTE SHELL');
  expect(mainText).not.toContain('SYNTHETIC_FIXTURE');
  expect(mainText).not.toContain('98.4%');
  expect(mainText).not.toMatch(/\bEB-2\b|\bNIW\b|\bUSCIS\b/i);

  // Active Projects navigation highlight
  const desktopNav = page.locator(
    'header nav[aria-label="Primary navigation"]',
  );
  if (await desktopNav.isVisible()) {
    await expect(
      desktopNav.getByRole('link', { name: 'Projects' }),
    ).toHaveAttribute('aria-current', 'page');
  } else {
    const mobileMenu = page.locator('header details.mobile-nav-details');
    await mobileMenu.locator('summary').click();
    await expect(
      mobileMenu.getByRole('link', { name: 'Projects' }),
    ).toHaveAttribute('aria-current', 'page');
    await mobileMenu.locator('summary').click();
  }

  // Dev-only populated preview route must be excluded from production build (HTTP 404)
  const devPreview = await page.request.get('/design-system/projects-preview/');
  expect(devPreview.status()).toBe(404);

  // Zero SVGs, zero client scripts when empty, zero console/page errors
  await expect(page.locator('svg')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('has zero horizontal overflow across responsive widths from 320px to 1920px', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium-desktop',
    'Responsive width sweep runs once on the desktop project',
  );

  await page.goto('/projects/');
  for (const width of RESPONSIVE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow, `Horizontal overflow at ${width}px`).toBe(false);
  }
});

test.describe('Projects page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders Projects page hero and its content cleanly without JavaScript', async ({
    page,
  }) => {
    await page.goto('/projects/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Engineering Projects',
    );
    if (PREVIEW) {
      await expect(page.locator('[data-sample-data-notice]')).toBeVisible();
      await expect(page.locator('[data-project-item]').first()).toBeVisible();
    } else {
      await expect(
        page.getByRole('heading', {
          name: 'Engineering Projects — Coming Soon',
        }),
      ).toBeVisible();
      await expect(page.locator('[data-project-category]')).toHaveCount(0);
      await expect(page.locator('[data-projects-sort]')).toHaveCount(0);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});
