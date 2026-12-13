import { expect, test } from '@playwright/test';

test('serves the static homepage without browser errors or horizontal overflow', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('Portfolio — Development');
  await expect(
    page.getByRole('heading', {
      name: 'Professional and Research Portfolio',
      level: 1,
    }),
  ).toBeVisible();
  await expect(
    page.getByText('The development environment is operational.'),
  ).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect(page.locator('script')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('keeps the main content usable without JavaScript', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('main')).toContainText(
      'The development environment is operational.',
    );
    await expect(
      page.getByRole('heading', {
        name: 'Professional and Research Portfolio',
        level: 1,
      }),
    ).toBeVisible();
  });
});
