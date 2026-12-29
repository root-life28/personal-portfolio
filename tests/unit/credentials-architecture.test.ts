import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import CredentialsPageContent from '../../src/components/credentials/CredentialsPageContent.astro';
import { isCredentialsDemoModeEnabled } from '../../src/config/dev-demo.ts';
import { getUnusedSampleCredentialAssets } from '../../src/config/sample-credential-assets.ts';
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
      byType: {
        'professional-certificate': 0,
        specialization: 0,
        'course-certificate': 0,
        'certification-exam': 2,
      },
      listedCourseCount: 0,
      awardsCount: 1,
      membershipsCount: 1,
      independentOrganizationsCount: 1,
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

    // Production holds only real records; awards stay empty until supplied
    const prodPortfolio = loadPortfolioFromDisk({
      dataDir: PROD_DATA_DIR,
      assetRoot: PROD_ASSET_ROOT,
    });
    expect(getPublicCertifications(prodPortfolio)).toHaveLength(7);
    expect(getPublicAwards(prodPortfolio)).toEqual([]);
    expect(getPublicMemberships(prodPortfolio)).toHaveLength(3);
    expect(JSON.stringify(prodPortfolio.dataset)).not.toMatch(
      /:demo-|example\.invalid|sampleNotice/,
    );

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

  it('classifies and counts the seven real learning credentials and three affiliations', () => {
    const portfolio = loadPortfolioFromDisk();
    const certs = getPublicCertifications(portfolio);
    expect(certs.map((c) => [c.id, c.credentialType, c.issueDate])).toEqual([
      [
        'certification:google-cybersecurity',
        'professional-certificate',
        '2026-12-29',
      ],
      [
        'certification:google-it-support',
        'professional-certificate',
        '2023-12-17',
      ],
      [
        'certification:ucsd-data-structures-algorithms',
        'specialization',
        '2023-11-27',
      ],
      [
        'certification:ibm-data-science-foundations',
        'course-certificate',
        '2025-07-23',
      ],
      ['certification:ibm-nodejs-express', 'course-certificate', '2024-02-28'],
      ['certification:ibm-react', 'course-certificate', '2024-01-20'],
      ['certification:ibm-cloud-computing', 'course-certificate', '2024-01-14'],
    ]);
    for (const cert of certs) {
      expect(cert.verificationUrl).toMatch(
        new RegExp(`^https://coursera\\.org/verify/.*${cert.credentialId}$`),
      );
      expect(cert.expirationDate).toBeUndefined();
      expect(cert.thumbnail).toBeUndefined();
      expect(cert.credentialUrl).toBeUndefined();
      expect(getCertificationStatus(cert).label).toBe('Completed');
    }

    const counts = getCredentialsSummaryCounts(portfolio);
    expect(counts).toMatchObject({
      certificationsCount: 7,
      byType: {
        'professional-certificate': 2,
        specialization: 1,
        'course-certificate': 4,
        'certification-exam': 0,
      },
      listedCourseCount: 24,
      awardsCount: 0,
      membershipsCount: 3,
      independentOrganizationsCount: 2,
    });
  });

  it('states only documented membership dates and standing', () => {
    const ref = new Date('2026-12-29T12:00:00Z');
    const [ieee, yp, acm] = getPublicMemberships(loadPortfolioFromDisk());
    expect(formatMembershipPeriod(ieee!, ref)).toBe(
      'Valid through Dec 31, 2027',
    );
    expect(getMembershipStatus(ieee!, ref).label).toBe('In Good Standing');
    expect(formatMembershipPeriod(yp!, ref)).toBe('Certificate year 2027');
    expect(yp!.parentOrganization).toBe('IEEE');
    expect(getMembershipStatus(yp!, ref).label).toBe('In Good Standing');
    expect(formatMembershipPeriod(acm!, ref)).toBe('Member since 2026');
    expect(acm!.membershipType).toBe('Student Member');
    expect(getMembershipStatus(acm!, ref).state).toBe('unconfirmed');

    // Documented standing does not outlive the period it was documented for.
    const later = new Date('2028-01-02T00:00:00Z');
    expect(getMembershipStatus(ieee!, later).state).toBe('past');
    expect(getMembershipStatus(yp!, later).state).toBe('unconfirmed');
  });

  it('rejects mismatched course counts, undated memberships, and private member numbers', () => {
    const validate = (patch: (raw: RawPortfolioInput) => void) => {
      const raw = loadRawDir(PROD_DATA_DIR);
      patch(raw);
      return () => validatePortfolioDataset(raw, []);
    };
    const edit = (records: unknown, change: Record<string, unknown>) =>
      Object.assign((records as Record<string, unknown>[])[0]!, change);

    expect(
      validate((raw) => edit(raw.certifications, { courseCount: 8 })),
    ).toThrow(/must match the number of listed courses/);
    expect(
      validate((raw) => edit(raw.memberships, { endDate: undefined })),
    ).toThrow(/at least one of startDate, endDate, or certificateYear/);
    expect(
      validate((raw) => edit(raw.memberships, { memberNumber: '000' })),
    ).toThrow(/memberNumber/);
  });

  it('shows awards automatically once a real award is added, and hides them until then', async () => {
    const container = await AstroContainer.create();
    const render = (raw: RawPortfolioInput) =>
      container.renderToString(CredentialsPageContent, {
        props: {
          portfolio: validatePortfolioDataset(raw, []),
          basePath: '/',
        },
      });
    const raw = loadRawDir(PROD_DATA_DIR);
    const without = await render(raw);
    expect(without).not.toMatch(/awards-section|Awards &amp; Recognition/);
    expect(without).not.toContain('Verify Membership');
    // Credential IDs appear only inside verification URLs, never as card text.
    expect(without).not.toContain('Credential ID');
    expect(without).toContain(
      'href="https://coursera.org/verify/professional-cert/HK42XSDKFGVZ"',
    );
    expect(without.replace(/href="[^"]*"/g, '')).not.toContain('HK42XSDKFGVZ');

    raw.awards = [
      {
        id: 'award:test-only',
        slug: 'test-only',
        title: 'Test Only Award',
        awardingOrganization: 'Org',
        date: '2027',
        featured: false,
        status: 'published',
        visibility: 'public',
        verification: { state: 'confirmed' },
      },
    ];
    const withAward = await render(raw);
    expect(withAward).toContain('id="awards-section"');
    expect(withAward).toContain('data-credential-summary="awards"');
  });

  it('excludes sample images from builds unless previewed or used by a real record', () => {
    expect(getUnusedSampleCredentialAssets().size).toBe(12);

    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sample-assets-'));
    try {
      const dataDir = path.join(root, 'src/data');
      fs.mkdirSync(dataDir, { recursive: true });
      const write = (name: string, value: unknown) =>
        fs.writeFileSync(path.join(dataDir, name), JSON.stringify(value));
      write('certifications.demo.json', [
        { logo: { src: 'credentials/a.png' } },
        { logo: { src: 'credentials/shared.png' } },
      ]);
      write('certifications.json', [
        { logo: { src: 'credentials/shared.png' } },
      ]);
      write('awards.demo.json', [{ image: { src: 'credentials/b.png' } }]);
      expect([...getUnusedSampleCredentialAssets(root)]).toEqual([
        'credentials/a.png',
        'credentials/b.png',
      ]);

      write('preview-mode.json', { enabled: true, datasets: ['awards'] });
      expect([...getUnusedSampleCredentialAssets(root)]).toEqual([
        'credentials/a.png',
      ]);
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  });
});
