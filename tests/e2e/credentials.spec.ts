import { expect, test } from '@playwright/test';
import {
  expectLabelledSamplePage,
  isPreviewRoute,
} from './support/preview-mode.ts';

const RESPONSIVE_WIDTHS = [1920, 1440, 1280, 768, 390, 320] as const;

const PREVIEW = isPreviewRoute('/credentials/');

test('renders Credentials page (Coming Soon in production, labelled noindexed samples in preview mode) with hero, active nav, canonical URL, and dark/light themes', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  const response = await page.goto('/credentials/');
  expect(response?.status()).toBe(200);

  // Single H1 & hero copy
  const h1 = page.locator('main h1');
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveText('Credentials & Recognition');
  await expect(page.locator('main')).toContainText(
    'PROFESSIONAL QUALIFICATIONS',
  );
  await expect(page.locator('main')).toContainText(
    'Professional certifications, academic achievements, and industry affiliations.',
  );

  const mainText = (await page.locator('main').textContent()) ?? '';
  if (PREVIEW) {
    // Explicit preview mode: every certification, award, membership and summary count is labelled
    await expectLabelledSamplePage(
      page,
      '[data-certification-card], [data-award-card], [data-membership-card], [data-credential-summary]',
    );
    expect(mainText).not.toContain('Sample Demo Record');
    expect(mainText).not.toContain('Coming Soon');
  } else {
    // Production empty state renders cleanly without fabricated overview counts or demo records
    await expect(page.locator('main')).toContainText(
      'Credentials & Recognition — Coming Soon',
    );
    await expect(page.locator('[data-credentials-overview]')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'index, follow',
    );
    expect(mainText).not.toContain('Nimbus Cloud Institute');
    expect(mainText).not.toContain('Veridian AI Consortium');
    expect(mainText).not.toContain('Sample Demo Record');
  }

  // Canonical URL points cleanly to /credentials/
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://muzahidul.xyz/credentials/',
  );

  // Active Credentials navigation indicator
  if (testInfo.project.name === 'chromium-desktop') {
    await expect(
      page
        .locator('header nav[aria-label="Primary navigation"]')
        .getByRole('link', { name: 'Credentials' }),
    ).toHaveAttribute('aria-current', 'page');
  } else {
    const mobileMenu = page.locator('header details.mobile-nav-details');
    await mobileMenu.locator('summary').click();
    await expect(
      mobileMenu.getByRole('link', { name: 'Credentials' }),
    ).toHaveAttribute('aria-current', 'page');
    await mobileMenu.locator('summary').click();
  }

  // Dark -> Light toggle works cleanly on /credentials/
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('header [data-theme-toggle]:visible').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  ).toBe('rgb(248, 250, 252)');

  // Zero SVGs & zero console/page errors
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

  await page.goto('/credentials/');
  for (const width of RESPONSIVE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow, `Horizontal overflow at ${width}px`).toBe(false);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders Credentials hero and content cleanly without JavaScript', async ({
    page,
  }) => {
    await page.goto('/credentials/');
    await expect(
      page.getByRole('heading', {
        name: 'Credentials & Recognition',
        level: 1,
      }),
    ).toBeVisible();
    await expect(page.locator('svg')).toHaveCount(0);
  });
});
