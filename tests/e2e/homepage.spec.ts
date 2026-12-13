import { expect, test } from '@playwright/test';

test('renders the production homepage with hero, wave Canvas animation, focus areas, 6 cards, and zero errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Home — Md Muzahidul Islam');
  await expect(
    page.getByRole('heading', { name: 'Md Muzahidul Islam', level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByText('AI, Cybersecurity & Cloud Computing'),
  ).toBeVisible();

  // Primary & secondary hero actions
  await expect(
    page.getByRole('link', { name: /Explore My Work/ }),
  ).toHaveAttribute('href', '/projects/');
  const githubHeroLink = page
    .locator('section[aria-labelledby="hero-heading"]')
    .getByRole('link', { name: /GitHub/ });
  await expect(githubHeroLink).toHaveAttribute(
    'href',
    'https://github.com/root-life28',
  );
  await expect(githubHeroLink).toHaveAttribute('rel', 'noopener noreferrer');

  // Terminal directory overlay links
  const heroWave = page.locator('[data-hero-wave]');
  await expect(
    heroWave.getByRole('link', { name: /research\// }),
  ).toBeVisible();
  await expect(
    heroWave.getByRole('link', { name: /projects\// }),
  ).toBeVisible();
  await expect(
    heroWave.getByRole('link', { name: /publications\// }),
  ).toBeVisible();
  await expect(
    heroWave.getByRole('link', { name: /experience\// }),
  ).toBeVisible();

  // Four focus areas
  const focusStrip = page.locator(
    'section[aria-label="Professional focus areas"]',
  );
  await expect(focusStrip).toContainText('AI for Security');
  await expect(focusStrip).toContainText('Cloud Computing');
  await expect(focusStrip).toContainText('Explainable AI');
  await expect(focusStrip).toContainText('System Performance');

  // Six summary cards
  const overview = page.locator('section[aria-label="Portfolio overview"]');
  await expect(overview.locator('article')).toHaveCount(6);

  // Canvas progressive enhancement active & pause/resume button works
  const canvas = page.locator('[data-wave-canvas]');
  await expect(canvas).toHaveAttribute('data-ready', 'true');
  const toggleBtn = page.locator('[data-wave-toggle]');
  await expect(toggleBtn).toBeVisible();
  await expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
  await toggleBtn.click();
  await expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
  await toggleBtn.click();
  await expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

  // No horizontal overflow, zero SVGs, only theme init/toggle + deferred wave script, zero errors
  await page.waitForLoadState('networkidle');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect(page.locator('svg')).toHaveCount(0);
  expect(await page.locator('script').count()).toBeLessThanOrEqual(3);
  expect(errors).toEqual([]);
});

test.describe('reduced motion on homepage', () => {
  test.use({ reducedMotion: 'reduce' });

  test('preserves the static raster fallback and disables Canvas animation under prefers-reduced-motion', async ({
    page,
  }) => {
    await page.goto('/');
    const fallbackImg = page.locator('[data-wave-fallback].theme-only-dark');
    await expect(fallbackImg).toBeVisible();
    expect(await fallbackImg.getAttribute('data-canvas-active')).not.toBe(
      'true',
    );
    expect(
      await page.locator('[data-wave-canvas]').getAttribute('data-ready'),
    ).not.toBe('true');
    await expect(page.locator('[data-wave-toggle]')).toBeHidden();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('keeps the homepage, static wave fallback, and core content usable without JavaScript', async ({
    page,
  }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: 'Md Muzahidul Islam', level: 1 }),
    ).toBeVisible();
    await expect(
      page.locator('[data-wave-fallback].theme-only-dark'),
    ).toBeVisible();
    await expect(
      page.locator('section[aria-label="Portfolio overview"] article'),
    ).toHaveCount(6);
  });
});
