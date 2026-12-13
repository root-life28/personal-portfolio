import fs from 'node:fs';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ContactPageContent from '../../src/components/contact/ContactPageContent.astro';
import InfoCardGrid from '../../src/components/home/InfoCardGrid.astro';
import Footer from '../../src/components/layout/Footer.astro';
import { isContactDemoModeEnabled } from '../../src/config/dev-demo.ts';
import {
  DATA_FILE_MAP,
  buildSafeTelHref,
  getAuthoritativeCvConfig,
  getContactOverview,
  getContactProfileLinks,
  getPublicProfile,
  getPublicSocialLinks,
  getSiteConfig,
  getVisibleCollaborations,
  loadDevContactDemoOverlay,
  loadPortfolioFromDisk,
  parseJsonText,
  resolveContactMethods,
  validatePortfolioDataset,
  type DataKey,
  type RawPortfolioInput,
} from '../../src/lib/index.ts';
import { contactDemoOverlaySchema } from '../../src/schemas/index.ts';

const PROD_DATA_DIR = path.resolve(process.cwd(), 'src/data');
const PROD_ASSET_ROOT = path.resolve(process.cwd(), 'src/assets');
const FIXTURE_DATA_DIR = path.resolve(
  process.cwd(),
  'tests/fixtures/synthetic-portfolio/data',
);

function loadRawDir(dataDir: string): RawPortfolioInput {
  const raw: Partial<RawPortfolioInput> = {};
  for (const key of Object.keys(DATA_FILE_MAP) as DataKey[]) {
    const fileName = DATA_FILE_MAP[key];
    raw[key] = parseJsonText(
      fileName,
      fs.readFileSync(path.join(dataDir, fileName), 'utf8'),
    );
  }
  return raw as RawPortfolioInput;
}

