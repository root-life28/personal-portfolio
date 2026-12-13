import { expect, test } from '@playwright/test';

const RESPONSIVE_WIDTHS = [320, 390, 768, 1280, 1440, 1920] as const;

test('renders production /experience/ page with hero, empty Coming Soon state, hidden sidebar stats, active nav, canonical URL, and zero demo/SVG leaks', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const response = await page.goto('/experience/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Experience — Md Muzahidul Islam');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://muzahidul.xyz/experience/',
  );

  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toContainText('Work Experience');

  // Empty production Option A state: sidebar stats hidden, zero fictional demo employers
  await expect(page.locator('[data-experience-sidebar]')).toHaveCount(0);
  await expect(page.locator('[data-experience-timeline]')).toHaveCount(0);

  const mainText = (await page.locator('main').textContent()) ?? '';
  expect(mainText).toContain('Work Experience — Coming Soon');
  expect(mainText).not.toContain('Northstar Cloud Systems');
  expect(mainText).not.toContain('Veritas Cyber Labs');
  expect(mainText).not.toContain('Helios Data Platforms');
  expect(mainText).not.toContain('Meridian Web Technologies');
  expect(mainText).not.toContain('TEMPORARY ROUTE SHELL');
  expect(mainText).not.toMatch(/\bEB-2\b|\bNIW\b|\bUSCIS\b/i);

  // Active Experience navigation highlight
  const desktopNav = page.locator(
    'header nav[aria-label="Primary navigation"]',
  );
  if (await desktopNav.isVisible()) {
    await expect(
      desktopNav.getByRole('link', { name: 'Experience' }),
    ).toHaveAttribute('aria-current', 'page');
  } else {
    const mobileMenu = page.locator('header details.mobile-nav-details');
    await mobileMenu.locator('summary').click();
    await expect(
      mobileMenu.getByRole('link', { name: 'Experience' }),
    ).toHaveAttribute('aria-current', 'page');
    await mobileMenu.locator('summary').click();
  }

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

  await page.goto('/experience/');
  for (const width of RESPONSIVE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow, `Horizontal overflow at ${width}px`).toBe(false);
  }
});

test.describe('Experience page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders Experience page hero and Coming Soon state cleanly without JavaScript', async ({
    page,
  }) => {
    await page.goto('/experience/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Work Experience',
    );
    await expect(
      page.getByRole('heading', { name: 'Work Experience — Coming Soon' }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});
