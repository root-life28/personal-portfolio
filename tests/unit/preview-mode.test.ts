import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, describe, expect, it } from 'vitest';
import CredentialsPageContent from '../../src/components/credentials/CredentialsPageContent.astro';
import ExperiencePageContent from '../../src/components/experience/ExperiencePageContent.astro';
import ProjectsPageContent from '../../src/components/projects/ProjectsPageContent.astro';
import {
  buildPreviewPortfolio,
  ContentValidationError,
  getPreviewRoutes,
  getPublicAwards,
  getPublicCertifications,
  getPublicExperience,
  getPublicMemberships,
  getPublicProjects,
  loadPortfolioFromDisk,
  loadPreviewModeConfig,
} from '../../src/lib/index.ts';
import { getSitemapUrls } from '../../src/lib/sitemap.ts';
import {
  PREVIEW_DATASETS,
  previewModeConfigSchema,
} from '../../src/schemas/index.ts';

const LABEL = 'Sample Data — Design Preview';
const NOTICE = 'Fictional sample records for design review.';
// Every dataset, including ones that now have real records (routing/sitemap logic only).
const ALL_ON = previewModeConfigSchema.parse({
  enabled: true,
  label: LABEL,
  notice: NOTICE,
  datasets: [...PREVIEW_DATASETS],
});
// Credential datasets, exercised against a copy of production without credentials.
const UNFINISHED_ON = {
  ...ALL_ON,
  datasets: PREVIEW_DATASETS.filter(
    (dataset) => dataset !== 'experience' && dataset !== 'projects',
  ),
};
/** Production as it was before real credentials existed, to exercise the preview path. */
function productionWithoutCredentials() {
  const production = loadPortfolioFromDisk();
  return {
    ...production,
    dataset: {
      ...production.dataset,
      certifications: [],
      awards: [],
      memberships: [],
    },
  };
}
const REFERENCE_DATE = new Date('2026-12-13T00:00:00Z');

const tempDirs: string[] = [];
function tempDataDir(previewJson?: unknown): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-mode-'));
  tempDirs.push(dir);
  if (previewJson !== undefined) {
    fs.writeFileSync(
      path.join(dir, 'preview-mode.json'),
      JSON.stringify(previewJson),
    );
  }
  return dir;
}
afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true });
});

const countLabels = (html: string) =>
  html.match(/data-sample-label/g)?.length ?? 0;

