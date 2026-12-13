import fs from 'node:fs';
import path from 'node:path';
import {
  DEV_CONTACT_DEMO_CONFIG,
  DEV_CREDENTIALS_DEMO_CONFIG,
  DEV_EXPERIENCE_DEMO_CONFIG,
  DEV_PROJECTS_DEMO_CONFIG,
  isContactDemoModeEnabled,
  isCredentialsDemoModeEnabled,
  isDevRuntime,
  isExperienceDemoModeEnabled,
  isProjectsDemoModeEnabled,
} from '../config/dev-demo.ts';
import { contactDemoOverlaySchema } from '../schemas/index.ts';
import { NARRATIVE_COLLECTIONS } from '../schemas/narratives.ts';
import type { PreviewDataset as SampleDatasetKey } from '../types/content.ts';
import type {
  ContactDemoOverlay,
  NarrativeCollection,
  RawNarrativeDocument,
  ValidatedPortfolio,
} from '../types/content.ts';
import { ContentValidationError } from './errors.ts';
import {
  DATA_FILE_MAP,
  parseJsonText,
  parseMarkdownFrontmatter,
  validatePortfolioDataset,
  type DataKey,
  type RawPortfolioInput,
} from './validation.ts';

export interface LoadPortfolioOptions {
  dataDir?: string;
  contentDir?: string;
  assetRoot?: string;
  forbidFixtureMarkers?: boolean;
  /**
   * Development-only override: loads `src/data/projects.demo.json` and
   * `src/content/projects-demo/*.md` instead of production `projects.json`.
   * Strictly disallowed in production builds.
   */
  useDevProjectsDemo?: boolean;
  /**
   * Development-only override: loads `src/data/experience.demo.json` instead
   * of production `experience.json`. Strictly disallowed in production builds.
   */
  useDevExperienceDemo?: boolean;
  /**
   * Development-only override: loads `src/data/{certifications,awards,memberships}.demo.json`
   * instead of production credential files. Strictly disallowed in production builds.
   */
  useDevCredentialsDemo?: boolean;
}

const DEFAULT_DATA_DIR = path.resolve(process.cwd(), 'src/data');
const DEFAULT_CONTENT_DIR = path.resolve(process.cwd(), 'src/content');
const DEFAULT_ASSET_ROOT = path.resolve(process.cwd(), 'src/assets');

type DataFileOverrides = Partial<Record<DataKey, string>>;

function devDemoOverrides(
  useDevProjectsDemo: boolean,
  useDevExperienceDemo: boolean,
  useDevCredentialsDemo: boolean,
): DataFileOverrides {
  return {
    ...(useDevProjectsDemo && {
      projects: DEV_PROJECTS_DEMO_CONFIG.demoDataFile,
    }),
    ...(useDevExperienceDemo && {
      experience: DEV_EXPERIENCE_DEMO_CONFIG.demoDataFile,
    }),
    ...(useDevCredentialsDemo && {
      certifications: DEV_CREDENTIALS_DEMO_CONFIG.certificationsDemoFile,
      awards: DEV_CREDENTIALS_DEMO_CONFIG.awardsDemoFile,
      memberships: DEV_CREDENTIALS_DEMO_CONFIG.membershipsDemoFile,
    }),
  };
}

function readJsonDataDirectory(
  dataDir: string,
  overrides: DataFileOverrides = {},
): RawPortfolioInput {
  const raw: Partial<RawPortfolioInput> = {};

  for (const key of Object.keys(DATA_FILE_MAP) as DataKey[]) {
    const fileName = overrides[key] ?? DATA_FILE_MAP[key];
    const fullPath = path.join(dataDir, fileName);
    if (!fs.existsSync(fullPath)) {
      throw new ContentValidationError([
        {
          file: fileName,
          field: '(file)',
          message: `Required data file is missing: ${fullPath}`,
          suggestion: `Create ${fileName} conforming to docs/DATA_ARCHITECTURE.md.`,
        },
      ]);
    }
    const text = fs.readFileSync(fullPath, 'utf8');
    raw[key] = parseJsonText(fileName, text);
  }

  return raw as RawPortfolioInput;
}

