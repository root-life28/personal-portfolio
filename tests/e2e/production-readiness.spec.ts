import { expect, test } from '@playwright/test';

const PAGES = [
  '/',
  '/about/',
  '/research/',
  '/publications/',
  '/projects/',
  '/projects/malmem-family-holdout/',
  '/experience/',
  '/credentials/',
  '/contact/',
];

test('the desktop header fits from its 1024px breakpoint upward', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Resizes a desktop page.');
  for (const path of PAGES) {
    await page.goto(path);
    for (const width of [1024, 1068, 1119, 1120]) {
      await page.setViewportSize({ width, height: 768 });
      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        toggleRight: Math.max(
          ...Array.from(
            document.querySelectorAll('.site-header button'),
            (button) => button.getBoundingClientRect().right,
          ),
        ),
      }));
      expect(layout.overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      expect(layout.toggleRight, `${path} at ${width}px`).toBeLessThan(width);
    }
  }
});

test('description lists keep valid term and definition structure', async ({
  page,
}) => {
  for (const path of PAGES) {
    await page.goto(path);
    const invalid = await page
      .locator('dt, dd')
      .evaluateAll(
        (nodes) =>
          nodes.filter(
            (node) =>
              !node.matches('dl > dt, dl > dd, dl > div > dt, dl > div > dd'),
          ).length,
      );
    expect(invalid, path).toBe(0);
  }
});

test('standalone text and evidence links are at least 24px tall', async ({
  page,
}) => {
  const cases = [
    { path: '/', name: /^(More About Me|Explore Research|View All)/ },
    { path: '/projects/', name: /^(Validation report|Protocol|Raw results)/ },
    {
      path: '/projects/malmem-family-holdout/',
      name: /^(Back to Projects|Validation report|Protocol|Raw results)/,
    },
  ];
  for (const { path, name } of cases) {
    await page.goto(path);
    const links = page.getByRole('main').getByRole('link', { name });
    expect(await links.count(), path).toBeGreaterThan(2);
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(
        box?.height,
        `${path} ${await link.textContent()}`,
      ).toBeGreaterThanOrEqual(24);
    }
  }
});

test('the homepage wave batches its dots into few canvas fills', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const counter = window as unknown as { frameFills: number[] };
    counter.frameFills = [];
    const { clearRect, fill } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      counter.frameFills.push(0);
      clearRect.apply(this, args);
    };
    CanvasRenderingContext2D.prototype.fill = function (
      this: CanvasRenderingContext2D,
      ...args: unknown[]
    ) {
      counter.frameFills[counter.frameFills.length - 1]! += 1;
      Reflect.apply(fill, this, args);
    } as typeof fill;
  });
  await page.goto('/');
  await expect(page.locator('[data-wave-canvas]')).toHaveAttribute(
    'data-ready',
    'true',
  );
  const fills = await page.evaluate(
    () => (window as unknown as { frameFills: number[] }).frameFills[0],
  );
  expect(fills).toBeGreaterThan(10);
  expect(fills).toBeLessThan(1000);
});
