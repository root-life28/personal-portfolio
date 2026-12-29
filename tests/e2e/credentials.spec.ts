import { expect, test } from '@playwright/test';
import {
  expectLabelledSamplePage,
  isPreviewRoute,
} from './support/preview-mode.ts';

const RESPONSIVE_WIDTHS = [1920, 1440, 1280, 768, 390, 320] as const;

const PREVIEW = isPreviewRoute('/credentials/');

test('renders Credentials page (real records in production, labelled noindexed samples in preview mode) with hero, active nav, canonical URL, and dark/light themes', async ({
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
    'Professional certificates, specializations, course certificates, and professional memberships.',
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
    // Real records only: no samples, placeholders, or empty awards section
    expect(mainText).not.toContain('Coming Soon');
    await expect(page.locator('[data-sample-label]')).toHaveCount(0);
    await expect(page.locator('main h2')).toHaveText([
      'Featured Credentials',
      'Professional Certificates',
      'Specializations',
      'Course Certificates',
      'Professional Memberships',
    ]);
    await expect(page.locator('[data-certification-card]')).toHaveCount(7);
    await expect(page.locator('[data-membership-card]')).toHaveCount(3);
    await expect(page.locator('[data-award-card]')).toHaveCount(0);
    for (const [key, count] of [
      ['professional-certificates', '2'],
      ['specializations', '1'],
      ['course-certificates', '4'],
      ['memberships', '3'],
    ] as const) {
      await expect(
        page.locator(`[data-credential-summary="${key}"] p`).first(),
      ).toHaveText(count);
    }
    await expect(page.locator('[data-credential-summary]')).toHaveCount(4);
    await expect(page.locator('[data-credentials-total]')).toHaveText(
      '7 learning credentials covering 24 listed course completions',
    );
    await expect(
      page.locator('main a[href^="https://coursera.org/verify/"]'),
    ).toHaveCount(7);
    await expect(
      page.getByRole('link', { name: /^Official Organization/ }),
    ).toHaveCount(3);
    expect(mainText).not.toMatch(/Verify Membership|member (?:number|id)/i);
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

test('course lists and featured links work with the keyboard', async ({
  page,
}) => {
  test.skip(PREVIEW, 'Real-record layout only');
  await page.goto('/credentials/');

  const card = page.locator('#google-cybersecurity');
  const list = card.locator('[data-course-list]');
  await expect(list.locator('li').first()).toBeHidden();
  await list.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(list.locator('li')).toHaveCount(9);
  await expect(list.locator('li').first()).toBeVisible();

  await page
    .locator(
      '[data-featured-reference="certification:ucsd-data-structures-algorithms"] a',
    )
    .focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#ucsd-data-structures-algorithms$/);
  await expect(
    page.locator('#ucsd-data-structures-algorithms'),
  ).toBeInViewport();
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
