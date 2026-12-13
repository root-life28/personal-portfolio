import { expect, test } from '@playwright/test';

const RESPONSIVE_WIDTHS = [320, 390, 768, 1280, 1440, 1920] as const;

test('renders the production Research page with hero, 4 interest cards, 5 methodology stages, 3 directions, conceptual architecture, active nav, and zero JS/SVG errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const response = await page.goto('/research/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Research — Md Muzahidul Islam');

  // Hero: single H1, CTAs, no temporary shell text
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toContainText(
    'Explainable Security Intelligence for Cloud-Hosted Applications',
  );
  await expect(
    page.getByRole('link', { name: /Research Overview/ }),
  ).toHaveAttribute('href', '#research-overview');
  await expect(
    page
      .locator('section[aria-labelledby="research-hero-heading"]')
      .getByRole('link', { name: 'Publications' }),
  ).toHaveAttribute('href', '/publications/');

  const mainText = (await page.locator('main').textContent()) ?? '';
  expect(mainText).not.toContain('TEMPORARY ROUTE SHELL');
  expect(mainText).not.toMatch(/\bEB-2\b|\bNIW\b|\bUSCIS\b/i);

  // 4 Research Interest cards
  const interestsSection = page.locator('#research-overview');
  await expect(interestsSection.locator('article')).toHaveCount(4);

  // 5 Proposed Methodology stages
  const methodologySection = page.locator(
    'section[aria-labelledby="research-methodology-heading"]',
  );
  await expect(methodologySection).toContainText(
    'Proposed research methodology',
  );
  await expect(methodologySection.locator('ol > li')).toHaveCount(5);

  // 3 Research Directions (no dead detail links)
  const directionsSection = page.locator(
    'section[aria-labelledby="research-directions-heading"]',
  );
  await expect(directionsSection.locator('article')).toHaveCount(3);
  await expect(directionsSection).toContainText('Primary Direction');
  await expect(directionsSection).toContainText('Complementary Area');
  await expect(directionsSection).toContainText('Exploratory Direction');
  await expect(
    directionsSection.getByRole('link', { name: /Read research brief/ }),
  ).toHaveCount(0);

  // Conceptual Research Architecture diagram
  const architectureSection = page.locator(
    'section[aria-labelledby="research-architecture-heading"]',
  );
  await expect(architectureSection).toContainText(
    'Conceptual research architecture',
  );
  await expect(architectureSection).toContainText('Input Layer');
  await expect(architectureSection).toContainText(
    'Security Intelligence Pipeline',
  );
  await expect(architectureSection).toContainText('Output Layer');

  // Active Research nav link
  const desktopNav = page.locator(
    'header nav[aria-label="Primary navigation"]',
  );
  if (await desktopNav.isVisible()) {
    await expect(
      desktopNav.getByRole('link', { name: 'Research' }),
    ).toHaveAttribute('aria-current', 'page');
  } else {
    const mobileMenu = page.locator('header details.mobile-nav-details');
    await mobileMenu.locator('summary').click();
    await expect(
      mobileMenu.getByRole('link', { name: 'Research' }),
    ).toHaveAttribute('aria-current', 'page');
    await mobileMenu.locator('summary').click();
  }

  // Hero wave image loaded cleanly
  await page.waitForLoadState('networkidle');
  const imageMetrics = await page.evaluate(() => {
    const visibleImages = Array.from(document.querySelectorAll('img')).filter(
      (img) => getComputedStyle(img).display !== 'none',
    );
    return {
      count: visibleImages.length,
      allLoaded: visibleImages.every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    };
  });
  expect(imageMetrics.count).toBeGreaterThanOrEqual(1);
  expect(imageMetrics.allLoaded).toBe(true);

  // Zero SVGs, only global theme scripts (pre-paint init + toggle), zero console/page errors
  await expect(page.locator('svg')).toHaveCount(0);
  expect(await page.locator('script').count()).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('has zero horizontal overflow across responsive widths from 320px to 1920px', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium-desktop',
    'Responsive width sweep runs once on the desktop project',
  );

  await page.goto('/research/');
  for (const width of RESPONSIVE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow, `Horizontal overflow at ${width}px`).toBe(false);
  }
});

test.describe('Research page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders complete Research page content and architecture diagram without JavaScript', async ({
    page,
  }) => {
    await page.goto('/research/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Explainable Security Intelligence for Cloud-Hosted Applications',
    );
    await expect(page.locator('#research-overview article')).toHaveCount(4);
    await expect(
      page.locator(
        'section[aria-labelledby="research-directions-heading"] article',
      ),
    ).toHaveCount(3);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});
