import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  assetUrl,
  canonicalAssetUrl,
  canonicalUrl,
  detailRoute,
  getPublicationMetrics,
  getPublicAwards,
  getPublicCertifications,
  getPublicDemonstratedSkills,
  getPublicDetailEntries,
  getPublicEducation,
  getPublicExperience,
  getPublicInterests,
  getPublicMemberships,
  getPublicProfile,
  getPublicProjects,
  getPublicPublicationsByRelevance,
  getPublicResearch,
  getPublicSocialLinks,
  getResearchOverview,
  getSiteConfig,
  getSkillsForResearch,
  internalRoute,
  loadPortfolioFromDisk,
  mailtoUrl,
  normalizeBasePath,
} from '../../src/lib/index.ts';

describe('base-aware URL helpers', () => {
  it('handles root custom-domain and repository project-path base URLs cleanly', () => {
    expect(normalizeBasePath('/')).toBe('/');
    expect(normalizeBasePath('/personal-portfolio')).toBe(
      '/personal-portfolio/',
    );

    expect(internalRoute('/', '/')).toBe('/');
    expect(internalRoute('/research', '/')).toBe('/research/');
    expect(internalRoute('/about/#education', '/')).toBe('/about/#education');

    expect(internalRoute('/', '/personal-portfolio/')).toBe(
      '/personal-portfolio/',
    );
    expect(internalRoute('/projects', '/personal-portfolio/')).toBe(
      '/personal-portfolio/projects/',
    );
    expect(
      detailRoute('projects', 'telemetry-engine', '/personal-portfolio/'),
    ).toBe('/personal-portfolio/projects/telemetry-engine/');

    expect(assetUrl('images/portrait.webp', '/')).toBe('/images/portrait.webp');
    expect(assetUrl('images/portrait.webp', '/personal-portfolio/')).toBe(
      '/personal-portfolio/images/portrait.webp',
    );
  });

  it('builds canonical HTTPS and mailto URLs and rejects unsafe inputs', () => {
    const portfolio = loadPortfolioFromDisk();
    const site = getSiteConfig(portfolio);

    expect(canonicalUrl('/research/', site)).toBe(
      'https://muzahidul.xyz/research/',
    );
    expect(canonicalAssetUrl('icons/og.png', site)).toBe(
      'https://muzahidul.xyz/icons/og.png',
    );
    expect(mailtoUrl('contact@example.test')).toBe(
      'mailto:contact@example.test',
    );

    expect(() => internalRoute('#')).toThrow();
    expect(() => internalRoute('javascript:alert(1)')).toThrow();
    expect(() => internalRoute('/projects/../secret')).toThrow();
    expect(() => assetUrl('../etc/passwd')).toThrow();
    expect(() => mailtoUrl('not-an-email')).toThrow();
  });
});

