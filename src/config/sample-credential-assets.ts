import fs from 'node:fs';
import path from 'node:path';
import {
  activePreviewDatasets,
  loadPreviewModeConfig,
} from '../lib/preview-mode.ts';

const DATASETS = ['certifications', 'awards', 'memberships'] as const;

const EMPTY_MODULE_ID = '\0excluded-sample-credential-asset';

interface AssetRecord {
  logo?: { src: string };
  thumbnail?: { src: string };
  image?: { src: string };
}

function assetSources(dataDir: string, fileName: string): string[] {
  const file = path.join(dataDir, fileName);
  if (!fs.existsSync(file)) return [];
  const records = JSON.parse(fs.readFileSync(file, 'utf8')) as AssetRecord[];
  return records.flatMap(({ logo, thumbnail, image }) =>
    [logo?.src, thumbnail?.src, image?.src].filter((src) => src !== undefined),
  );
}

/**
 * Images (relative to `src/assets/`) used only by `*.demo.json` credential
 * records whose dataset is not being previewed. Images that a real record also
 * uses, or that public preview mode needs, are never listed.
 */
export function getUnusedSampleCredentialAssets(
  root = process.cwd(),
): Set<string> {
  const dataDir = path.join(root, 'src/data');
  const previewed = activePreviewDatasets(loadPreviewModeConfig(dataDir));
  const unused = new Set<string>();
  const needed = new Set<string>();
  for (const dataset of DATASETS) {
    const samples = assetSources(dataDir, `${dataset}.demo.json`);
    const target = previewed.includes(dataset) ? needed : unused;
    for (const src of samples) target.add(src);
    for (const src of assetSources(dataDir, `${dataset}.json`)) needed.add(src);
  }
  for (const src of needed) unused.delete(src);
  return unused;
}

/**
 * Build-only Vite plugin. Components discover images with an eager glob, which
 * would otherwise emit every sample emblem. `astro dev` is unaffected.
 */
export function excludeSampleCredentialAssets() {
  let excluded = new Set<string>();
  return {
    name: 'exclude-sample-credential-assets',
    apply: 'build' as const,
    enforce: 'pre' as const,
    buildStart() {
      const assetRoot = path.resolve('src/assets');
      excluded = new Set(
        [...getUnusedSampleCredentialAssets()].map((src) =>
          path.join(assetRoot, src),
        ),
      );
    },
    // Redirected at resolution because Astro's image plugin loads real files first.
    // Vite rewrites the glob to imports relative to the importing component.
    resolveId(source: string, importer?: string) {
      if (!importer) return undefined;
      const file = path.resolve(
        path.dirname(importer.split('?')[0]!),
        source.split('?')[0]!,
      );
      return excluded.has(file) ? EMPTY_MODULE_ID : undefined;
    },
    load(id: string) {
      return id === EMPTY_MODULE_ID ? 'export default undefined;' : undefined;
    },
  };
}
