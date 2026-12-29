import { expect, test } from '@playwright/test';
import { isPreviewRoute } from './support/preview-mode.ts';

const ROUTES = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about/' },
  { label: 'Research', path: '/research/' },
  { label: 'Publications', path: '/publications/' },
  { label: 'Projects', path: '/projects/' },
  { label: 'Experience', path: '/experience/' },
  { label: 'Credentials', path: '/credentials/' },
  { label: 'Contact', path: '/contact/' },
] as const;

test('supports all eight navigation routes with active highlighting, footer links, and container alignment', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');

  for (const route of ROUTES) {
    if (isMobile) {
      const details = page.locator('details.mobile-nav-details');
      await details.locator('summary').click();
      await expect(details).toHaveAttribute('open', '');
      const mobileLink = details
        .getByRole('navigation', { name: 'Mobile navigation' })
        .getByRole('link', { name: route.label, exact: true });
      await expect(mobileLink).toBeVisible();
      await mobileLink.click();
    } else {
      const navLink = page
        .getByRole('navigation', { name: 'Primary navigation' })
        .getByRole('link', { name: route.label, exact: true });
      await expect(navLink).toBeVisible();
      await navLink.click();
    }

    await expect(page).toHaveURL(new RegExp(`${route.path}$`));

    if (isMobile) {
      const details = page.locator('details.mobile-nav-details');
      await details.locator('summary').click();
      await expect(details).toHaveAttribute('open', '');
      const activeMobileLink = details
        .getByRole('navigation', { name: 'Mobile navigation' })
        .locator('a[aria-current="page"]');
      await expect(activeMobileLink).toHaveCount(1);
      await expect(activeMobileLink).toHaveText(route.label);
      await details.locator('summary').click();
      await expect(details).not.toHaveAttribute('open', '');
    } else {
      const activeLink = page
        .getByRole('navigation', { name: 'Primary navigation' })
        .locator('a[aria-current="page"]');
      await expect(activeLink).toHaveCount(1);
      await expect(activeLink).toHaveText(route.label);
    }
  }

  // Verify footer columns, copyright, and back-to-top link.
  const footer = page.locator('footer.site-footer');
  await expect(footer).toBeVisible();
  await expect(
    footer.getByRole('heading', { name: 'Explore', level: 2 }),
  ).toBeVisible();
  await expect(
    footer.getByRole('heading', { name: 'Work', level: 2 }),
  ).toBeVisible();
  await expect(
    footer.getByRole('heading', { name: 'Connect', level: 2 }),
  ).toBeVisible();
  await expect(
    footer.getByRole('link', { name: 'Back to top' }),
  ).toHaveAttribute('href', '#top');
  await expect(footer).toContainText(
    `© ${new Date().getFullYear()} Md Muzahidul Islam. All rights reserved.`,
  );

  // Verify consistent horizontal alignment across Header, Main, and Footer containers.
  const alignment = await page.evaluate(() => {
    const headerBox = document
      .querySelector('header.site-header > div')
      ?.getBoundingClientRect();
    const mainBox = document
      .querySelector('main > div')
      ?.getBoundingClientRect();
    const footerBox = document
      .querySelector('footer.site-footer > div:nth-of-type(2)')
      ?.getBoundingClientRect();
    if (!headerBox || !mainBox || !footerBox) return null;
    return {
      headerLeft: Math.round(headerBox.left),
      mainLeft: Math.round(mainBox.left),
      footerLeft: Math.round(footerBox.left),
      headerRight: Math.round(headerBox.right),
      mainRight: Math.round(mainBox.right),
      footerRight: Math.round(footerBox.right),
    };
  });
  expect(alignment).not.toBeNull();
  expect(alignment!.headerLeft).toBe(alignment!.mainLeft);
  expect(alignment!.mainLeft).toBe(alignment!.footerLeft);
  expect(alignment!.headerRight).toBe(alignment!.mainRight);
  expect(alignment!.mainRight).toBe(alignment!.footerRight);
});

test('keeps sticky header pinned on scroll and supports keyboard navigation', async ({
  page,
  isMobile,
}) => {
  await page.goto('/about/');

  // First Tab focuses the skip link.
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText('Skip to main content');

  // Verify sticky header remains pinned at viewport top when scrolled.
  await page.evaluate(() => {
    const spacer = document.createElement('div');
    spacer.style.height = '1800px';
    document.querySelector('main')?.appendChild(spacer);
    window.scrollTo(0, 600);
  });
  const headerTop = await page.evaluate(() =>
    Math.round(
      document.querySelector('header.site-header')!.getBoundingClientRect().top,
    ),
  );
  expect(headerTop).toBe(0);

  // Mobile keyboard toggle via Enter key.
  if (isMobile) {
    const summary = page.locator('details.mobile-nav-details > summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('details.mobile-nav-details')).toHaveAttribute(
      'open',
      '',
    );
  }
});

test('maintains zero horizontal overflow across responsive widths from 320px to 1920px', async ({
  browser,
  baseURL,
}) => {
  const widths = [320, 375, 768, 1280, 1440, 1920];
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
    });
    const page = await context.newPage();
    try {
      await page.goto(`${baseURL}/projects/`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Horizontal overflow detected at ${width}px`).toBe(
        false,
      );
    } finally {
      await context.close();
    }
  }
});

test.describe('no-JavaScript navigation', () => {
  test.use({ javaScriptEnabled: false });

  test('navigates between routes without JavaScript on desktop and mobile', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');

    if (isMobile) {
      const details = page.locator('details.mobile-nav-details');
      await details.locator('summary').click();
      await details
        .getByRole('navigation', { name: 'Mobile navigation' })
        .getByRole('link', { name: 'Research', exact: true })
        .click();
    } else {
      await page
        .getByRole('navigation', { name: 'Primary navigation' })
        .getByRole('link', { name: 'Research', exact: true })
        .click();
    }

    await expect(page).toHaveURL(/\/research\/$/);
    await expect(
      page.getByRole('heading', {
        name: 'Explainable Security Intelligence for Cloud-Hosted Applications',
        level: 1,
      }),
    ).toBeVisible();
  });
});

test('renders populated Credentials route and custom 404 page with valid canonicals', async ({
  page,
}) => {
  for (const path of ['/credentials/']) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    const bodyText = (await page.locator('main').textContent()) ?? '';
    // In explicit preview mode these routes show labelled samples instead (see their specs).
    if (!isPreviewRoute(path))
      expect(bodyText).toContain('Google Cybersecurity');
    expect(bodyText).not.toContain('Coming Soon');
    expect(bodyText).not.toContain('TEMPORARY ROUTE SHELL');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://muzahidul.xyz${path}`,
    );
    await expect(page.locator('svg')).toHaveCount(0);
  }

  const notFound = await page.goto('/non-existent-preview-route/');
  expect(notFound?.status()).toBe(404);
  await expect(
    page.getByRole('heading', { name: 'Page Not Found', level: 1 }),
  ).toBeVisible();
  await expect(page.locator('svg')).toHaveCount(0);
});
