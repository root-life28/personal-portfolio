import { expect, test } from '@playwright/test';

const RESPONSIVE_WIDTHS = [320, 390, 768, 1280, 1440, 1920] as const;

const SLUGS = [
  'malmem-family-holdout',
  'web-request-anomaly',
  'csf-malware-triage',
  'alert-explain',
  'alarm-budget',
  'awv-ecc',
] as const;

test('renders /projects/ with six real projects, hero, active nav, canonical URL, and zero SVG/synthetic leaks', async ({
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
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'index, follow',
  );
  await expect(page.locator('[data-sample-label]')).toHaveCount(0);
  await expect(page.locator('[data-sample-data-notice]')).toHaveCount(0);
  await expect(page.locator('[data-project-item]')).toHaveCount(6);
  await expect(page.locator('[data-featured-projects-section] h2')).toHaveText(
    'Malware Detection Across Unseen Families',
  );
  await expect(page.locator('[data-projects-grid] > li')).toHaveCount(5);
  for (const slug of SLUGS) {
    const card = page.locator('[data-project-item]', {
      has: page.locator(`a[href="/projects/${slug}/"]`),
    });
    await expect(
      card.getByRole('link', { name: 'View Project' }),
    ).toHaveAttribute('href', `/projects/${slug}/`);
    await expect(
      card.getByRole('link', { name: 'GitHub Repository' }),
    ).toHaveAttribute('href', `https://github.com/root-life28/${slug}`);
  }
  expect(mainText).not.toContain('Coming Soon');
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

  // Zero SVGs, zero console/page errors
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

test('filters and sorts real projects with the keyboard and updates the live count', async ({
  page,
}) => {
  await page.goto('/projects/');
  const visible = page.locator('[data-project-item]:visible');
  const count = page.locator('[data-projects-count]');
  await expect(count).toHaveText('Showing all 6 projects');

  const pills = page.locator('[data-project-category]');
  for (const pill of (await pills.all()).slice(1)) {
    await pill.focus();
    await page.keyboard.press('Enter');
    await expect(pill).toHaveAttribute('aria-pressed', 'true');
    const expected = Number(
      await pill.locator('[data-category-count]').textContent(),
    );
    expect(expected).toBeGreaterThan(0);
    await expect(visible).toHaveCount(expected);
  }

  await page.locator('[data-project-category="all"]').click();
  await expect(visible).toHaveCount(6);
  await page.locator('[data-projects-sort]').selectOption('title');
  const titles = await page
    .locator('[data-projects-grid] h3')
    .evaluateAll((els) => els.map((el) => el.textContent!.trim()));
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'en')));
});

for (const slug of SLUGS) {
  test(`renders the ${slug} case study in both themes without overflow or errors`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const url = `/projects/${slug}/`;
    expect((await page.goto(url))?.status()).toBe(200);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://muzahidul.xyz${url}`,
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'index, follow',
    );
    await expect(page.locator('main h1')).toHaveCount(1);
    for (const name of [
      'Problem Statement',
      'Technical Approach',
      'Key Capabilities',
      'Reading the Results',
      'Limitations and Research Status',
    ]) {
      await expect(page.getByRole('heading', { name })).toHaveCount(1);
    }
    await expect(
      page.getByRole('link', { name: 'GitHub Repository' }),
    ).toHaveAttribute('href', `https://github.com/root-life28/${slug}`);
    await expect(page.locator('[data-sample-label]')).toHaveCount(0);

    for (const link of await page.locator('[data-related-projects] a').all()) {
      const res = await page.request.get((await link.getAttribute('href'))!);
      expect(res.status()).toBe(200);
    }

    const widths =
      testInfo.project.name === 'chromium-desktop' ? RESPONSIVE_WIDTHS : [];
    for (const theme of ['dark', 'light']) {
      await page.evaluate(
        (value) => localStorage.setItem('portfolio-theme', value),
        theme,
      );
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.locator(`.pub-thumb-frame img:visible`)).toHaveCount(1);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
          `${url} ${theme} ${width}px`,
        ).toBe(true);
      }
    }
    expect(errors).toEqual([]);
  });
}

test('sitemap lists every project case study and the homepage links to the featured project', async ({
  page,
}) => {
  const xml = await (await page.request.get('/sitemap.xml')).text();
  for (const slug of SLUGS) {
    expect(xml).toContain(`<loc>https://muzahidul.xyz/projects/${slug}/</loc>`);
  }
  await page.goto('/');
  await expect(
    page.getByRole('link', {
      name: 'Malware Detection Across Unseen Families',
    }),
  ).toHaveAttribute('href', '/projects/malmem-family-holdout/');
  await expect(
    page.getByRole('link', { name: 'View All 6 Projects' }),
  ).toHaveAttribute('href', '/projects/');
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
    await expect(page.locator('[data-project-item]')).toHaveCount(6);
    await expect(page.locator('[data-project-item]').first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});
