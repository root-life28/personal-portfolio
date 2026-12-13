import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Footer from '../../src/components/layout/Footer.astro';
import Header from '../../src/components/layout/Header.astro';
import {
  getPublicInterests,
  getPublicProfile,
  getPublicSocialLinks,
  getSiteConfig,
  getSupportedSocialLinks,
  isRouteActive,
  loadPortfolioFromDisk,
  PRIMARY_NAV_ITEMS,
  resolveSupportedSocialPlatform,
} from '../../src/lib/index.ts';

describe('navigation route matching (root and nested detail routes)', () => {
  it('matches exact root for Home and nested detail routes for sections', () => {
    expect(isRouteActive('/', '/')).toBe(true);
    expect(isRouteActive('/about/', '/')).toBe(false);

    expect(isRouteActive('/about/', '/about/')).toBe(true);
    expect(isRouteActive('/projects/telemetry-engine/', '/projects/')).toBe(
      true,
    );
    expect(isRouteActive('/research/explainable-ids/', '/research/')).toBe(
      true,
    );
    expect(isRouteActive('/publications/paper-2025/', '/publications/')).toBe(
      true,
    );
    expect(isRouteActive('/projects/', '/research/')).toBe(false);
  });

  it('respects GitHub Pages repository basePath prefixes', () => {
    const base = '/personal-portfolio/';
    expect(isRouteActive('/personal-portfolio/', '/', base)).toBe(true);
    expect(isRouteActive('/personal-portfolio/about/', '/', base)).toBe(false);
    expect(
      isRouteActive('/personal-portfolio/projects/demo/', '/projects/', base),
    ).toBe(true);
  });
});

describe('Header component', () => {
  it('renders MI monogram, owner name, all 8 routes, active nested route state, and zero JS/SVG', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Header, {
      props: {
        ownerName: 'Md Muzahidul Islam',
        currentPath: '/projects/example-case-study/',
        basePath: '/',
      },
    });

    expect(html).toContain('MI');
    expect(html).toContain('Md Muzahidul Islam');
    expect(html).toContain('site-header');
    expect(html).toContain('aria-label="Primary navigation"');
    expect(html).toContain('aria-label="Mobile navigation"');
    expect(html).toContain('aria-label="Toggle navigation menu"');

    for (const item of PRIMARY_NAV_ITEMS) {
      expect(html).toContain(item.label);
      expect(html).toContain(`href="${item.route}"`);
    }

    // Active state applies to /projects/ on both desktop and mobile nav when visiting nested detail route.
    const activeProjectLinks = html.match(
      /href="\/projects\/"[^>]*aria-current="page"/g,
    );
    expect(activeProjectLinks?.length).toBe(2);
    expect(html).not.toContain('href="/" aria-current="page"');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<svg');
  });
});

