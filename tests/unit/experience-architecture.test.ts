import fs from 'node:fs';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ExperiencePageContent from '../../src/components/experience/ExperiencePageContent.astro';
import InfoCardGrid from '../../src/components/home/InfoCardGrid.astro';
import {
  calculateExperienceMonths,
  ContentValidationError,
  DATA_FILE_MAP,
  formatExperienceDuration,
  formatExperiencePeriod,
  getExperienceStats,
  getExperienceTechnologies,
  getPublicDemonstratedSkills,
  getPublicExperience,
  loadPortfolioFromDisk,
  parseJsonText,
  validatePortfolioDataset,
  type DataKey,
  type RawPortfolioInput,
} from '../../src/lib/index.ts';
import type {
  ExperienceRecord,
  ValidatedPortfolio,
} from '../../src/types/content.ts';

const SYNTHETIC_BASE_DATA = path.resolve(
  process.cwd(),
  'tests/fixtures/synthetic-portfolio/data',
);
const DEMO_EXPERIENCE_PATH = path.resolve(
  process.cwd(),
  'src/data/experience.demo.json',
);

function buildExperiencePortfolio(
  mutate?: (raw: RawPortfolioInput) => void,
  forbidFixtureMarkers = false,
): ValidatedPortfolio {
  const raw: Partial<RawPortfolioInput> = {};
  for (const key of Object.keys(DATA_FILE_MAP) as DataKey[]) {
    const fileName = DATA_FILE_MAP[key];
    const sourcePath =
      key === 'experience'
        ? DEMO_EXPERIENCE_PATH
        : path.join(SYNTHETIC_BASE_DATA, fileName);
    raw[key] = parseJsonText(fileName, fs.readFileSync(sourcePath, 'utf8'));
  }
  mutate?.(raw as RawPortfolioInput);
  return validatePortfolioDataset(raw as RawPortfolioInput, [], {
    forbidFixtureMarkers,
  });
}

