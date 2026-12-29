import { expect, test } from '@playwright/test';
import {
  expectLabelledSamplePage,
  isPreviewRoute,
  previewConfig,
  previewRoutes,
} from './support/preview-mode.ts';

// Distinguishes explicit design-preview mode from normal production: sample
// records may appear only on labelled, noindexed preview pages, and never on
// the pages, sitemap, or metadata that represent the owner's real profile.

const REAL_CONTENT_ROUTES = [
  '/',
  '/about/',
  '/research/',
  '/publications/',
  '/projects/',
  '/projects/malmem-family-holdout/',
  '/experience/',
  '/credentials/',
  '/contact/',
] as const;

const SAMPLE_PROJECT_ROUTES = [
  '/projects/demo-xai-cloud-anomaly/',
  '/projects/demo-intelligent-document-processing/',
  '/projects/demo-malware-analysis-engine/',
] as const;

const SAMPLE_ORGANIZATIONS = [
  'Northstar Cloud Systems',
  'Veritas Cyber Labs',
  'Nimbus Cloud Institute',
  'Veridian AI Consortium',
] as const;

test('real-content pages stay indexable and never show sample records', async ({
  page,
}) => {
  for (const route of REAL_CONTENT_ROUTES) {
    await page.goto(route);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'index, follow',
    );
    await expect(page.locator('[data-sample-data-notice]')).toHaveCount(0);
    await expect(page.locator('[data-sample-label]')).toHaveCount(0);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    const html = await page.content();
    for (const name of SAMPLE_ORGANIZATIONS) {
      expect(html, `${route} must not mention ${name}`).not.toContain(name);
    }
    expect(html).not.toMatch(/\bdemo-[a-z]|example\.(?:invalid|test)/);
    expect(html).not.toContain(previewConfig.label);
  }
});

test('sitemap lists real pages only and omits noindexed preview pages', async ({
  request,
}) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  expect(xml).not.toContain('/projects/demo-');
  for (const route of ['/projects/', '/experience/', '/credentials/']) {
    const listed = xml.includes(`<loc>https://muzahidul.xyz${route}</loc>`);
    expect(listed, `${route} sitemap entry`).toBe(!isPreviewRoute(route));
  }
});

test('sample project case studies exist only in preview mode, labelled and noindexed', async ({
  page,
}) => {
  for (const route of SAMPLE_PROJECT_ROUTES) {
    const response = await page.goto(route);
    if (!isPreviewRoute('/projects/')) {
      expect(response?.status(), route).toBe(404);
      continue;
    }
    expect(response?.status(), route).toBe(200);
    await expectLabelledSamplePage(page, 'main');
    // Fictional project details stay out of title and social metadata.
    await expect(page).toHaveTitle(new RegExp(previewConfig.label));
    await expect(
      page.locator('meta[property="og:description"]'),
    ).toHaveAttribute('content', previewConfig.notice);
  }
});

test('preview mode state is explicit', () => {
  expect(previewRoutes.length > 0).toBe(
    previewConfig.enabled && previewConfig.datasets.length > 0,
  );
});