describe('Footer component', () => {
  it('renders 4 columns from validated production data without fabricating CV or social links', async () => {
    const portfolio = loadPortfolioFromDisk();
    const container = await AstroContainer.create();
    const html = await container.renderToString(Footer, {
      props: {
        profile: getPublicProfile(portfolio),
        site: getSiteConfig(portfolio),
        interests: getPublicInterests(portfolio),
        socialLinks: getPublicSocialLinks(portfolio),
        currentPath: '/about/',
        year: 2026,
      },
    });

    expect(html).toContain('Md Muzahidul Islam');
    expect(html).toContain('Explore');
    expect(html).toContain('Work');
    expect(html).toContain('Connect');
    expect(html).toContain('© 2026 Md Muzahidul Islam. All rights reserved.');
    expect(html).toContain('href="#top"');
    expect(html).toContain('aria-label="Back to top"');
    expect(html).toContain('href="/contact/"');

    // Verified social profiles render with official icons; unverified CV, email, and Blog stay omitted.
    expect(html).toContain('data-social-icon="github"');
    expect(html).toContain('data-social-icon="linkedin"');
    expect(html).toContain('data-social-icon="google-scholar"');
    expect(html).toContain('data-social-icon="contact"');
    expect(html).not.toContain('Download CV');
    expect(html).not.toContain('mailto:');
    expect(html).not.toContain('>Blog<');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<svg');
  });

  it('renders Download CV and verified social/email links only when supplied via validated data', async () => {
    const portfolio = loadPortfolioFromDisk();
    const container = await AstroContainer.create();
    const html = await container.renderToString(Footer, {
      props: {
        profile: {
          ...getPublicProfile(portfolio),
          headline: 'Software Engineer | Independent Researcher',
          publicEmail: 'contact@example.test',
          resumeAsset: 'cv/example-cv.pdf',
        },
        site: {
          ...getSiteConfig(portfolio),
          contactPreferences: { showEmail: true, showSocial: true },
        },
        interests: getPublicInterests(portfolio),
        socialLinks: [
          {
            id: 'social:github',
            slug: 'github',
            platform: 'GitHub',
            label: 'GitHub',
            url: 'https://github.com/root-life28',
            status: 'published',
            visibility: 'public',
            featured: false,
            verification: { state: 'confirmed', confirmedAt: '2026-12-13' },
          },
        ],
        currentPath: '/',
        year: 2026,
      },
    });

    expect(html).toContain('Download CV');
    expect(html).toContain('href="/cv/example-cv.pdf"');
    expect(html).toContain('href="https://github.com/root-life28"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('href="mailto:contact@example.test"');
    expect(html).toContain('data-social-icon="github"');
    expect(html).toContain('data-social-icon="email"');
    expect(html).toContain('data-social-icon="contact"');
    expect(html).not.toContain('>GH<');
  });

  it('supports only GitHub, LinkedIn, Google Scholar, Email, and Contact and strictly excludes ResearchGate and ORCID', async () => {
    expect(resolveSupportedSocialPlatform('GitHub')).toBe('github');
    expect(resolveSupportedSocialPlatform('LinkedIn')).toBe('linkedin');
    expect(resolveSupportedSocialPlatform('Google Scholar')).toBe(
      'google-scholar',
    );
    expect(resolveSupportedSocialPlatform('ResearchGate')).toBeUndefined();
    expect(resolveSupportedSocialPlatform('ORCID')).toBeUndefined();

    const portfolio = loadPortfolioFromDisk();
    const mixedLinks = [
      {
        id: 'social:github',
        slug: 'github',
        platform: 'GitHub',
        label: 'GitHub',
        url: 'https://github.com/root-life28',
        status: 'published' as const,
        visibility: 'public' as const,
        featured: false,
        verification: { state: 'confirmed' as const },
      },
      {
        id: 'social:linkedin',
        slug: 'linkedin',
        platform: 'LinkedIn',
        label: 'LinkedIn',
        url: 'https://linkedin.com/in/example',
        status: 'published' as const,
        visibility: 'public' as const,
        featured: false,
        verification: { state: 'confirmed' as const },
      },
      {
        id: 'social:scholar',
        slug: 'google-scholar',
        platform: 'Google Scholar',
        label: 'Google Scholar',
        url: 'https://scholar.google.com/citations?user=example',
        status: 'published' as const,
        visibility: 'public' as const,
        featured: false,
        verification: { state: 'confirmed' as const },
      },
      {
        id: 'social:rg',
        slug: 'researchgate',
        platform: 'ResearchGate',
        label: 'ResearchGate',
        url: 'https://www.researchgate.net/profile/example',
        status: 'published' as const,
        visibility: 'public' as const,
        featured: false,
        verification: { state: 'confirmed' as const },
      },
      {
        id: 'social:orcid',
        slug: 'orcid',
        platform: 'ORCID',
        label: 'ORCID',
        url: 'https://orcid.org/0000-0000-0000-0000',
        status: 'published' as const,
        visibility: 'public' as const,
        featured: false,
        verification: { state: 'confirmed' as const },
      },
    ];

    expect(getSupportedSocialLinks(mixedLinks).map((x) => x.platform)).toEqual([
      'github',
      'linkedin',
      'google-scholar',
    ]);

    const container = await AstroContainer.create();
    const headerHtml = await container.renderToString(Header, {
      props: {
        ownerName: 'Md Muzahidul Islam',
        currentPath: '/',
        basePath: '/',
        socialLinks: mixedLinks,
      },
    });
    expect(headerHtml).toContain('data-social-icon="github"');
    expect(headerHtml).toContain('data-social-icon="linkedin"');
    expect(headerHtml).toContain('data-social-icon="google-scholar"');
    expect(headerHtml).not.toContain('ResearchGate');
    expect(headerHtml).not.toContain('ORCID');

    const footerHtml = await container.renderToString(Footer, {
      props: {
        profile: getPublicProfile(portfolio),
        site: getSiteConfig(portfolio),
        interests: getPublicInterests(portfolio),
        socialLinks: mixedLinks,
        currentPath: '/',
        year: 2026,
      },
    });
    expect(footerHtml).toContain('data-social-icon="github"');
    expect(footerHtml).toContain('data-social-icon="linkedin"');
    expect(footerHtml).toContain('data-social-icon="google-scholar"');
    expect(footerHtml).toContain('data-social-icon="contact"');
    expect(footerHtml).not.toContain('ResearchGate');
    expect(footerHtml).not.toContain('ORCID');
    expect(footerHtml).not.toContain('<svg');
  });
});