describe('Phase 5F — JSON-driven Work Experience architecture, stats, chronology & isolation', () => {
  it('calculates experience duration without double-counting overlapping or concurrent employment periods', () => {
    const refDate = new Date('2026-12-13T00:00:00Z');
    const overlappingRoles: ExperienceRecord[] = [
      {
        id: 'experience:role-a',
        slug: 'role-a',
        organization: 'Org Alpha',
        role: 'Engineer',
        startDate: '2023-01',
        endDate: '2024-12', // 24 months: Jan 2023 .. Dec 2024
        status: 'published',
        visibility: 'public',
        featured: false,
        verification: { state: 'confirmed', confirmedAt: '2026-12-01' },
      },
      {
        id: 'experience:role-b',
        slug: 'role-b',
        organization: 'Org Beta',
        role: 'Consultant',
        startDate: '2024-01',
        endDate: '2025-06', // overlaps Jan-Dec 2024; unique extension Jan-Jun 2025 (+6 months)
        status: 'published',
        visibility: 'public',
        featured: false,
        verification: { state: 'confirmed', confirmedAt: '2026-12-01' },
      },
      {
        id: 'experience:role-c',
        slug: 'role-c',
        organization: 'Org Gamma',
        role: 'Advisor',
        startDate: '2023-06',
        endDate: '2023-10', // completely contained inside role-a (+0 months)
        status: 'published',
        visibility: 'public',
        featured: false,
        verification: { state: 'confirmed', confirmedAt: '2026-12-01' },
      },
    ];

    // Merged interval: Jan 2023 .. Jun 2025 = 30 months (NOT 24 + 18 + 5 = 47)
    const months = calculateExperienceMonths(overlappingRoles, refDate);
    expect(months).toBe(30);
    expect(formatExperienceDuration(months)).toBe('2+ yrs');
    expect(formatExperienceDuration(24)).toBe('2 yrs');
    expect(formatExperienceDuration(12)).toBe('1 yr');
    expect(formatExperienceDuration(8)).toBe('8 mos');
    expect(formatExperienceDuration(1)).toBe('1 mo');
  });

  it('supports JSON CRUD (add, update, hide, restore, reorder, delete) and dynamically updates sidebar stats and reverse chronology', () => {
    const refDate = new Date('2026-12-13T00:00:00Z');

    // 1. Add a 5th role and verify chronology + org count + core areas update dynamically
    const afterAdd = buildExperiencePortfolio((raw) => {
      const list = raw.experience as ExperienceRecord[];
      // Clear explicit order to test natural reverse-chronological sorting
      for (const item of list) delete item.order;
      list.push({
        id: 'experience:added-role',
        slug: 'added-role',
        organization: 'Solstice Systems',
        role: 'Principal Systems Engineer',
        location: 'Remote',
        startDate: '2024-02',
        endDate: '2024-11',
        summary: 'Added role for CRUD verification.',
        responsibilities: ['Owned distributed tracing architecture.'],
        achievements: ['Cut trace ingestion overhead.'],
        technologies: ['Rust', 'Python'],
        status: 'published',
        visibility: 'public',
        featured: false,
        verification: { state: 'confirmed', confirmedAt: '2026-12-01' },
      });
    });

    const rolesAfterAdd = getPublicExperience(afterAdd);
    expect(rolesAfterAdd).toHaveLength(5);
    // Current role always sorts first in reverse chronology
    expect(rolesAfterAdd[0]?.current).toBe(true);
    expect(rolesAfterAdd[1]?.endDate).toBe('2024-12');
    expect(rolesAfterAdd[2]?.id).toBe('experience:added-role');

    const statsAfterAdd = getExperienceStats(afterAdd, rolesAfterAdd, refDate);
    expect(statsAfterAdd.organizationCount).toBe(5);
    expect(statsAfterAdd.coreAreas[0]).toBe('Python');
    expect(getExperienceTechnologies(afterAdd, rolesAfterAdd[2]!)).toContain(
      'Rust',
    );

    // 2. Reorder explicitly via JSON `order`, update fields, and hide a role via status: 'draft'
    const afterMutate = buildExperiencePortfolio((raw) => {
      const list = raw.experience as ExperienceRecord[];
      list[0]!.status = 'draft'; // Hide first role
      list[3]!.order = 0; // Promote earliest role to top via explicit order
      list[3]!.role = 'Staff Platform Engineer';
      list[3]!.technologies = ['Go', 'Kubernetes'];
    });
    const rolesAfterMutate = getPublicExperience(afterMutate);
    expect(rolesAfterMutate).toHaveLength(3);
    expect(rolesAfterMutate[0]?.role).toBe('Staff Platform Engineer');
    expect(
      getExperienceTechnologies(afterMutate, rolesAfterMutate[0]!),
    ).toEqual(['Go', 'Kubernetes']);
    expect(
      getExperienceStats(afterMutate, rolesAfterMutate, refDate)
        .organizationCount,
    ).toBe(3);

    // 3. Delete all roles -> dynamic stats empty cleanly
    const afterDeleteAll = buildExperiencePortfolio((raw) => {
      raw.experience = [];
    });
    expect(getPublicExperience(afterDeleteAll)).toEqual([]);
  });

  it('handles missing optional fields (no location/summary/achievements, legacy bullets, displayPeriod, zero projects) gracefully', async () => {
    const minimalPortfolio = buildExperiencePortfolio((raw) => {
      raw.projects = [];
      raw.experience = [
        {
          id: 'experience:minimal-earlier-role',
          slug: 'minimal-earlier-role',
          organization: 'Software Development',
          role: 'Software Engineer',
          startDate: '2019-01',
          endDate: '2020-06',
          displayPeriod: 'Earlier',
          bullets: ['Built reliable internal APIs and automation tools.'],
          status: 'published',
          visibility: 'public',
          verification: { state: 'confirmed', confirmedAt: '2026-12-01' },
        },
      ];
    });

    const roles = getPublicExperience(minimalPortfolio);
    expect(roles).toHaveLength(1);
    expect(formatExperiencePeriod(roles[0]!)).toBe('Earlier');

    const stats = getExperienceStats(
      minimalPortfolio,
      roles,
      new Date('2026-12-13T00:00:00Z'),
    );
    expect(stats.projectCount).toBe(0);
    expect(stats.organizationCount).toBe(1);
    expect(stats.totalMonths).toBe(18);
    expect(stats.durationLabel).toBe('1+ yrs');

    const container = await AstroContainer.create();
    const html = await container.renderToString(ExperiencePageContent, {
      props: {
        portfolio: minimalPortfolio,
        basePath: '/',
        referenceDate: new Date('2026-12-13T00:00:00Z'),
      },
    });
    expect(html).toContain('Earlier');
    expect(html).toContain('Key Responsibilities');
    expect(html).toContain(
      'Built reliable internal APIs and automation tools.',
    );
    expect(html).not.toContain('>Key Achievements<');
    expect(html).not.toContain('data-experience-stat="projects"');
    expect(html).not.toContain('<svg');
  });

  it('validates local dev demo dataset (4 fictional roles, responsibilities/achievements/tech, Homepage & About sync) and enforces strict production isolation', async () => {
    const demoPortfolio = loadPortfolioFromDisk({
      useDevProjectsDemo: true,
      useDevExperienceDemo: true,
    });
    const demoRoles = getPublicExperience(demoPortfolio);

    expect(demoRoles).toHaveLength(4);
    for (const role of demoRoles) {
      expect(role.id.startsWith('experience:demo-')).toBe(true);
      expect(role.responsibilities?.length).toBeGreaterThanOrEqual(4);
      expect(role.responsibilities?.length).toBeLessThanOrEqual(5);
      expect(role.achievements?.length).toBeGreaterThanOrEqual(3);
      expect(role.achievements?.length).toBeLessThanOrEqual(4);
      expect(role.technologies?.length).toBeGreaterThanOrEqual(5);
    }

    // Render ExperiencePageContent with local demo dataset (no demo notification banner!)
    const container = await AstroContainer.create();
    const demoHtml = await container.renderToString(ExperiencePageContent, {
      props: {
        portfolio: demoPortfolio,
        basePath: '/',
        referenceDate: new Date('2026-12-13T00:00:00Z'),
      },
    });
    expect(demoHtml).toContain('Work Experience');
    expect(demoHtml).toContain('At a Glance');
    expect(demoHtml).toContain('Core Areas');
    expect(demoHtml).toContain('Northstar Cloud Systems');
    expect(demoHtml).toContain('Veritas Cyber Labs');
    expect(demoHtml).toContain('Helios Data Platforms');
    expect(demoHtml).toContain('Meridian Web Technologies');
    expect(demoHtml).toContain('Key Responsibilities');
    expect(demoHtml).toContain('Key Achievements');
    expect(demoHtml).toContain('Technical Highlights');
    expect(demoHtml).not.toContain('LOCAL DEMO DATA');
    expect(demoHtml).not.toContain('<svg');

    // Homepage synchronization with active experience dataset
    const homepageHtml = await container.renderToString(InfoCardGrid, {
      props: {
        profile: demoPortfolio.dataset.profile,
        interests: [],
        publications: [],
        projects: [],
        experience: demoRoles,
        education: [],
        certifications: [],
        awards: [],
        memberships: [],
        basePath: '/',
      },
    });
    expect(homepageHtml).toContain('Northstar Cloud Systems');
    expect(homepageHtml).toContain('Veritas Cyber Labs');

    // About page demonstrated skills remain unaffected by demo employment records
    expect(getPublicDemonstratedSkills(demoPortfolio).length).toBeGreaterThan(
      0,
    );

    // Production validation strictly rejects experience:demo-* IDs if ever placed in production data
    expect(() =>
      loadPortfolioFromDisk({
        useDevExperienceDemo: true,
        forbidFixtureMarkers: true,
      }),
    ).toThrow(ContentValidationError);
  });

  it('renders real production employment with dynamic stats, curated core areas, and Homepage sync', async () => {
    const portfolio = loadPortfolioFromDisk();
    const roles = getPublicExperience(portfolio);
    expect(roles.map((r) => [r.organization, r.role])).toEqual([
      ['eMedia Germany oHG', 'Software Engineer'],
      ['MommyKidz', 'Advanced Web Development Intern'],
    ]);
    expect(roles.map(formatExperiencePeriod)).toEqual([
      'Jul 2023 – Dec 2024',
      'May 2022 – Oct 2022',
    ]);
    expect(roles.some((r) => r.current)).toBe(false);

    // 18 + 6 inclusive calendar months; the gap between roles is not counted.
    const stats = getExperienceStats(portfolio, roles);
    expect(stats.totalMonths).toBe(24);
    expect(stats.durationLabel).toBe('2 yrs');
    expect(stats.organizationCount).toBe(2);
    expect(stats.projectCount).toBe(0);
    expect(stats.coreAreas).toEqual(
      portfolio.dataset.experienceOverview.coreAreas,
    );
    expect(stats.coreAreas).toHaveLength(7);

    const container = await AstroContainer.create();
    const html = await container.renderToString(ExperiencePageContent, {
      props: { portfolio, basePath: '/' },
    });
    expect(html).toContain('Reduced page load times by 30%');
    expect(html).toContain('E-commerce Development');
    expect(html).not.toContain('data-experience-stat="projects"');
    expect(html).not.toContain('Coming Soon');
    expect(html).not.toContain('data-sample-label');
    expect(html).not.toContain('Northstar Cloud Systems');
    expect(html).not.toContain('<svg');

    const homepageHtml = await container.renderToString(InfoCardGrid, {
      props: {
        profile: portfolio.dataset.profile,
        interests: [],
        publications: [],
        projects: [],
        experience: roles,
        education: [],
        certifications: [],
        awards: [],
        memberships: [],
        basePath: '/',
      },
    });
    expect(homepageHtml).toContain('eMedia Germany oHG');
    expect(homepageHtml).toContain('MommyKidz');
  });

  it('keeps the Coming Soon empty state when no public roles exist', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ExperiencePageContent, {
      props: {
        portfolio: buildExperiencePortfolio((raw) => {
          raw.experience = [];
        }),
        basePath: '/',
      },
    });
    expect(html).toContain('Coming Soon');
    expect(html).not.toContain('data-experience-sidebar');
  });
});