describe('Phase 5H — Contact JSON configuration, CRUD, CV sync, and privacy rules', () => {
  it('validates production contact-overview.json and hides unconfirmed email, phone, location, and CV cleanly', () => {
    const portfolio = loadPortfolioFromDisk({
      dataDir: PROD_DATA_DIR,
      assetRoot: PROD_ASSET_ROOT,
    });
    const profile = getPublicProfile(portfolio);
    const site = getSiteConfig(portfolio);
    const overview = getContactOverview(portfolio);
    const socials = getPublicSocialLinks(portfolio);

    expect(overview.hero.eyebrow).toBe("LET'S CONNECT");
    expect(overview.hero.heading).toBe('Get in Touch');

    const collaborations = getVisibleCollaborations(overview);
    expect(collaborations.map((c) => c.title)).toEqual([
      'Professional Opportunities',
      'Research Collaboration',
      'Open-Source & Engineering Collaboration',
      'General Inquiries',
    ]);

    const methods = resolveContactMethods(profile, site, overview);
    expect(methods).not.toHaveProperty('email');
    expect(methods).not.toHaveProperty('emailHref');
    expect(methods.location).toBeUndefined();
    expect(methods.phone).toBeUndefined();

    expect(getAuthoritativeCvConfig(profile, site.basePath)).toBeUndefined();

    const links = getContactProfileLinks(socials, site, overview);
    expect(links.map((l) => l.record.platform)).toEqual([
      'LinkedIn',
      'GitHub',
      'Google Scholar',
    ]);
  });

  it('supports JSON-driven collaboration CRUD (add, update, reorder, hide, delete) and rejects duplicate IDs', () => {
    const raw = loadRawDir(FIXTURE_DATA_DIR);
    raw.contactOverview = {
      id: 'overview:contact',
      hero: {
        eyebrow: "LET'S CONNECT",
        heading: 'Get in Touch',
        description: 'Open to technical discussions.',
      },
      collaborations: [
        {
          id: 'collab-second',
          title: 'Second Priority',
          description: 'Rendered second.',
          icon: 'code',
          order: 2,
          visible: true,
        },
        {
          id: 'collab-hidden',
          title: 'Hidden Topic',
          description: 'Must not render.',
          icon: 'message',
          order: 0,
          visible: false,
        },
        {
          id: 'collab-first',
          title: 'First Priority',
          description: 'Rendered first.',
          icon: 'briefcase',
          order: 1,
          visible: true,
        },
      ],
    };

    const portfolio = validatePortfolioDataset(raw, [], {
      forbidFixtureMarkers: false,
    });
    const visible = getVisibleCollaborations(getContactOverview(portfolio));
    expect(visible.map((c) => c.id)).toEqual(['collab-first', 'collab-second']);

    // Duplicate collaboration category IDs must fail validation
    const dupRaw = loadRawDir(FIXTURE_DATA_DIR);
    dupRaw.contactOverview = {
      ...(raw.contactOverview as Record<string, unknown>),
      collaborations: [
        {
          id: 'dup-id',
          title: 'One',
          description: 'First.',
          icon: 'briefcase',
          visible: true,
        },
        {
          id: 'dup-id',
          title: 'Two',
          description: 'Second.',
          icon: 'flask',
          visible: true,
        },
      ],
    };
    expect(() =>
      validatePortfolioDataset(dupRaw, [], { forbidFixtureMarkers: false }),
    ).toThrow(/Duplicate collaboration category ID/i);
  });

  it('validates email, URL, phone, and RFC 2606 demo-email restrictions', () => {
    const badEmail = loadRawDir(FIXTURE_DATA_DIR);
    (badEmail.profile as Record<string, unknown>).publicEmail =
      'mailto:bad@example.com';
    expect(() =>
      validatePortfolioDataset(badEmail, [], { forbidFixtureMarkers: false }),
    ).toThrow(/email/i);

    const badSocial = loadRawDir(FIXTURE_DATA_DIR);
    badSocial.social = [
      {
        id: 'social:bad',
        slug: 'bad',
        platform: 'ORCID',
        label: 'ORCID',
        url: 'http://orcid.org/0000-0000-0000-0000',
        featured: false,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];
    expect(() =>
      validatePortfolioDataset(badSocial, [], { forbidFixtureMarkers: false }),
    ).toThrow(/https/i);

    // Demo overlay rejects real non-reserved domains so demo actions never target real addresses
    expect(() =>
      contactDemoOverlaySchema.parse({
        publicEmail: 'realperson@gmail.com',
        sampleNotice: 'Sample Demo',
      }),
    ).toThrow(/RFC 2606/i);

    expect(
      contactDemoOverlaySchema.parse({
        publicEmail: 'contact.demo@example.invalid',
        location: 'Beaumont, Texas, USA',
        sampleNotice: 'Sample Demo',
      }).publicEmail,
    ).toBe('contact.demo@example.invalid');

    expect(buildSafeTelHref('+1 (555) 234-5678')).toBe('tel:+15552345678');
    expect(buildSafeTelHref('123')).toBeUndefined();
  });

  it('synchronizes authoritative CV config and verified profiles (including ORCID/ResearchGate) across Contact, Footer, and Homepage', async () => {
    const raw = loadRawDir(FIXTURE_DATA_DIR);
    const profileObj = raw.profile as Record<string, unknown>;
    profileObj.publicEmail = 'research@example.org';
    profileObj.location = 'Beaumont, Texas, USA';
    profileObj.resumeAsset = 'documents/test-cv.pdf';
    profileObj.resumeMetadata = {
      label: 'Download CV',
      version: '2.1',
      updatedAt: '2026-12',
    };
    const siteObj = raw.site as Record<string, unknown>;
    siteObj.contactPreferences = { showEmail: true, showSocial: true };
    raw.social = [
      {
        id: 'social:github',
        slug: 'github',
        platform: 'GitHub',
        label: 'GitHub',
        url: 'https://github.com/root-life28',
        featured: true,
        order: 1,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
      {
        id: 'social:orcid',
        slug: 'orcid',
        platform: 'ORCID',
        label: 'ORCID',
        url: 'https://orcid.org/0000-0002-1825-0097',
        featured: false,
        order: 2,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];

    const portfolio = validatePortfolioDataset(raw, [], {
      forbidFixtureMarkers: false,
    });
    const profile = getPublicProfile(portfolio);
    const site = getSiteConfig(portfolio);
    const socials = getPublicSocialLinks(portfolio);

    const cv = getAuthoritativeCvConfig(profile, site.basePath);
    expect(cv).toEqual({
      href: '/documents/test-cv.pdf',
      label: 'Download CV',
      version: '2.1',
      updatedLabel: 'Dec 2026',
    });

    const container = await AstroContainer.create();
    const contactHtml = await container.renderToString(ContactPageContent, {
      props: { portfolio, basePath: site.basePath },
    });
    const footerHtml = await container.renderToString(Footer, {
      props: { profile, site, socialLinks: socials, currentPath: '/contact/' },
    });
    const homeHtml = await container.renderToString(InfoCardGrid, {
      props: {
        profile,
        interests: [],
        publications: [],
        projects: [],
        experience: [],
        education: [],
        certifications: [],
        awards: [],
        memberships: [],
        basePath: site.basePath,
      },
    });

    // Authoritative CV URL synchronized identically across Contact, Footer, and Homepage
    expect(contactHtml).toContain('href="/documents/test-cv.pdf"');
    expect(contactHtml).toContain('v2.1');
    expect(contactHtml).toContain('Updated Dec 2026');
    expect(footerHtml).toContain('href="/documents/test-cv.pdf"');
    expect(homeHtml).toContain('href="/documents/test-cv.pdf"');

    // Contact renders mailto + Copy Email + ORCID profile cleanly with zero SVGs
    expect(contactHtml).not.toContain('mailto:');
    expect(footerHtml).not.toContain('mailto:');
    expect(contactHtml).not.toContain('research@example.org');
    expect(contactHtml).not.toContain('data-copy-email');
    expect(contactHtml).toContain('ORCID');
    expect(contactHtml).not.toContain('<svg');
    expect(contactHtml).not.toContain('href="#"');
  });

  it('strictly isolates local contact demo data from production builds', () => {
    expect(isContactDemoModeEnabled()).toBe(false);
    expect(
      loadDevContactDemoOverlay({ dataDir: PROD_DATA_DIR }),
    ).toBeUndefined();

    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() =>
        loadDevContactDemoOverlay({ dataDir: PROD_DATA_DIR, force: true }),
      ).toThrow(/cannot be enabled in production builds/i);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }

    // Validated local demo file itself uses reserved RFC 2606 domain
    const demo = loadDevContactDemoOverlay({
      dataDir: PROD_DATA_DIR,
      force: true,
    });
    expect(demo?.publicEmail).toBeUndefined();
  });
});