function readMarkdownNarratives(
  contentDir: string,
  useDevProjectsDemo = false,
): RawNarrativeDocument[] {
  const narratives: RawNarrativeDocument[] = [];

  for (const collection of NARRATIVE_COLLECTIONS) {
    const dirName =
      useDevProjectsDemo && collection === 'projects'
        ? DEV_PROJECTS_DEMO_CONFIG.demoNarrativesSubdir
        : collection;
    const collectionDir = path.join(contentDir, dirName);
    if (!fs.existsSync(collectionDir)) continue;

    const entries = fs
      .readdirSync(collectionDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .sort((a, b) => a.name.localeCompare(b.name, 'en'));

    for (const entry of entries) {
      const fullPath = path.join(collectionDir, entry.name);
      const relativeFile = `${dirName}/${entry.name}`;
      const rawContent = fs.readFileSync(fullPath, 'utf8');
      const { frontmatter, body } = parseMarkdownFrontmatter(
        relativeFile,
        rawContent,
      );
      narratives.push({
        collection: collection as NarrativeCollection,
        file: relativeFile,
        slug: entry.name.replace(/\.md$/, ''),
        frontmatter,
        body,
      });
    }
  }

  return narratives;
}

export function isUsingDevProjectsDemo(dataDir = DEFAULT_DATA_DIR): boolean {
  if (!isProjectsDemoModeEnabled()) return false;
  const demoPath = path.join(dataDir, DEV_PROJECTS_DEMO_CONFIG.demoDataFile);
  return fs.existsSync(demoPath);
}

export function isUsingDevExperienceDemo(dataDir = DEFAULT_DATA_DIR): boolean {
  if (!isExperienceDemoModeEnabled()) return false;
  const demoPath = path.join(dataDir, DEV_EXPERIENCE_DEMO_CONFIG.demoDataFile);
  return fs.existsSync(demoPath);
}

export function isUsingDevCredentialsDemo(dataDir = DEFAULT_DATA_DIR): boolean {
  if (!isCredentialsDemoModeEnabled()) return false;
  return (
    fs.existsSync(
      path.join(dataDir, DEV_CREDENTIALS_DEMO_CONFIG.certificationsDemoFile),
    ) &&
    fs.existsSync(
      path.join(dataDir, DEV_CREDENTIALS_DEMO_CONFIG.awardsDemoFile),
    ) &&
    fs.existsSync(
      path.join(dataDir, DEV_CREDENTIALS_DEMO_CONFIG.membershipsDemoFile),
    )
  );
}

/**
 * Loads and validates all JSON datasets and Markdown narratives from disk.
 * Build-time only; never import this module in browser client bundles.
 */
export function loadPortfolioFromDisk(
  options: LoadPortfolioOptions = {},
): ValidatedPortfolio {
  const dataDir = options.dataDir ?? DEFAULT_DATA_DIR;
  const contentDir = options.contentDir ?? DEFAULT_CONTENT_DIR;
  const assetRoot = options.assetRoot ?? DEFAULT_ASSET_ROOT;
  const useDevProjectsDemo = options.useDevProjectsDemo ?? false;
  const useDevExperienceDemo = options.useDevExperienceDemo ?? false;
  const useDevCredentialsDemo = options.useDevCredentialsDemo ?? false;
  const usingAnyDevDemo =
    useDevProjectsDemo || useDevExperienceDemo || useDevCredentialsDemo;

  if (
    usingAnyDevDemo &&
    ((import.meta as ImportMeta & { env?: { PROD?: boolean } }).env?.PROD ===
      true ||
      process.env.NODE_ENV === 'production')
  ) {
    throw new Error(
      'Development-only demo mode cannot be enabled in production builds.',
    );
  }

  const forbidFixtureMarkers = options.forbidFixtureMarkers ?? !usingAnyDevDemo;

  const rawData = readJsonDataDirectory(
    dataDir,
    devDemoOverrides(
      useDevProjectsDemo,
      useDevExperienceDemo,
      useDevCredentialsDemo,
    ),
  );
  const rawNarratives = readMarkdownNarratives(contentDir, useDevProjectsDemo);

  return validatePortfolioDataset(rawData, rawNarratives, {
    assetRoot,
    forbidFixtureMarkers,
  });
}

/**
 * Loads the portfolio with the given datasets replaced by their `*.demo.json`
 * sample files (and, for projects, the `projects-demo` narratives). Every
 * record of a replaced credential dataset gets `sampleNotice = sampleLabel`.
 *
 * Only `src/lib/preview-mode.ts` calls this, and only when
 * `src/data/preview-mode.json` enables public preview mode. Production pages
 * other than the explicit preview pages keep using `getPortfolio()`.
 */
export function loadSampleDatasetPortfolio(
  datasets: readonly SampleDatasetKey[],
  sampleLabel: string,
  options: Pick<
    LoadPortfolioOptions,
    'dataDir' | 'contentDir' | 'assetRoot'
  > = {},
): ValidatedPortfolio {
  const dataDir = options.dataDir ?? DEFAULT_DATA_DIR;
  const contentDir = options.contentDir ?? DEFAULT_CONTENT_DIR;
  const assetRoot = options.assetRoot ?? DEFAULT_ASSET_ROOT;
  const has = (key: SampleDatasetKey) => datasets.includes(key);

  const overrides: DataFileOverrides = {
    ...devDemoOverrides(has('projects'), has('experience'), false),
    ...(has('certifications') && {
      certifications: DEV_CREDENTIALS_DEMO_CONFIG.certificationsDemoFile,
    }),
    ...(has('awards') && {
      awards: DEV_CREDENTIALS_DEMO_CONFIG.awardsDemoFile,
    }),
    ...(has('memberships') && {
      memberships: DEV_CREDENTIALS_DEMO_CONFIG.membershipsDemoFile,
    }),
  };

  const rawData = readJsonDataDirectory(dataDir, overrides);
  for (const key of ['certifications', 'awards', 'memberships'] as const) {
    if (has(key) && Array.isArray(rawData[key])) {
      rawData[key] = (rawData[key] as Record<string, unknown>[]).map(
        (record) => ({ ...record, sampleNotice: sampleLabel }),
      );
    }
  }
  const rawNarratives = readMarkdownNarratives(contentDir, has('projects'));

  return validatePortfolioDataset(rawData, rawNarratives, {
    assetRoot,
    forbidFixtureMarkers: false,
  });
}

let cachedPortfolio: ValidatedPortfolio | null = null;

export function getPortfolio(): ValidatedPortfolio {
  // Always read fresh in `astro dev` so JSON edits to demo or production data
  // files take effect immediately on refresh without stale caching.
  if (isDevRuntime()) {
    return loadPortfolioFromDisk({
      useDevProjectsDemo: isUsingDevProjectsDemo(),
      useDevExperienceDemo: isUsingDevExperienceDemo(),
      useDevCredentialsDemo: isUsingDevCredentialsDemo(),
    });
  }

  if (!cachedPortfolio) {
    cachedPortfolio = loadPortfolioFromDisk();
  }
  return cachedPortfolio;
}

export function isUsingDevContactDemo(dataDir = DEFAULT_DATA_DIR): boolean {
  if (!isContactDemoModeEnabled()) return false;
  return fs.existsSync(
    path.join(dataDir, DEV_CONTACT_DEMO_CONFIG.demoDataFile),
  );
}

/**
 * Loads the strictly development-only contact demonstration overlay
 * (`src/data/contact.demo.json`). Always returns `undefined` in production
 * builds and throws if explicitly forced in a production environment.
 */
export function loadDevContactDemoOverlay(
  options: { dataDir?: string; force?: boolean } = {},
): ContactDemoOverlay | undefined {
  const dataDir = options.dataDir ?? DEFAULT_DATA_DIR;
  const force = options.force ?? false;

  if (
    force &&
    ((import.meta as ImportMeta & { env?: { PROD?: boolean } }).env?.PROD ===
      true ||
      process.env.NODE_ENV === 'production')
  ) {
    throw new Error(
      'Development-only contact demo overlay cannot be enabled in production builds.',
    );
  }

  if (!force && !isUsingDevContactDemo(dataDir)) {
    return undefined;
  }

  const demoPath = path.join(dataDir, DEV_CONTACT_DEMO_CONFIG.demoDataFile);
  if (!fs.existsSync(demoPath)) return undefined;

  const raw = parseJsonText(
    DEV_CONTACT_DEMO_CONFIG.demoDataFile,
    fs.readFileSync(demoPath, 'utf8'),
  );
  return contactDemoOverlaySchema.parse(raw);
}

export function resetPortfolioCache(): void {
  cachedPortfolio = null;
}
