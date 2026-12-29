import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import FocusAreasStrip from '../../src/components/home/FocusAreasStrip.astro';
import HeroSection from '../../src/components/home/HeroSection.astro';
import InfoCardGrid from '../../src/components/home/InfoCardGrid.astro';
import {
  getPublicAwards,
  getPublicCertifications,
  getPublicEducation,
  getPublicExperience,
  getPublicInterests,
  getPublicMemberships,
  getPublicProfile,
  getPublicProjects,
  getPublicPublications,
  getPublicSocialLinks,
  getSiteConfig,
  loadPortfolioFromDisk,
} from '../../src/lib/index.ts';
import {
  evaluateWaveHeight,
  HERO_WAVE_GRID,
  projectWavePoint,
} from '../../src/lib/wave-geometry.ts';

describe('3D dotted-wave geometry math', () => {
  it('evaluates non-negative elevations with twin peaks and finite projections', () => {
    const leftPeak = evaluateWaveHeight(-0.22, 0.56, 0);
    const rightPeak = evaluateWaveHeight(0.32, 0.42, 0);
    const edgePoint = evaluateWaveHeight(1.0, 0.0, 0);

    expect(leftPeak).toBeGreaterThan(0.6);
    expect(rightPeak).toBeGreaterThan(0.4);
    expect(edgePoint).toBeLessThan(0.15);

    const dot = projectWavePoint(40, 20, 960, 540, 0.5, HERO_WAVE_GRID);
    expect(Number.isFinite(dot.x)).toBe(true);
    expect(Number.isFinite(dot.y)).toBe(true);
    expect(dot.radius).toBeGreaterThan(0);
    expect(dot.alpha).toBeGreaterThanOrEqual(0);
    expect(dot.alpha).toBeLessThanOrEqual(1);
  });
});

describe('Homepage components (data-driven rendering and zero fabrication)', () => {
  it('renders HeroSection with official GitHub brand icon instead of GH text placeholder', async () => {
    const portfolio = loadPortfolioFromDisk();
    const githubLink = getPublicSocialLinks(portfolio).find(
      (item) => item.platform.toLowerCase() === 'github',
    );
    const container = await AstroContainer.create();
    const html = await container.renderToString(HeroSection, {
      props: {
        profile: getPublicProfile(portfolio),
        site: getSiteConfig(portfolio),
        githubLink,
      },
    });

    expect(html).toContain('data-social-icon="github"');
    expect(html).not.toContain('>GH<');
    expect(html).not.toContain('<svg');
  });

  it('renders all 4 focus areas without SVG assets or client scripts', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FocusAreasStrip, {
      props: { areas: loadPortfolioFromDisk().dataset.profile.focusAreas },
    });

    expect(html).toContain('AI for Security');
    expect(html).toContain('Cloud Computing');
    expect(html).toContain('Explainable AI');
    expect(html).toContain('System Performance');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<script');
  });

  it('renders factual empty states for unavailable production collections in InfoCardGrid', async () => {
    const portfolio = loadPortfolioFromDisk();
    const container = await AstroContainer.create();
    const html = await container.renderToString(InfoCardGrid, {
      props: {
        profile: getPublicProfile(portfolio),
        interests: getPublicInterests(portfolio),
        publications: getPublicPublications(portfolio),
        projects: getPublicProjects(portfolio),
        experience: getPublicExperience(portfolio),
        education: getPublicEducation(portfolio),
        certifications: getPublicCertifications(portfolio),
        awards: getPublicAwards(portfolio),
        memberships: getPublicMemberships(portfolio),
        basePath: '/',
      },
    });

    expect(html).toContain('Profile');
    expect(html).toContain('Research Interests');
    expect(html).toContain('Selected Publications');
    expect(html).toContain('Engineering Projects');
    expect(html).toContain('Professional Experience');
    expect(html).toContain('Credentials');
    expect(html).toContain('Explainable AI for Cybersecurity');
    expect(html).toContain(
      'A Novel Approach to Malware Detection in Memory Forensics',
    );
    expect(html).toContain('Malware Detection Across Unseen Families');
    expect(html).toContain('Research Prototype');
    expect(html).toContain('View All 6 Projects');
    expect(html).not.toContain('No public project entries published yet');
    expect(html).toContain('eMedia Germany oHG');
    expect(html).toContain('MommyKidz');
    expect(html).not.toContain('No public employment history published yet');
    expect(html).toContain(
      'Master of Science in Management Information Systems — Lamar University',
    );
    expect(html).toContain(
      'Google Cybersecurity — Professional Certificate, Google',
    );
    expect(html).toContain(
      'Data Structures and Algorithms — Specialization, UC San Diego',
    );
    expect(html).not.toContain('<svg');
  });

  it('renders populated cards automatically from validated synthetic records without component edits', async () => {
    const fixtureRoot = path.resolve(
      process.cwd(),
      'tests/fixtures/synthetic-portfolio',
    );
    const portfolio = loadPortfolioFromDisk({
      dataDir: path.join(fixtureRoot, 'data'),
      contentDir: path.join(fixtureRoot, 'content'),
      assetRoot: path.join(fixtureRoot, 'assets'),
      forbidFixtureMarkers: false,
    });
    const container = await AstroContainer.create();
    const html = await container.renderToString(InfoCardGrid, {
      props: {
        profile: getPublicProfile(portfolio),
        interests: getPublicInterests(portfolio),
        publications: getPublicPublications(portfolio),
        projects: getPublicProjects(portfolio),
        experience: getPublicExperience(portfolio),
        education: getPublicEducation(portfolio),
        certifications: getPublicCertifications(portfolio),
        awards: getPublicAwards(portfolio),
        memberships: getPublicMemberships(portfolio),
        basePath: '/',
      },
    });

    expect(html).toContain('Faithful Explanations in Network Telemetry');
    expect(html).toContain('Telemetry Engine');
    expect(html).toContain('Senior Systems Engineer');
    expect(html).toContain('M.S. in Computer Science');
    // Draft and archived records must never appear.
    expect(html).not.toContain('Draft Manuscript');
    expect(html).not.toContain('Draft Project');
    expect(html).not.toContain('Old Corp');
  });
});
