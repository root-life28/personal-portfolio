import { expect, type Page } from '@playwright/test';
import {
  getPreviewRoutes,
  loadPreviewModeConfig,
} from '../../../src/lib/preview-mode.ts';

/**
 * Browser tests assert the mode the build was produced in: the committed
 * src/data/preview-mode.json. Normal production (preview disabled) must show
 * the Coming Soon states; explicit preview mode must show labelled, noindexed
 * sample layouts.
 */
export const previewConfig = loadPreviewModeConfig();
export const previewRoutes = getPreviewRoutes(previewConfig);
export const isPreviewRoute = (route: string): boolean =>
  previewRoutes.includes(route);

/** Asserts a page renders sample records clearly labelled and noindexed. */
export async function expectLabelledSamplePage(
  page: Page,
  recordSelector: string,
): Promise<void> {
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /^noindex/,
  );
  const notice = page.locator('[data-sample-data-notice]');
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText(previewConfig.label);
  await expect(notice).toContainText(previewConfig.notice);

  const records = page.locator(recordSelector);
  const count = await records.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    await expect(
      records.nth(i).locator('[data-sample-label]'),
      `record ${i + 1} of ${recordSelector} must carry the sample label`,
    ).toContainText(previewConfig.label);
  }
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
}
