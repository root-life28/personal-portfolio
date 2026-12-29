import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import AboutHero from '../../src/components/about/AboutHero.astro';
import AboutInfoGrid from '../../src/components/about/AboutInfoGrid.astro';
import ProfessionalPillars from '../../src/components/about/ProfessionalPillars.astro';
import {
  getPublicDemonstratedSkills,
  getPublicEducation,
  getPublicInterests,
  getPublicProfile,
  loadPortfolioFromDisk,
} from '../../src/lib/index.ts';

describe('About page components (data-driven rendering and content integrity)', () => {
  it('renders the three professional focus pillars without SVG or client scripts', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ProfessionalPillars, {
      props: { pillars: loadPortfolioFromDisk().dataset.profile.pillars },
    });

    expect(html).toContain('Engineering');
    expect(html).toContain('Secure and scalable systems.');
    expect(html).toContain('Research');
    expect(html).toContain('Applied and reproducible methods.');
    expect(html).toContain('Impact');
    expect(html).toContain('Security, reliability and performance.');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<script');
  });

  it('renders AboutHero with confirmed multi-paragraph biography and the owner portrait, or a placeholder without one', async () => {
    const portfolio = loadPortfolioFromDisk();
    const container = await AstroContainer.create();
    const html = await container.renderToString(AboutHero, {
      props: {
        profile: getPublicProfile(portfolio),
        basePath: '/',
      },
    });

    expect(html).toContain('About Me');
    expect(html).toContain('A Software Engineer and');
    expect(html).toContain('Researcher');
    expect(html).toContain(
      'I am a software engineer and independent researcher focused on artificial intelligence, cybersecurity, and cloud computing.',
    );
    expect(html).toContain(
      'developing explainable machine learning methods for detecting security anomalies in cloud-hosted applications',
    );
    expect(html).toContain(
      'bridge academic research and software engineering through secure, scalable, and reproducible technical solutions.',
    );
    expect(html).toContain(
      'alt="Md Muzahidul Islam wearing graduation regalia at Lamar University."',
    );
    expect(html).toContain('Lamar University · Graduation 2026');
    expect(html).not.toContain('Portrait photograph pending');

    const withoutPortrait = {
      ...getPublicProfile(portfolio),
      portrait: undefined,
    };
    const fallback = await container.renderToString(AboutHero, {
      props: { profile: withoutPortrait, basePath: '/' },
    });
    expect(fallback).toContain('Portrait photograph pending');
    expect(html).not.toMatch(/\bEB-2\b|\bNIW\b|\bUSCIS\b/i);
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<script');
  });

  it('fails visibly when a configured portrait cannot be bundled', async () => {
    const profile = {
      ...loadPortfolioFromDisk().dataset.profile,
      portrait: {
        src: 'images/missing-portrait.png',
        alt: 'Synthetic missing portrait',
      },
    };
    const container = await AstroContainer.create();
    await expect(
      container.renderToString(AboutHero, { props: { profile } }),
    ).rejects.toThrow(/portrait.src: cannot bundle/);
  });

  it('renders populated production Education, categorized Technical Expertise, and Research Interests cleanly without empty-state messages', async () => {
    const portfolio = loadPortfolioFromDisk();
    const container = await AstroContainer.create();
    const interests = getPublicInterests(portfolio);
    const html = await container.renderToString(AboutInfoGrid, {
      props: {
        education: getPublicEducation(portfolio),
        // Even if interest records are accidentally passed, AboutInfoGrid keeps them out of Technical Expertise.
        demonstratedSkills: [
          ...getPublicDemonstratedSkills(portfolio),
          ...interests,
        ],
        interests,
      },
    });

    // Education in reverse chronological order
    const msIndex = html.indexOf(
      'Master of Science in Management Information Systems',
    );
    const bscIndex = html.indexOf(
      'Bachelor of Science in Computing Science and Technology',
    );
    expect(msIndex).toBeGreaterThan(-1);
    expect(bscIndex).toBeGreaterThan(msIndex);
    expect(html).toContain('Lamar University, Beaumont, Texas, USA');
    expect(html).not.toContain('Dec 11, 2026');
    expect(html).toContain('Jiangxi Normal University, Nanchang, China');
    expect(html).toContain('Completed');

    // Six technical skill categories
    expect(html).toContain('Programming Languages');
    expect(html).toContain('Software Engineering');
    expect(html).toContain('Artificial Intelligence');
    expect(html).toContain('Cybersecurity');
    expect(html).toContain('Cloud &amp; Infrastructure');
    expect(html).toContain('Database Technologies');
    expect(html).toContain('AWS (EC2, S3, Lambda, RDS)');
    expect(html).toContain('MongoDB');

    // Ongoing research interests framing
    expect(html).toContain('Ongoing research focus areas');
    expect(html).toContain('Explainable AI for Cybersecurity');
    expect(html).toContain(
      'Security, Reliability, and Scalability of Cloud Systems',
    );

    // No empty-state messages when populated
    expect(html).not.toContain('Academic records are not yet published');
    expect(html).not.toContain(
      'Demonstrated technical skills will appear here',
    );
    expect(html).not.toContain('<svg');
  });

  it('renders factual empty states gracefully when collections are empty and excludes interests from Technical Expertise', async () => {
    const portfolio = loadPortfolioFromDisk();
    const container = await AstroContainer.create();
    const interests = getPublicInterests(portfolio);
    const html = await container.renderToString(AboutInfoGrid, {
      props: {
        education: [],
        demonstratedSkills: interests,
        interests: [],
      },
    });

    expect(html).toContain('Academic records are not yet published');
    expect(html).toContain(
      'Demonstrated technical skills will appear here once verified skill records are confirmed',
    );
    expect(html).toContain(
      'No stated research interests are currently published',
    );
    expect(html).not.toContain('<svg');
  });

  it('renders populated synthetic Education timeline and Technical Expertise while excluding non-public records', async () => {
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
    const html = await container.renderToString(AboutInfoGrid, {
      props: {
        education: getPublicEducation(portfolio),
        demonstratedSkills: getPublicDemonstratedSkills(portfolio),
        interests: getPublicInterests(portfolio),
      },
    });

    expect(html).toContain('M.S. in Computer Science');
    expect(html).toContain(
      'SYNTHETIC_FIXTURE State University, Fixture City, USA',
    );
    expect(html).toContain('May 2024');
    expect(html).toContain('TypeScript');
    expect(html).toContain('Distributed Tracing');
    expect(html).toContain('Zero Trust Architecture');
    expect(html).not.toContain('Unlisted Internal Tool');
    expect(html).not.toContain('Archived Legacy Tool');
    expect(html).not.toContain('<svg');
  });
});