describe('production dataset integrity and build isolation', () => {
  it('validates the real src/data/ dataset with owner-confirmed facts and empty unavailable collections', () => {
    const portfolio = loadPortfolioFromDisk();

    expect(getPublicProfile(portfolio).name).toBe('Md Muzahidul Islam');
    expect(getSiteConfig(portfolio).canonicalOrigin).toBe(
      'https://muzahidul.xyz',
    );

    // Owner-prioritized cybersecurity research interests (category: "interest").
    const interests = getPublicInterests(portfolio);
    expect(interests.map((skill) => skill.label)).toEqual([
      'Explainable AI for Cybersecurity',
      'Machine Learning-Based Malware Detection',
      'Security Anomaly Detection in Cloud-Hosted Applications',
      'Cloud Security and Threat Detection',
      'Interpretable Machine Learning for Security Applications',
      'Security, Reliability, and Scalability of Cloud Systems',
    ]);
    expect(interests.every((skill) => skill.category === 'interest')).toBe(
      true,
    );

    // Demonstrated technical skills strictly separated from category: "interest".
    const demonstrated = getPublicDemonstratedSkills(portfolio);
    expect(demonstrated).toHaveLength(27);
    expect(demonstrated.every((skill) => skill.category !== 'interest')).toBe(
      true,
    );

    // Owner-confirmed social profiles (GitHub, LinkedIn, Google Scholar) and reverse-chronological Education records.
    expect(getPublicSocialLinks(portfolio).map((s) => s.url)).toEqual([
      'https://github.com/root-life28',
      'https://www.linkedin.com/in/muzahidul28/',
      'https://scholar.google.com/citations?user=tl-6nl0AAAAJ&hl=en',
    ]);
    const education = getPublicEducation(portfolio);
    expect(education.map((e) => e.id)).toEqual([
      'education:ms-mis-lamar',
      'education:bsc-cst-jiangxi-normal',
    ]);
    expect(education[0]?.endDate).toBeUndefined();
    expect(education[1]?.endDate).toBeUndefined();

    // Phase 5C: 3 research directions (stage: "interest") + validated research-overview singleton.
    const research = getPublicResearch(portfolio);
    expect(research.map((r) => r.id)).toEqual([
      'research:explainable-cloud-anomaly-detection',
      'research:ml-malware-detection',
      'research:adaptive-threat-detection',
    ]);
    expect(research.every((r) => r.stage === 'interest')).toBe(true);
    expect(
      getSkillsForResearch(
        portfolio,
        'research:explainable-cloud-anomaly-detection',
      ).length,
    ).toBeGreaterThanOrEqual(3);

    const researchOverview = getResearchOverview(portfolio);
    expect(researchOverview.interestsSection.areas).toHaveLength(4);
    expect(researchOverview.methodology.stages).toHaveLength(5);
    expect(researchOverview.architecture.inputs).toHaveLength(4);
    expect(researchOverview.architecture.pipelineSteps).toHaveLength(3);
    expect(researchOverview.architecture.outputs).toHaveLength(3);

    // Phase 5D: 11 verified publications + dated Google Scholar metrics snapshot.
    const publications = getPublicPublicationsByRelevance(portfolio);
    expect(publications).toHaveLength(10);
    expect(publications[0]?.id).toBe(
      'publication:memory-forensics-malware-awv-ecc-2025',
    );
    expect(publications[0]?.featured).toBe(true);
    expect(publications.filter((p) => Boolean(p.doi))).toHaveLength(8);
    expect(
      publications.filter((p) => p.citationCount !== undefined),
    ).toHaveLength(8);
    expect(
      publications.filter((p) => p.citationCount === undefined),
    ).toHaveLength(2);

    const metrics = getPublicationMetrics(portfolio);
    expect(metrics.publicationCount).toBe(11);
    expect(metrics.citationCount).toBe(180);
    expect(metrics.hIndex).toBe(5);
    expect(metrics.i10Index).toBe(5);
    expect(metrics.snapshotDate).toBe('2026-12-13');

    // Phase 6C: two owner-supplied employment records, newest first.
    expect(getPublicExperience(portfolio).map((e) => e.organization)).toEqual([
      'eMedia Germany oHG',
      'MommyKidz',
    ]);

    // Six real projects, each with a narrative-backed detail route.
    expect(getPublicProjects(portfolio)).toHaveLength(6);
    expect(getPublicDetailEntries(portfolio, 'projects')).toHaveLength(6);

    // Phase 6D: real credentials and affiliations; awards are still to come.
    expect(getPublicCertifications(portfolio)).toHaveLength(7);
    expect(getPublicMemberships(portfolio)).toHaveLength(3);
    expect(getPublicAwards(portfolio)).toEqual([]);
    expect(getPublicDetailEntries(portfolio, 'research')).toEqual([]);
    expect(getPublicDetailEntries(portfolio, 'publications')).toEqual([]);
  });

  it('never leaks synthetic fixture content or unpublished markers into built dist/ output and enforces JS budget', () => {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (!fs.existsSync(distDir)) return;

    const stack = [distDir];
    const emittedFiles: string[] = [];
    while (stack.length > 0) {
      const current = stack.pop()!;
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else emittedFiles.push(full);
      }
    }

    expect(emittedFiles.length).toBeGreaterThan(0);
    let jsFiles = 0;
    let totalJsGzip = 0;
    for (const file of emittedFiles) {
      if (file.endsWith('.js')) {
        jsFiles++;
        totalJsGzip += zlib.gzipSync(fs.readFileSync(file), {
          level: 9,
        }).length;
      }
      if (
        file.endsWith('.html') ||
        file.endsWith('.css') ||
        file.endsWith('.js')
      ) {
        const content = fs.readFileSync(file, 'utf8');
        expect(content).not.toMatch(/SYNTHETIC_FIXTURE/);
        expect(content).not.toMatch(/draft-secret/);
        expect(content).not.toMatch(/unlisted-internal/);
        expect(content).not.toMatch(/\bEB-2\b|\bNIW\b|\bUSCIS\b/i);
      }
    }
    // Only lightweight progressive enhancement JS (theme toggle + hero Canvas + page filters) is permitted.
    expect(jsFiles).toBeLessThanOrEqual(6);
    expect(totalJsGzip).toBeLessThanOrEqual(10_000);
  });
});
