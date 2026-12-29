import { expect, test } from '@playwright/test';

const RESPONSIVE_WIDTHS = [320, 390, 768, 1280, 1440, 1920] as const;

test('renders the populated About page with biography, Education timeline, categorized Technical Expertise, Research Interests, active nav, and zero JS/SVG errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const response = await page.goto('/about/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('About — Md Muzahidul Islam');

  // Single H1 with highlighted Researcher span and ABOUT ME eyebrow
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toHaveCount(1);
  await expect(h1).toContainText('A Software Engineer and');
  await expect(h1).toContainText('Independent Researcher');
  await expect(page.getByText('About Me', { exact: true })).toBeVisible();

  // Confirmed 3-paragraph biography and captioned portrait (no petition language)
  const mainText = (await page.locator('main').textContent()) ?? '';
  expect(mainText).toContain(
    'I am a software engineer and independent researcher focused on artificial intelligence, cybersecurity, and cloud computing.',
  );
  expect(mainText).toContain(
    'developing explainable machine learning methods for detecting security anomalies in cloud-hosted applications',
  );
  expect(mainText).toContain(
    'bridge academic research and software engineering through secure, scalable, and reproducible technical solutions.',
  );
  expect(mainText).not.toMatch(/\bEB-2\b|\bNIW\b|\bUSCIS\b/i);
  expect(mainText).not.toContain('TEMPORARY ROUTE SHELL');
  const portrait = page.getByRole('img', {
    name: 'Md Muzahidul Islam wearing graduation regalia at Lamar University.',
  });
  await expect(portrait).toBeVisible();
  await expect(page.locator('[data-about-portrait] figcaption')).toContainText(
    'Lamar University · Graduation 2026',
  );

  // Three professional pillars
  const pillars = page.locator('[aria-label="Professional focus areas"]');
  await expect(pillars).toContainText('Engineering');
  await expect(pillars).toContainText('Research');
  await expect(pillars).toContainText('Impact');

  // Three populated information cards (Education, Technical Expertise, Research Interests)
  const infoSection = page.locator(
    'section[aria-label="Academic background, technical expertise, and research interests"]',
  );
  await expect(infoSection.locator('article')).toHaveCount(3);
  await expect(
    infoSection.getByRole('heading', { name: 'Education', level: 2 }),
  ).toBeVisible();
  await expect(
    infoSection.getByRole('heading', { name: 'Technical Expertise', level: 2 }),
  ).toBeVisible();
  await expect(
    infoSection.getByRole('heading', { name: 'Research Interests', level: 2 }),
  ).toBeVisible();

  // Reverse-chronological Education timeline
  const educationItems = infoSection.locator('ol.timeline-rail > li');
  await expect(educationItems).toHaveCount(2);
  await expect(educationItems.nth(0)).toContainText(
    'Master of Science in Management Information Systems',
  );
  await expect(educationItems.nth(0)).toContainText(
    'Lamar University, Beaumont, Texas, USA',
  );
  await expect(educationItems.nth(0)).toContainText('Completed');
  await expect(educationItems.nth(0)).not.toContainText('Dec 11, 2026');
  await expect(educationItems.nth(1)).toContainText(
    'Bachelor of Science in Computing Science and Technology',
  );
  await expect(educationItems.nth(1)).toContainText(
    'Jiangxi Normal University, Nanchang, China',
  );

  // Categorized Technical Expertise tags (no empty-state placeholder)
  await expect(infoSection).toContainText('Programming Languages');
  await expect(infoSection).toContainText('Cybersecurity');
  await expect(infoSection).toContainText('AWS (EC2, S3, Lambda, RDS)');
  await expect(infoSection).not.toContainText(
    'Academic records are not yet published',
  );
  await expect(infoSection).not.toContainText(
    'Demonstrated technical skills will appear here',
  );

  // Six prioritized Research Interests with ongoing focus framing
  await expect(infoSection).toContainText('Ongoing research focus areas');
  await expect(infoSection.locator('ul.accent-bullet-list > li')).toHaveCount(
    6,
  );

  // Active About navigation highlighting
  const desktopNav = page.locator(
    'header nav[aria-label="Primary navigation"]',
  );
  if (await desktopNav.isVisible()) {
    await expect(
      desktopNav.getByRole('link', { name: 'About' }),
    ).toHaveAttribute('aria-current', 'page');
  } else {
    const mobileMenu = page.locator('header details.mobile-nav-details');
    await mobileMenu.locator('summary').click();
    await expect(
      mobileMenu.getByRole('link', { name: 'About' }),
    ).toHaveAttribute('aria-current', 'page');
    await mobileMenu.locator('summary').click();
  }

  // Visible static dotted-wave backdrop and icon images loaded cleanly with zero broken images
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

  await page.goto('/about/');
  for (const width of RESPONSIVE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow, `Horizontal overflow at ${width}px`).toBe(false);

    // The whole 1217x1600 photograph stays visible: scaled, never cropped.
    const box = (await page
      .locator('[data-about-portrait] img')
      .boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(1217 / 1600, 1);
    expect(box.width).toBeLessThanOrEqual(400);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  }
});

test.describe('About page without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renders complete populated content, navigation, and portrait without JavaScript', async ({
    page,
  }) => {
    await page.goto('/about/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Independent Researcher',
    );
    await expect(page.locator('[data-about-portrait] img')).toBeVisible();
    await expect(page.locator('ol.timeline-rail > li')).toHaveCount(2);
    await expect(page.locator('ul.accent-bullet-list > li')).toHaveCount(6);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});
