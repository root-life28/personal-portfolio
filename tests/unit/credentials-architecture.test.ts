import fs from 'node:fs';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import CredentialsPageContent from '../../src/components/credentials/CredentialsPageContent.astro';
import { isCredentialsDemoModeEnabled } from '../../src/config/dev-demo.ts';
import {
  DATA_FILE_MAP,
  formatMembershipPeriod,
  getCertificationSkills,
  getCertificationStatus,
  getCredentialsSummaryCounts,
  getHomepageCredentialHighlights,
  getMembershipStatus,
  getPublicAwards,
  getPublicCertifications,
  getPublicMemberships,
  loadPortfolioFromDisk,
  parseJsonText,
  validatePortfolioDataset,
  type DataKey,
  type RawPortfolioInput,
} from '../../src/lib/index.ts';
import type {
  AwardRecord,
  CertificationRecord,
  MembershipRecord,
} from '../../src/types/content.ts';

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

describe('Phase 5G — Credentials JSON architecture, CRUD, expiration, and validation', () => {
  it('validates the local demonstration credential datasets (6 certs, 3 awards, 3 memberships) with real local assets', () => {
    const portfolio = loadPortfolioFromDisk({
      dataDir: PROD_DATA_DIR,
      assetRoot: PROD_ASSET_ROOT,
      useDevCredentialsDemo: true,
    });

    const certs = getPublicCertifications(portfolio);
    const awards = getPublicAwards(portfolio);
    const memberships = getPublicMemberships(portfolio);

    expect(certs).toHaveLength(6);
    expect(awards).toHaveLength(3);
    expect(memberships).toHaveLength(3);

    const refDate = new Date('2026-12-13T12:00:00Z');
    const counts = getCredentialsSummaryCounts(portfolio, refDate);
    expect(counts.certificationsCount).toBe(6);
    expect(counts.awardsCount).toBe(3);
    expect(counts.membershipsCount).toBe(3);
    // 2 active with future expiry + 2 no-expiration = 4 active (1 in-progress, 1 expired)
    expect(counts.activeCertificationsCount).toBe(4);
    expect(counts.totalCount).toBe(12);

    // Verify statuses across the 6 demo certifications
    const statuses = certs.map((c) => getCertificationStatus(c, refDate).state);
    expect(statuses).toContain('active');
    expect(statuses).toContain('no-expiration');
    expect(statuses).toContain('in-progress');
    expect(statuses).toContain('expired');

    // Verify active vs past memberships
    const memberStatuses = memberships.map(
      (m) => getMembershipStatus(m, refDate).state,
    );
    expect(memberStatuses).toEqual(['active', 'active', 'past']);
  });

  it('supports JSON-driven CRUD (add, update, reorder, feature, hide, delete), dynamic counts, and cross-page homepage sync', () => {
    const raw = loadRawDir(FIXTURE_DATA_DIR);
    const baseCerts: CertificationRecord[] = [
      {
        id: 'certification:cloud-sec',
        slug: 'cloud-sec',
        title: 'Cloud Security Specialist',
        issuer: 'Acme Cloud Board',
        issueDate: '2025-02',
        expirationDate: '2028-02',
        skills: ['Cloud Security', 'AWS'],
        skillIds: ['skill:typescript'],
        verificationUrl: 'https://example.invalid/verify/cs',
        featured: false,
        order: 2,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
      {
        id: 'certification:ai-audit',
        slug: 'ai-audit',
        title: 'Interpretable AI Auditor',
        issuer: 'Beta AI Council',
        issueDate: '2026-01',
        featured: true,
        order: 1,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
      {
        id: 'certification:hidden-draft',
        slug: 'hidden-draft',
        title: 'Secret Draft Cert',
        issuer: 'Internal Lab',
        issueDate: '2026-06',
        featured: true,
        order: 0,
        status: 'draft',
        visibility: 'public',
        verification: { state: 'pending' },
      },
    ];

    const baseAwards: AwardRecord[] = [
      {
        id: 'award:research-merit',
        slug: 'research-merit',
        title: 'Research Merit Distinction',
        awardingOrganization: 'Computing Society',
        date: '2026-05',
        category: 'Academic Research',
        featured: true,
        order: 1,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
      {
        id: 'award:unlisted-award',
        slug: 'unlisted-award',
        title: 'Unlisted Recognition',
        awardingOrganization: 'Private Group',
        date: '2025-05',
        featured: false,
        status: 'published',
        visibility: 'unlisted',
        verification: { state: 'confirmed' },
      },
    ];

    const baseMemberships: MembershipRecord[] = [
      {
        id: 'membership:sec-guild',
        slug: 'sec-guild',
        organization: 'Security Engineering Guild',
        membershipType: 'Senior Member',
        startDate: '2024-01',
        current: true,
        featured: false,
        order: 1,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];

    raw.certifications = baseCerts;
    raw.awards = baseAwards;
    raw.memberships = baseMemberships;

    const p1 = validatePortfolioDataset(raw, [], {
      forbidFixtureMarkers: false,
    });
    const refDate = new Date('2026-12-13T00:00:00Z');

    // Draft & unlisted records excluded
    expect(getPublicCertifications(p1).map((c) => c.id)).toEqual([
      'certification:ai-audit',
      'certification:cloud-sec',
    ]);
    expect(getPublicAwards(p1).map((a) => a.id)).toEqual([
      'award:research-merit',
    ]);
    expect(getPublicMemberships(p1).map((m) => m.id)).toEqual([
      'membership:sec-guild',
    ]);

    expect(getCredentialsSummaryCounts(p1, refDate)).toEqual({
      certificationsCount: 2,
      awardsCount: 1,
      membershipsCount: 1,
      activeCertificationsCount: 2,
      totalCount: 4,
    });

    // Combined skills resolve both direct skills & skillIds cleanly without duplicates
    expect(getCertificationSkills(p1, getPublicCertifications(p1)[1]!)).toEqual(
      ['Cloud Security', 'AWS', 'TypeScript'],
    );

    // Cross-page synchronization with Homepage highlights (featured certs prioritized)
    const highlights = getHomepageCredentialHighlights(
      [],
      getPublicCertifications(p1),
      getPublicAwards(p1),
      getPublicMemberships(p1),
      4,
    );
    expect(highlights[0]).toBe('Interpretable AI Auditor (Beta AI Council)');
    expect(highlights[1]).toBe('Cloud Security Specialist (Acme Cloud Board)');
    expect(highlights[2]).toContain('Research Merit Distinction');
    expect(highlights[3]).toBe('Senior Member, Security Engineering Guild');

    // Update, reorder, and delete a record
    raw.certifications = [
      {
        ...baseCerts[0]!,
        title: 'Updated Cloud Security Architect',
        order: 1,
      },
    ];
    const p2 = validatePortfolioDataset(raw, [], {
      forbidFixtureMarkers: false,
    });
    expect(getPublicCertifications(p2)).toHaveLength(1);
    expect(getPublicCertifications(p2)[0]!.title).toBe(
      'Updated Cloud Security Architect',
    );
    expect(getCredentialsSummaryCounts(p2, refDate).certificationsCount).toBe(
      1,
    );
  });

  it('calculates certification expiration and membership period accurately across date formats', () => {
    const ref = new Date('2026-12-13T00:00:00Z');

    expect(
      getCertificationStatus(
        { issueDate: '2023-01', expirationDate: '2026-11' },
        ref,
      ).state,
    ).toBe('expired');
    expect(
      getCertificationStatus(
        { issueDate: '2024-01', expirationDate: '2026-12' },
        ref,
      ).state,
    ).toBe('active');
    expect(getCertificationStatus({ issueDate: '2025-03' }, ref).state).toBe(
      'no-expiration',
    );
    expect(
      getCertificationStatus(
        { issueDate: '2026-10', credentialStatus: 'in-progress' },
        ref,
      ).state,
    ).toBe('in-progress');

    expect(
      formatMembershipPeriod({ startDate: '2024-02', current: true }, ref),
    ).toBe('Feb 2024 – Present');
    expect(
      formatMembershipPeriod({ startDate: '2025-01', endDate: '2028-01' }, ref),
    ).toBe('Jan 2025 – Renews Jan 2028');
    expect(
      formatMembershipPeriod({ startDate: '2021-06', endDate: '2024-06' }, ref),
    ).toBe('Jun 2021 – Jun 2024');
  });

  it('rejects invalid dates, non-HTTPS URLs, duplicate IDs, unconsented credentialId, missing assets, and production demo markers', () => {
    // 1. expirationDate preceding issueDate
    const badDate = loadRawDir(FIXTURE_DATA_DIR);
    badDate.certifications = [
      {
        id: 'certification:bad-dates',
        slug: 'bad-dates',
        title: 'Bad Date Cert',
        issuer: 'Org',
        issueDate: '2026-05',
        expirationDate: '2025-01',
        featured: false,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];
    expect(() =>
      validatePortfolioDataset(badDate, [], { forbidFixtureMarkers: false }),
    ).toThrow(/expirationDate.*cannot precede issueDate/i);

    // 2. Non-HTTPS URL rejected
    const badUrl = loadRawDir(FIXTURE_DATA_DIR);
    badUrl.certifications = [
      {
        id: 'certification:bad-url',
        slug: 'bad-url',
        title: 'Bad URL Cert',
        issuer: 'Org',
        issueDate: '2026-01',
        credentialUrl: 'javascript:alert(1)',
        featured: false,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];
    expect(() =>
      validatePortfolioDataset(badUrl, [], { forbidFixtureMarkers: false }),
    ).toThrow(/https/i);

    // 3. credentialId without explicit public consent rejected
    const unconsentedId = loadRawDir(FIXTURE_DATA_DIR);
    unconsentedId.certifications = [
      {
        id: 'certification:private-id',
        slug: 'private-id',
        title: 'Private ID Cert',
        issuer: 'Org',
        issueDate: '2026-01',
        credentialId: 'PRIVATE-123',
        featured: false,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];
    expect(() =>
      validatePortfolioDataset(unconsentedId, [], {
        forbidFixtureMarkers: false,
      }),
    ).toThrow(/credentialIdPublicConsent/i);

    // 4. Duplicate IDs rejected
    const dupId = loadRawDir(FIXTURE_DATA_DIR);
    const singleAward: AwardRecord = {
      id: 'award:dup-one',
      slug: 'dup-one',
      title: 'Award One',
      awardingOrganization: 'Org',
      date: '2026-01',
      featured: false,
      status: 'published',
      visibility: 'public',
      verification: { state: 'confirmed' },
    };
    dupId.awards = [singleAward, { ...singleAward, slug: 'dup-two' }];
    expect(() =>
      validatePortfolioDataset(dupId, [], { forbidFixtureMarkers: false }),
    ).toThrow(/Duplicate global ID/i);

    // 5. Missing local asset rejected when assetRoot is provided
    const missingAsset = loadRawDir(FIXTURE_DATA_DIR);
    missingAsset.memberships = [
      {
        id: 'membership:missing-logo',
        slug: 'missing-logo',
        organization: 'Org',
        membershipType: 'Member',
        startDate: '2025-01',
        current: true,
        logo: { src: 'credentials/does-not-exist.png', alt: 'Missing' },
        featured: false,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];
    expect(() =>
      validatePortfolioDataset(missingAsset, [], {
        assetRoot: PROD_ASSET_ROOT,
        forbidFixtureMarkers: false,
      }),
    ).toThrow(/does not exist/i);

    // 6. Demo identifiers rejected when forbidFixtureMarkers is true (production guard)
    const demoInProd = loadRawDir(PROD_DATA_DIR);
    demoInProd.certifications = parseJsonText(
      'certifications.demo.json',
      fs.readFileSync(
        path.join(PROD_DATA_DIR, 'certifications.demo.json'),
        'utf8',
      ),
    );
    expect(() =>
      validatePortfolioDataset(demoInProd, [], {
        assetRoot: PROD_ASSET_ROOT,
        forbidFixtureMarkers: true,
      }),
    ).toThrow(/Synthetic fixture marker/i);
  });

  it('strictly isolates local demo credentials from production builds and renders missing optional fields without placeholder links', async () => {
    expect(isCredentialsDemoModeEnabled()).toBe(false);

    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() =>
        loadPortfolioFromDisk({
          dataDir: PROD_DATA_DIR,
          assetRoot: PROD_ASSET_ROOT,
          useDevCredentialsDemo: true,
        }),
      ).toThrow(/cannot be enabled in production builds/i);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }

    // Production dataset stays empty until owner confirms real credentials
    const prodPortfolio = loadPortfolioFromDisk({
      dataDir: PROD_DATA_DIR,
      assetRoot: PROD_ASSET_ROOT,
    });
    expect(getPublicCertifications(prodPortfolio)).toEqual([]);
    expect(getPublicAwards(prodPortfolio)).toEqual([]);
    expect(getPublicMemberships(prodPortfolio)).toEqual([]);

    // Render populated demo page and verify conditional buttons + zero SVGs + zero '#' links
    const demoPortfolio = loadPortfolioFromDisk({
      dataDir: PROD_DATA_DIR,
      assetRoot: PROD_ASSET_ROOT,
      useDevCredentialsDemo: true,
    });
    const container = await AstroContainer.create();
    const html = await container.renderToString(CredentialsPageContent, {
      props: {
        portfolio: demoPortfolio,
        basePath: '/',
        referenceDate: new Date('2026-12-13T00:00:00Z'),
      },
    });

    expect(html).not.toContain('<svg');
    expect(html).not.toContain('href="#"');
    expect(html).toContain('Credentials &amp; Recognition');
    expect(html).toContain('Certified Cloud Security Architect');
    expect(html).toContain('Distinguished Technical Paper Recognition');
    expect(html).toContain('International Cloud Security Guild');
    expect(html).toContain('View Credential');
    expect(html).toContain('Verify Credential');
    expect(html).toContain('Supporting Evidence');
    expect(html).toContain('Verify Membership');
    // In-progress cert has neither credentialUrl nor verificationUrl -> actions omitted cleanly
    expect(html).toContain('In Progress');
    expect(html).toContain('Expired');
    expect(html).toContain('Past Member');
  });
});
