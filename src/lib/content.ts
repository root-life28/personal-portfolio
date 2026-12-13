import fs from 'node:fs';
import path from 'node:path';
import { NARRATIVE_COLLECTIONS } from '../schemas/narratives.ts';
import type {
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
}

const DEFAULT_DATA_DIR = path.resolve(process.cwd(), 'src/data');
const DEFAULT_CONTENT_DIR = path.resolve(process.cwd(), 'src/content');
const DEFAULT_ASSET_ROOT = path.resolve(process.cwd(), 'src/assets');

function readJsonDataDirectory(dataDir: string): RawPortfolioInput {
  const raw: Partial<RawPortfolioInput> = {};

  for (const key of Object.keys(DATA_FILE_MAP) as DataKey[]) {
    const fileName = DATA_FILE_MAP[key];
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

function readMarkdownNarratives(contentDir: string): RawNarrativeDocument[] {
  const narratives: RawNarrativeDocument[] = [];

  for (const collection of NARRATIVE_COLLECTIONS) {
    const collectionDir = path.join(contentDir, collection);
    if (!fs.existsSync(collectionDir)) continue;

    const entries = fs
      .readdirSync(collectionDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .sort((a, b) => a.name.localeCompare(b.name, 'en'));

    for (const entry of entries) {
      const fullPath = path.join(collectionDir, entry.name);
      const relativeFile = `${collection}/${entry.name}`;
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
  const forbidFixtureMarkers = options.forbidFixtureMarkers ?? true;

  const rawData = readJsonDataDirectory(dataDir);
  const rawNarratives = readMarkdownNarratives(contentDir);

  return validatePortfolioDataset(rawData, rawNarratives, {
    assetRoot,
    forbidFixtureMarkers,
  });
}

let cachedPortfolio: ValidatedPortfolio | null = null;

export function getPortfolio(): ValidatedPortfolio {
  if (!cachedPortfolio) {
    cachedPortfolio = loadPortfolioFromDisk();
  }
  return cachedPortfolio;
}

export function resetPortfolioCache(): void {
  cachedPortfolio = null;
}
