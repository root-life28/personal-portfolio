import fs from 'node:fs';
import path from 'node:path';
import { previewModeConfigSchema } from '../schemas/preview-mode.ts';
import type {
  PreviewDataset,
  PreviewModeConfig,
  ValidatedPortfolio,
} from '../types/content.ts';
import { isDevRuntime } from '../config/dev-demo.ts';
import {
  getPortfolio,
  loadPortfolioFromDisk,
  loadSampleDatasetPortfolio,
} from './content.ts';
import { ContentValidationError } from './errors.ts';
import {
  getPublicAwards,
  getPublicCertifications,
  getPublicExperience,
  getPublicMemberships,
  getPublicProjects,
} from './selectors.ts';
import { parseJsonText } from './validation.ts';

/**
 * Public design-preview mode, controlled by `src/data/preview-mode.json`.
 *
 * When enabled, only the pages listed in PREVIEW_PAGE_DATASETS render their
 * `*.demo.json` sample records, labelled and marked noindex. Every other
 * consumer (homepage, about, sitemap, SEO metadata) keeps using the real
 * `getPortfolio()` dataset, so sample records never reach them. Removing the
 * file or setting `enabled: false` restores normal production content.
 */

export const PREVIEW_MODE_FILE = 'preview-mode.json';

/** Which preview datasets each page route renders. */
export const PREVIEW_PAGE_DATASETS = {
  '/projects/': ['projects'],
  '/experience/': ['experience'],
  '/credentials/': ['certifications', 'awards', 'memberships'],
} as const satisfies Record<string, readonly PreviewDataset[]>;

export type PreviewPageRoute = keyof typeof PREVIEW_PAGE_DATASETS;

const DEFAULT_DATA_DIR = path.resolve(process.cwd(), 'src/data');

const DISABLED: PreviewModeConfig = previewModeConfigSchema.parse({});

export function loadPreviewModeConfig(
  dataDir = DEFAULT_DATA_DIR,
): PreviewModeConfig {
  const fullPath = path.join(dataDir, PREVIEW_MODE_FILE);
  if (!fs.existsSync(fullPath)) return DISABLED;
  const raw = parseJsonText(
    PREVIEW_MODE_FILE,
    fs.readFileSync(fullPath, 'utf8'),
  );
  const result = previewModeConfigSchema.safeParse(raw);
  if (!result.success) {
    throw new ContentValidationError(
      result.error.issues.map((issue) => ({
        file: PREVIEW_MODE_FILE,
        field: issue.path.join('.') || '(root)',
        message: issue.message,
        suggestion:
          'Use { "enabled": boolean, "label", "notice", "datasets": [...] } with datasets from projects, experience, certifications, awards, memberships.',
      })),
    );
  }
  return result.data;
}

/** Datasets actually replaced by samples (empty when preview mode is off). */
export function activePreviewDatasets(
  config: PreviewModeConfig,
): readonly PreviewDataset[] {
  return config.enabled ? config.datasets : [];
}

/** Page routes that render sample records and must be noindexed. */
export function getPreviewRoutes(config: PreviewModeConfig): string[] {
  const active = activePreviewDatasets(config);
  return Object.entries(PREVIEW_PAGE_DATASETS)
    .filter(([, datasets]) =>
      (datasets as readonly PreviewDataset[]).some((d) => active.includes(d)),
    )
    .map(([route]) => route);
}

const PUBLIC_RECORD_COUNTERS: Record<
  PreviewDataset,
  (portfolio: ValidatedPortfolio) => number
> = {
  projects: (p) => getPublicProjects(p).length,
  experience: (p) => getPublicExperience(p).length,
  certifications: (p) => getPublicCertifications(p).length,
  awards: (p) => getPublicAwards(p).length,
  memberships: (p) => getPublicMemberships(p).length,
};

/**
 * Builds the portfolio used by preview pages. Fails the build if a dataset
 * listed for preview already has real public records, so fictional and real
 * records are never mixed.
 */
export function buildPreviewPortfolio(
  config: PreviewModeConfig,
  productionPortfolio: ValidatedPortfolio,
  options: { dataDir?: string; contentDir?: string; assetRoot?: string } = {},
): ValidatedPortfolio {
  const active = activePreviewDatasets(config);
  if (active.length === 0) return productionPortfolio;

  const conflicts = active.filter(
    (dataset) => PUBLIC_RECORD_COUNTERS[dataset](productionPortfolio) > 0,
  );
  if (conflicts.length > 0) {
    throw new ContentValidationError(
      conflicts.map((dataset) => ({
        file: PREVIEW_MODE_FILE,
        field: 'datasets',
        message: `"${dataset}" is listed for sample preview but ${dataset} already has real public records.`,
        suggestion: `Remove "${dataset}" from datasets in src/data/${PREVIEW_MODE_FILE} (or set enabled to false) now that real records exist.`,
      })),
    );
  }

  return loadSampleDatasetPortfolio(active, config.label, options);
}

export interface PagePreview {
  /** Portfolio for the page body: samples if the page is in preview, else real. */
  portfolio: ValidatedPortfolio;
  /** True when the page body renders sample records. */
  isSample: boolean;
  label: string;
  notice: string;
  /** robots meta for the page: noindex while sample records are shown. */
  robots?: string;
}

let cachedConfig: PreviewModeConfig | null = null;
let cachedPreviewPortfolio: ValidatedPortfolio | null = null;

export function getPreviewModeConfig(): PreviewModeConfig {
  // Re-read in `astro dev` so edits to preview-mode.json apply on refresh.
  if (isDevRuntime()) return loadPreviewModeConfig();
  cachedConfig ??= loadPreviewModeConfig();
  return cachedConfig;
}

export function getPagePreview(route: PreviewPageRoute): PagePreview {
  const config = getPreviewModeConfig();
  const isSample = getPreviewRoutes(config).includes(route);
  if (!isSample) {
    return {
      portfolio: getPortfolio(),
      isSample: false,
      label: config.label,
      notice: config.notice,
    };
  }
  // In `astro dev`, getPortfolio() may already hold dev demo records, so the
  // real-records conflict check always reads the authoritative data files.
  const portfolio = isDevRuntime()
    ? buildPreviewPortfolio(config, loadPortfolioFromDisk())
    : (cachedPreviewPortfolio ??= buildPreviewPortfolio(
        config,
        getPortfolio(),
      ));
  return {
    portfolio,
    isSample: true,
    label: config.label,
    notice: config.notice,
    robots: 'noindex, follow',
  };
}
