import { expect, test } from '@playwright/test';

const RESPONSIVE_WIDTHS = [320, 390, 768, 1280, 1440, 1920] as const;

test('renders Publications page with metrics, 10 cards in relevance order, working search/filters/sort/reset, active nav, and zero SVG/errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const response = await page.goto('/publications/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Publications — Md Muzahidul Islam');

  // Single H1 & metrics
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toContainText('Research Publications');

  const metricsList = page.locator(
    'dl[aria-label="Academic publication metrics"]',
  );
  await expect(metricsList).toContainText('11');
  await expect(metricsList).toContainText('180');
  await expect(metricsList).toContainText('5');
  await expect(page.locator('main')).toContainText('Dec 13, 2026');

  // Zero temporary shell or NIW/immigration wording
  const mainText = (await page.locator('main').textContent()) ?? '';
  expect(mainText).not.toContain('TEMPORARY ROUTE SHELL');
  expect(mainText).not.toMatch(/\bEB-2\b|\bNIW\b|\bUSCIS\b/i);

  // All 10 cards rendered, with Memory Forensics Malware Detection first in default Relevance sort
  const items = page.locator('[data-publication-item]:visible');
  await expect(items).toHaveCount(10);
  await expect(items.first()).toContainText(
    'A Novel Approach to Malware Detection in Memory Forensics',
  );
  await expect(page.locator('[data-publications-count]')).toContainText(
    'Showing all 10 publications',
  );

  // Filter by topic ("Malware Detection")
  await page.locator('[data-filter-topic]').selectOption('Malware Detection');
  await expect(items).toHaveCount(1);
  await expect(page.locator('[data-publications-count]')).toContainText(
    'Showing 1 of 10 publications',
  );

  // Combine with incompatible year -> accessible empty state
  await page.locator('[data-filter-year]').selectOption('2022');
  await expect(items).toHaveCount(0);
  await expect(page.locator('[data-publications-empty]')).toBeVisible();

  // Reset filters restores all 10 items
  await page.locator('[data-publications-empty] [data-filter-reset]').click();
  await expect(items).toHaveCount(10);
  await expect(page.locator('[data-publications-empty]')).toBeHidden();

  // Search by keyword
  await page.locator('[data-filter-search]').fill('Transformer');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText(
    'High-performance computing architectures for training large-scale transformer models',
  );
  await page.locator('[data-filter-search]').fill('');
  await expect(items).toHaveCount(10);

  // Sort by Most Cited -> 57 citations paper first
  await page.locator('[data-filter-sort]').selectOption('most-cited');
  await expect(items.first()).toContainText('57');
  await expect(items.first()).toContainText(
    'High-performance computing architectures',
  );

  // Filter by Journal Article -> 4 articles
  await page.locator('[data-filter-type]').selectOption('journal-article');
  await expect(items).toHaveCount(4);

  // Reset via toolbar button
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(items).toHaveCount(10);
  await expect(items.first()).toContainText(
    'Malware Detection in Memory Forensics',
  );

  // Active Publications nav highlighting
  const desktopNav = page.locator(
    'header nav[aria-label="Primary navigation"]',
  );
  if (await desktopNav.isVisible()) {
    await expect(
      desktopNav.getByRole('link', { name: 'Publications' }),
    ).toHaveAttribute('aria-current', 'page');
  } else {
    const mobileMenu = page.locator('header details.mobile-nav-details');
    await mobileMenu.locator('summary').click();
    await expect(
      mobileMenu.getByRole('link', { name: 'Publications' }),
    ).toHaveAttribute('aria-current', 'page');
    await mobileMenu.locator('summary').click();
  }

  // Zero SVGs, only theme init/toggle + deferred filter script, zero errors
  await expect(page.locator('svg')).toHaveCount(0);
  expect(await page.locator('script').count()).toBeLessThanOrEqual(3);
  expect(errors).toEqual([]);
});

test('has zero horizontal overflow across responsive widths from 320px to 1920px', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium-desktop',
    'Responsive width sweep runs once on the desktop project',
  );

  await page.goto('/publications/');
  for (const width of RESPONSIVE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow, `Horizontal overflow at ${width}px`).toBe(false);
  }
});

test.describe('Publications page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders all 10 publications and academic metrics cleanly without JavaScript', async ({
    page,
  }) => {
    await page.goto('/publications/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Research Publications',
    );
    await expect(page.locator('[data-publication-item]')).toHaveCount(10);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});
