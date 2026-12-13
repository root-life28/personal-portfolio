import { expect, test } from '@playwright/test';

const RESPONSIVE_WIDTHS = [1920, 1440, 1280, 768, 390, 320] as const;

test('renders production Contact page with verified profiles, 4 collaboration cards, CTA, dark/light persistence, and zero demo leaks', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  const response = await page.goto('/contact/');
  expect(response?.status()).toBe(200);

  // Single H1 & hero copy
  const h1 = page.locator('main h1');
  await expect(h1).toHaveCount(1);
  await expect(h1).toHaveText('Get in Touch');
  await expect(page.locator('main')).toContainText("LET'S CONNECT");
  await expect(page.locator('main')).toContainText(
    'Open to professional opportunities, research collaborations, and meaningful technical discussions.',
  );

  // Verified professional & academic profiles rendered from social.json
  const profilesList = page.locator('[data-contact-profiles]');
  await expect(
    profilesList.getByRole('link', { name: /GitHub/i }),
  ).toHaveAttribute('href', 'https://github.com/root-life28');
  await expect(
    profilesList.getByRole('link', { name: /LinkedIn/i }),
  ).toHaveAttribute('href', 'https://www.linkedin.com/in/muzahidul28/');
  await expect(
    profilesList.getByRole('link', { name: /Google Scholar/i }),
  ).toHaveAttribute(
    'href',
    'https://scholar.google.com/citations?user=tl-6nl0AAAAJ&hl=en',
  );

  // 4 collaboration cards & closing CTA
  await expect(page.locator('[data-collaboration-card]')).toHaveCount(4);
  await expect(page.locator('[data-contact-cta]')).toBeVisible();

  // Production isolation: unconfirmed email, demo domain, and unconfirmed CV must not appear in dist/
  const mainText = (await page.locator('main').textContent()) ?? '';
  expect(mainText).not.toContain('example.invalid');
  expect(mainText).not.toContain('Sample Demo');
  await expect(page.locator('[data-contact-cv]')).toHaveCount(0);
  expect(await page.locator('main a[href="#"]').count()).toBe(0);

  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator('[data-copy-email]')).toHaveCount(0);
  await expect(page.locator('[data-contact-cta] a').first()).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/muzahidul28/',
  );
  expect(mainText).not.toContain('business days');

  // Canonical URL points cleanly to /contact/
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://muzahidul.xyz/contact/',
  );

  // Active Contact navigation indicator
  if (testInfo.project.name === 'chromium-desktop') {
    await expect(
      page
        .locator('header nav[aria-label="Primary navigation"]')
        .getByRole('link', { name: 'Contact' }),
    ).toHaveAttribute('aria-current', 'page');
  } else {
    const mobileMenu = page.locator('header details.mobile-nav-details');
    await mobileMenu.locator('summary').click();
    await expect(
      mobileMenu.getByRole('link', { name: 'Contact' }),
    ).toHaveAttribute('aria-current', 'page');
    await mobileMenu.locator('summary').click();
  }

  // Dark -> Light theme toggle & reload persistence
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('header [data-theme-toggle]:visible').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  ).toBe('rgb(248, 250, 252)');

  // Zero broken visible images, zero SVGs, zero console/page errors
  await page.waitForLoadState('networkidle');
  const allVisibleImagesLoaded = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img'))
      .filter((img) => getComputedStyle(img).display !== 'none')
      .every((img) => img.complete && img.naturalWidth > 0),
  );
  expect(allVisibleImagesLoaded).toBe(true);
  await expect(page.locator('svg')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('has zero horizontal overflow across responsive widths from 320px to 1920px in dark and light modes', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium-desktop',
    'Responsive width sweep runs once on the desktop project',
  );

  await page.goto('/contact/');
  for (const theme of ['dark', 'light'] as const) {
    if (theme === 'light') {
      await page.locator('header [data-theme-toggle]:visible').first().click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    }
    for (const width of RESPONSIVE_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(
        hasOverflow,
        `Horizontal overflow at ${width}px in ${theme} mode`,
      ).toBe(false);
    }
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders Contact hero, verified profile links, and collaboration cards cleanly without JavaScript', async ({
    page,
  }) => {
    await page.goto('/contact/');
    await expect(
      page.getByRole('heading', { name: 'Get in Touch', level: 1 }),
    ).toBeVisible();
    await expect(page.locator('[data-collaboration-card]')).toHaveCount(4);
    await expect(
      page
        .locator('[data-contact-profiles]')
        .getByRole('link', { name: /GitHub/i }),
    ).toBeVisible();
    await expect(page.locator('svg')).toHaveCount(0);
  });
});
