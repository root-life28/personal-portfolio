import { expect, test } from '@playwright/test';

test('excludes the development-only design-system showcase from production preview', async ({
  request,
}) => {
  const response = await request.get('/design-system/');
  expect(response.status()).toBe(404);
});

test('applies midnight design tokens, self-hosted Geist font, and zero SVG on production preview', async ({
  page,
}) => {
  await page.goto('/about/');
  await page.evaluate(() => document.fonts.ready);

  const metrics = await page.evaluate(() => {
    const bodyStyle = getComputedStyle(document.body);
    return {
      bgColor: bodyStyle.backgroundColor,
      fontFamily: bodyStyle.fontFamily,
      svgCount: document.querySelectorAll('svg').length,
      scriptCount: document.querySelectorAll('script').length,
      fontsLoaded: Array.from(document.fonts)
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family),
    };
  });

  expect(metrics.bgColor).toBe('rgb(11, 15, 23)');
  expect(metrics.fontFamily).toContain('Geist Variable');
  expect(metrics.fontsLoaded).toContain('Geist Variable');
  expect(metrics.svgCount).toBe(0);
  expect(metrics.scriptCount).toBeLessThanOrEqual(2);
});
