import { expect, test } from '@playwright/test';

const routes = [
  '/',
  '/about/',
  '/research/',
  '/publications/',
  '/projects/',
  '/projects/malmem-family-holdout/',
  '/projects/csf-malware-triage/',
  '/experience/',
  '/credentials/',
  '/contact/',
  '/404.html',
];
const widths = [1920, 1440, 1280, 768, 390, 320];

test('all pages preserve responsive structure, names, alt text, focus and metadata in both themes', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium-desktop',
    'Complete width matrix runs once',
  );
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const theme of ['dark', 'light']) {
    await page.addInitScript(
      (value) => localStorage.setItem('portfolio-theme', value),
      theme,
    );
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.locator('main h1')).toHaveCount(1);
      await expect(page.locator('img:not([alt])')).toHaveCount(0);
      await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        'content',
        await page.title(),
      );
      await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute(
        'href',
        '/favicon-32.png',
      );
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${route} ${theme} ${width}`,
        ).toBe(true);
      }
      for (const control of await page
        .locator(
          'a:visible, button:visible, input:visible, select:visible, summary:visible',
        )
        .all()) {
        await expect(control).toHaveAccessibleName(/\S/);
      }
      const skip = page.getByRole('link', { name: 'Skip to main content' });
      await skip.focus();
      await expect(skip).toBeFocused();
      expect(
        await skip.evaluate((element) => {
          const style = getComputedStyle(element);
          return style.outlineStyle !== 'none' || style.boxShadow !== 'none';
        }),
      ).toBe(true);
      if (route === '/' || route === '/contact/') {
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 900 });
          await page.locator('main h1').click();
          await page.screenshot({
            path: testInfo.outputPath(
              `${route === '/' ? 'home' : 'contact'}-${theme}-${width}.png`,
            ),
            fullPage: true,
          });
        }
      }
    }
  }
  expect(errors).toEqual([]);
});
