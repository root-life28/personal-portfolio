import { expect, test } from '@playwright/test';

const RESPONSIVE_WIDTHS = [320, 390, 768, 1280, 1440, 1920] as const;

const FICTIONAL_EMPLOYERS = [
  'Northstar Cloud Systems',
  'Veritas Cyber Labs',
  'Helios Data Platforms',
  'Meridian Web Technologies',
] as const;

test('renders /experience/ with real employment records, computed stats, hero, active nav, canonical URL, and zero SVG leaks', async ({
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

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'index, follow',
  );
  await expect(page.locator('[data-sample-data-notice]')).toHaveCount(0);
  await expect(page.locator('[data-sample-label]')).toHaveCount(0);

  // Both real roles, newest first, with their date badges
  const cards = page.locator('[data-experience-card]');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText('eMedia Germany oHG');
  await expect(cards.nth(1)).toContainText('MommyKidz');
  await expect(cards.nth(1)).toContainText('Reduced page load times by 30%');
  await expect(page.locator('[data-experience-period]')).toHaveText([
    'Jul 2023 – Dec 2024',
    'May 2022 – Oct 2022',
  ]);

  // At a Glance: computed stats, no unverified project count
  await expect(page.locator('[data-experience-stat="duration"]')).toHaveText(
    '2 yrs',
  );
  await expect(
    page.locator('[data-experience-stat="organizations"]'),
  ).toHaveText('2');
  await expect(page.locator('[data-experience-stat="projects"]')).toHaveCount(
    0,
  );
  await expect(page.locator('[data-experience-core-areas] li')).toHaveText([
    'Software Engineering',
    'Full-Stack Web Development',
    'Cloud Computing',
    'Payment Systems Integration',
    'Database Management and Optimization',
    'Business Intelligence',
    'E-commerce Development',
  ]);

  const mainText = (await page.locator('main').textContent()) ?? '';
  expect(mainText).not.toContain('Coming Soon');
  for (const name of FICTIONAL_EMPLOYERS) {
    expect(mainText).not.toContain(name);
  }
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

for (const theme of ['dark', 'light'] as const) {
  test(`renders both roles in the ${theme} theme and syncs to the homepage`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(
      (value) => window.localStorage.setItem('portfolio-theme', value),
      theme,
    );
    await page.goto('/experience/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('[data-experience-card]')).toHaveCount(2);

    await page.goto('/');
    const main = page.locator('main');
    await expect(main).toContainText('eMedia Germany oHG');
    await expect(main).toContainText('MommyKidz');
    expect(errors).toEqual([]);
  });
}

test.describe('Experience page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders Experience page hero and its content cleanly without JavaScript', async ({
    page,
  }) => {
    await page.goto('/experience/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Work Experience',
    );
    await expect(page.locator('[data-experience-card]')).toHaveCount(2);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});
