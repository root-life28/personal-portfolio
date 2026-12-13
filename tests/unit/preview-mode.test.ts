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
const ALL_ON = previewModeConfigSchema.parse({
  enabled: true,
  label: LABEL,
  notice: NOTICE,
  datasets: [...PREVIEW_DATASETS],
});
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
    const preview = buildPreviewPortfolio(ALL_ON, production);

    // Production stays empty: homepage, sitemap and SEO never see samples.
    expect(getPublicProjects(production)).toEqual([]);
    expect(getPublicExperience(production)).toEqual([]);
    expect(getPublicCertifications(production)).toEqual([]);

    expect(getPublicProjects(preview).length).toBeGreaterThan(0);
    expect(getPublicExperience(preview).length).toBeGreaterThan(0);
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
    // A portfolio that already has public projects stands in for real data.
    const populated = buildPreviewPortfolio(
      { ...ALL_ON, datasets: ['projects'] },
      production,
    );
    expect(() =>
      buildPreviewPortfolio({ ...ALL_ON, datasets: ['projects'] }, populated),
    ).toThrow(/already has real public records/);
  });

  it('keeps preview routes and sample detail pages out of the sitemap', () => {
    const production = loadPortfolioFromDisk();
    const urls = getSitemapUrls(production, getPreviewRoutes(ALL_ON));
    expect(urls).not.toContain('https://muzahidul.xyz/projects/');
    expect(urls).not.toContain('https://muzahidul.xyz/experience/');
    expect(urls).not.toContain('https://muzahidul.xyz/credentials/');
    expect(urls.join(' ')).not.toMatch(/demo-/);
    expect(urls).toContain('https://muzahidul.xyz/about/');
    expect(getSitemapUrls(production)).toHaveLength(8);
  });

  it('labels every sample record on each preview page and nothing in normal mode', async () => {
    const production = loadPortfolioFromDisk();
    const preview = buildPreviewPortfolio(ALL_ON, production);
    const container = await AstroContainer.create();

    const projectsHtml = await container.renderToString(ProjectsPageContent, {
      props: {
        portfolio: preview,
        basePath: '/',
        previewNotice: NOTICE,
        previewBadgeLabel: LABEL,
        sampleLabel: LABEL,
      },
    });
    expect(projectsHtml).toContain('data-sample-data-notice');
    expect(countLabels(projectsHtml)).toBe(getPublicProjects(preview).length);

    const experienceHtml = await container.renderToString(
      ExperiencePageContent,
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
    expect(experienceHtml).toContain('data-sample-data-notice');
    // One label per role plus the sample-derived stats sidebar.
    expect(countLabels(experienceHtml)).toBe(
      getPublicExperience(preview).length + 1,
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
      expect(html).toContain('Coming Soon');
      expect(html).not.toMatch(/data-sample-(?:label|data-notice)/);
    }
  });
});