describe('public design-preview mode', () => {
  it('is disabled by default: missing file or omitted flag yields no preview routes', () => {
    const missing = loadPreviewModeConfig(tempDataDir());
    expect(missing.enabled).toBe(false);
    expect(getPreviewRoutes(missing)).toEqual([]);

    const flagOmitted = loadPreviewModeConfig(
      tempDataDir({ datasets: ['projects'] }),
    );
    expect(flagOmitted.enabled).toBe(false);
    expect(getPreviewRoutes(flagOmitted)).toEqual([]);

    const disabled = loadPreviewModeConfig(
      tempDataDir({ ...ALL_ON, enabled: false }),
    );
    expect(getPreviewRoutes(disabled)).toEqual([]);
  });

  it('rejects unknown datasets, duplicates and unknown keys with actionable errors', () => {
    for (const bad of [
      { enabled: true, datasets: ['contact'] },
      { enabled: true, datasets: ['projects', 'projects'] },
      { enabled: true, datasets: [], showEmail: true },
      { enabled: 'yes' },
    ]) {
      expect(() => loadPreviewModeConfig(tempDataDir(bad))).toThrow(
        ContentValidationError,
      );
    }
  });

  it('maps enabled datasets to the pages that render them', () => {
    expect(getPreviewRoutes(ALL_ON)).toEqual([
      '/projects/',
      '/experience/',
      '/credentials/',
    ]);
    expect(getPreviewRoutes({ ...ALL_ON, datasets: ['awards'] })).toEqual([
      '/credentials/',
    ]);
  });

  it('returns the untouched production portfolio when disabled', () => {
    const production = loadPortfolioFromDisk();
    expect(
      buildPreviewPortfolio({ ...ALL_ON, enabled: false }, production),
    ).toBe(production);
  });

  it('loads sample datasets separately from production and relabels every credential record', () => {
    const production = loadPortfolioFromDisk();
    const preview = buildPreviewPortfolio(
      UNFINISHED_ON,
      productionWithoutCredentials(),
    );

    // Production holds no samples: homepage, sitemap and SEO never see them.
    expect(JSON.stringify(production.dataset)).not.toMatch(/:demo-/);

    expect(getPublicProjects(preview)).toEqual(getPublicProjects(production));
    // Real employment records pass through untouched, never mixed with samples.
    expect(getPublicExperience(preview)).toEqual(
      getPublicExperience(production),
    );
    for (const record of [
      ...getPublicCertifications(preview),
      ...getPublicAwards(preview),
      ...getPublicMemberships(preview),
    ]) {
      expect(record.sampleNotice).toBe(LABEL);
    }
    // Contact demo overlay is never part of preview mode.
    expect(preview.dataset.site.contactPreferences).toEqual(
      production.dataset.site.contactPreferences,
    );
  });

  it('refuses to mix samples with real public records', () => {
    const production = loadPortfolioFromDisk();
    expect(() =>
      buildPreviewPortfolio({ ...ALL_ON, datasets: ['projects'] }, production),
    ).toThrow(/already has real public records/);
    for (const dataset of ['certifications', 'memberships'] as const) {
      expect(() =>
        buildPreviewPortfolio({ ...ALL_ON, datasets: [dataset] }, production),
      ).toThrow(/already has real public records/);
    }
    // Real employment records likewise block re-enabling experience samples.
    expect(() => buildPreviewPortfolio(ALL_ON, production)).toThrow(
      /"experience" is listed for sample preview/,
    );
  });

  it('keeps preview routes and sample detail pages out of the sitemap', () => {
    const production = loadPortfolioFromDisk();
    const urls = getSitemapUrls(production, getPreviewRoutes(ALL_ON));
    expect(urls).not.toContain('https://muzahidul.xyz/projects/');
    expect(urls).not.toContain('https://muzahidul.xyz/experience/');
    expect(urls).not.toContain('https://muzahidul.xyz/credentials/');
    expect(urls.join(' ')).not.toMatch(/demo-/);
    expect(urls).toContain('https://muzahidul.xyz/about/');
    expect(getSitemapUrls(production)).toHaveLength(14);
  });

  it('labels every sample record on each preview page and nothing in normal mode', async () => {
    const production = loadPortfolioFromDisk();
    const preview = buildPreviewPortfolio(
      UNFINISHED_ON,
      productionWithoutCredentials(),
    );
    const samples = loadPortfolioFromDisk({
      useDevProjectsDemo: true,
      useDevExperienceDemo: true,
      forbidFixtureMarkers: false,
    });
    const container = await AstroContainer.create();

    const projectsHtml = await container.renderToString(ProjectsPageContent, {
      props: {
        portfolio: samples,
        basePath: '/',
        previewNotice: NOTICE,
        previewBadgeLabel: LABEL,
        sampleLabel: LABEL,
      },
    });
    expect(projectsHtml).toContain('data-sample-data-notice');
    expect(countLabels(projectsHtml)).toBe(getPublicProjects(samples).length);

    const experienceHtml = await container.renderToString(
      ExperiencePageContent,
      {
        props: {
          portfolio: samples,
          basePath: '/',
          referenceDate: REFERENCE_DATE,
          sampleLabel: LABEL,
          sampleNotice: NOTICE,
        },
      },
    );
    expect(experienceHtml).toContain('data-sample-data-notice');
    // One label per role plus the sample-derived stats sidebar.
    expect(countLabels(experienceHtml)).toBe(
      getPublicExperience(samples).length + 1,
    );

    const credentialsHtml = await container.renderToString(
      CredentialsPageContent,
      {
        props: {
          portfolio: preview,
          basePath: '/',
          referenceDate: REFERENCE_DATE,
          sampleLabel: LABEL,
          sampleNotice: NOTICE,
        },
      },
    );
    const credentialRecords =
      getPublicCertifications(preview).length +
      getPublicAwards(preview).length +
      getPublicMemberships(preview).length;
    // One label per record plus the three summary counts.
    expect(countLabels(credentialsHtml)).toBe(credentialRecords + 3);
    expect(credentialsHtml).not.toContain('Sample Demo Record');
    for (const html of [projectsHtml, experienceHtml, credentialsHtml]) {
      expect(html).not.toMatch(/mailto:|href="#"/);
    }

    for (const [component, extra] of [
      [ProjectsPageContent, {}],
      [ExperiencePageContent, { referenceDate: REFERENCE_DATE }],
      [CredentialsPageContent, { referenceDate: REFERENCE_DATE }],
    ] as const) {
      const html = await container.renderToString(component, {
        props: { portfolio: production, basePath: '/', ...extra },
      });
      expect(html).not.toContain('Coming Soon');
      expect(html).toContain(
        component === ExperiencePageContent
          ? 'eMedia Germany oHG'
          : component === CredentialsPageContent
            ? 'Google Cybersecurity'
            : 'Malware Detection Across Unseen Families',
      );
      expect(html).not.toMatch(/data-sample-(?:label|data-notice)/);
    }
  });
});
