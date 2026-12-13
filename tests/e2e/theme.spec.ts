import { expect, test } from '@playwright/test';

const ALL_ROUTES = [
  '/',
  '/about/',
  '/research/',
  '/publications/',
  '/projects/',
  '/experience/',
  '/credentials/',
  '/contact/',
] as const;

const RESPONSIVE_WIDTHS = [1920, 1440, 1280, 768, 390, 320] as const;

function parseRgb(rgb: string): [number, number, number] {
  const m = rgb.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
  if (!m) throw new Error(`Cannot parse color: ${rgb}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(parseRgb(fg));
  const l2 = relativeLuminance(parseRgb(bg));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('defaults to dark mode, toggles dark <-> light cleanly, and persists across reload and all routes', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');

  // 1. Default Dark Mode
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const darkState = await page.evaluate(() => ({
    bg: getComputedStyle(document.body).backgroundColor,
    text: getComputedStyle(document.body).color,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
    htmlFilter: getComputedStyle(document.documentElement).filter,
  }));
  expect(darkState.bg).toBe('rgb(11, 15, 23)');
  expect(darkState.colorScheme).toBe('dark');
  expect(darkState.htmlFilter).toBe('none');

  // Visible toggle button (desktop or mobile header — WITHOUT opening mobile menu)
  const visibleToggle = page
    .locator('header [data-theme-toggle]:visible')
    .first();
  await expect(visibleToggle).toBeVisible();
  await expect(visibleToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(visibleToggle).toHaveAttribute(
    'aria-label',
    'Switch to light mode',
  );

  // Sun icon visible in dark mode; Moon icon hidden
  await expect(visibleToggle.locator('.theme-only-dark')).toBeVisible();
  await expect(visibleToggle.locator('.theme-only-light')).toBeHidden();

  // On desktop (xl+), confirm toggle is immediately to the right of Google Scholar
  if (testInfo.project.name === 'chromium-desktop') {
    const positions = await page.evaluate(() => {
      const scholar = document.querySelector<HTMLElement>(
        'header a[href*="scholar.google.com"]',
      );
      const toggle = Array.from(
        document.querySelectorAll<HTMLElement>('header [data-theme-toggle]'),
      ).find((el) => el.offsetParent !== null);
      if (!scholar || !toggle) return null;
      return {
        scholarRight: scholar.getBoundingClientRect().right,
        toggleLeft: toggle.getBoundingClientRect().left,
        toggleWidth: toggle.getBoundingClientRect().width,
        toggleHeight: toggle.getBoundingClientRect().height,
      };
    });
    expect(positions).not.toBeNull();
    expect(positions!.toggleLeft).toBeGreaterThan(positions!.scholarRight);
    expect(positions!.toggleWidth).toBeGreaterThanOrEqual(36);
    expect(positions!.toggleHeight).toBeGreaterThanOrEqual(36);
  }

  // 2. Switch Dark -> Light
  await visibleToggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(visibleToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(visibleToggle).toHaveAttribute(
    'aria-label',
    'Switch to dark mode',
  );
  await expect(visibleToggle.locator('.theme-only-light')).toBeVisible();
  await expect(visibleToggle.locator('.theme-only-dark')).toBeHidden();

  const lightState = await page.evaluate(() => ({
    bg: getComputedStyle(document.body).backgroundColor,
    h1Color: getComputedStyle(document.querySelector('h1')!).color,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
    htmlFilter: getComputedStyle(document.documentElement).filter,
    stored: window.localStorage.getItem('portfolio-theme'),
  }));
  expect(lightState.bg).toBe('rgb(248, 250, 252)');
  expect(lightState.h1Color).toBe('rgb(15, 23, 42)');
  expect(lightState.colorScheme).toBe('light');
  expect(lightState.htmlFilter).toBe('none');
  expect(lightState.stored).toBe('light');
  expect(
    contrastRatio(lightState.h1Color, lightState.bg),
  ).toBeGreaterThanOrEqual(7);

  // 3. Persistence on full reload & first-paint check (domcontentloaded)
  await page.reload({ waitUntil: 'domcontentloaded' });
  expect(
    await page.evaluate(() => document.documentElement.dataset.theme),
  ).toBe('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  // 4. Persistence across all 8 routes in light mode + zero SVGs + zero console errors
  for (const route of ALL_ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(
      await page.evaluate(() => document.documentElement.dataset.theme),
      `Expected persisted light theme on ${route}`,
    ).toBe('light');
    expect(
      await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      ),
    ).toBe('rgb(248, 250, 252)');
    await expect(page.locator('svg')).toHaveCount(0);
  }

  // 5. Switch Light -> Dark using keyboard (Enter)
  await page.goto('/');
  const toggleBtn = page.locator('header [data-theme-toggle]:visible').first();
  await toggleBtn.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(
    await page.evaluate(() => window.localStorage.getItem('portfolio-theme')),
  ).toBe('dark');

  // 6. Switch Dark -> Light using Space key
  await page.keyboard.press('Space');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  expect(errors).toEqual([]);
});

test('renders visible theme toggle without opening mobile menu and zero overflow across 320px–1920px in light mode', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'chromium-desktop',
    'Responsive width sweep runs once on the desktop project',
  );

  await page.goto('/');
  await page.locator('header [data-theme-toggle]:visible').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  for (const width of RESPONSIVE_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const metrics = await page.evaluate(() => {
      const visibleToggles = Array.from(
        document.querySelectorAll<HTMLElement>('header [data-theme-toggle]'),
      ).filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && el.offsetParent !== null;
      });
      const firstRect = visibleToggles[0]?.getBoundingClientRect();
      return {
        visibleCount: visibleToggles.length,
        width: firstRect?.width ?? 0,
        height: firstRect?.height ?? 0,
        withinViewport:
          firstRect !== undefined &&
          firstRect.left >= 0 &&
          firstRect.right <= window.innerWidth,
        hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });

    expect(
      metrics.visibleCount,
      `Theme toggle must be visibly rendered at ${width}px without opening mobile menu`,
    ).toBeGreaterThanOrEqual(1);
    expect(metrics.width, `Toggle width at ${width}px`).toBeGreaterThanOrEqual(
      36,
    );
    expect(
      metrics.height,
      `Toggle height at ${width}px`,
    ).toBeGreaterThanOrEqual(36);
    expect(metrics.withinViewport, `Toggle clipped at ${width}px`).toBe(true);
    expect(metrics.hasOverflow, `Horizontal overflow at ${width}px`).toBe(
      false,
    );
  }
});

test('handles unavailable localStorage gracefully without errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.addInitScript(() => {
    const blocked = () => {
      throw new DOMException('Storage disabled', 'SecurityError');
    };
    Storage.prototype.getItem = blocked;
    Storage.prototype.setItem = blocked;
  });

  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  const toggle = page.locator('header [data-theme-toggle]:visible').first();
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(errors).toEqual([]);
});

test.describe('reduced motion with light theme', () => {
  test.use({ reducedMotion: 'reduce' });

  test('displays native light-mode static dotted wave fallback cleanly under prefers-reduced-motion', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('header [data-theme-toggle]:visible').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(
      page.locator('[data-wave-fallback].theme-only-light'),
    ).toBeVisible();
    await expect(
      page.locator('[data-wave-fallback].theme-only-dark'),
    ).toBeHidden();
  });
});

test.describe('no-JavaScript theme fallback', () => {
  test.use({ javaScriptEnabled: false });

  test('remains cleanly legible in default dark mode when JavaScript is disabled', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const bg = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    expect(bg).toBe('rgb(11, 15, 23)');
    await expect(page.locator('main h1')).toBeVisible();
  });
});
