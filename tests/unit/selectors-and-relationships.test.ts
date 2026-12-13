import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getExperienceForProject,
  getFeaturedRecords,
  getProjectsForExperience,
  getProjectsForResearch,
  getProjectsForSkill,
  getPublicAwards,
  getPublicCertifications,
  getPublicDemonstratedSkills,
  getPublicDetailEntries,
  getPublicEducation,
  getPublicExperience,
  getPublicInterests,
  getPublicMemberships,
  getPublicNarrativeForRecord,
  getPublicProfile,
  getPublicProjects,
  getPublicProjectsByStage,
  getPublicPublications,
  getPublicPublicationsByState,
  getPublicRecordById,
  getPublicRecordBySlug,
  getPublicResearch,
  getPublicResearchByStage,
  getPublicSkills,
  getPublicSkillsByCategory,
  getPublicSocialLinks,
  getPublicationsForResearch,
  getRelatedRecords,
  getResearchForProject,
  getResearchForPublication,
  getSkillsForExperience,
  getSkillsForProject,
  hasPublicDetailPage,
  loadPortfolioFromDisk,
  sortRecords,
} from '../../src/lib/index.ts';

const FIXTURE_ROOT = path.resolve(
  process.cwd(),
  'tests/fixtures/synthetic-portfolio',
);

function getSyntheticPortfolio() {
  return loadPortfolioFromDisk({
    dataDir: path.join(FIXTURE_ROOT, 'data'),
    contentDir: path.join(FIXTURE_ROOT, 'content'),
    assetRoot: path.join(FIXTURE_ROOT, 'assets'),
    forbidFixtureMarkers: false,
  });
}

describe('publishing, visibility, and privacy filtering', () => {
  it('excludes draft, archived, and unlisted records from all public selectors and lookups', () => {
    const portfolio = getSyntheticPortfolio();

    expect(getPublicSkills(portfolio).map((s) => s.id)).toEqual([
      'skill:interest-xai',
      'skill:typescript',
      'skill:distributed-tracing',
      'skill:zero-trust',
    ]);
    expect(
      getPublicRecordById(portfolio, 'skills', 'skill:unlisted-internal'),
    ).toBeUndefined();
    expect(
      getPublicRecordBySlug(portfolio, 'skills', 'archived-legacy'),
    ).toBeUndefined();

    expect(getPublicProjects(portfolio).map((p) => p.id)).toEqual([
      'project:telemetry-engine',
      'project:listing-only',
    ]);
    expect(
      getPublicRecordById(portfolio, 'projects', 'project:draft-secret'),
    ).toBeUndefined();
    expect(getFeaturedRecords(portfolio, 'projects').map((p) => p.id)).toEqual([
      'project:telemetry-engine',
    ]);

    expect(getPublicResearch(portfolio).map((r) => r.id)).toEqual([
      'research:explainable-ids',
    ]);
    expect(getPublicPublications(portfolio).map((p) => p.id)).toEqual([
      'publication:xai-paper-2025',
    ]);
    expect(getPublicExperience(portfolio).map((e) => e.id)).toEqual([
      'experience:current-role',
      'experience:no-projects-role',
    ]);

    // Profile interestSkillIds must not leak draft interests.
    expect(getPublicProfile(portfolio).interestSkillIds).toEqual([
      'skill:interest-xai',
    ]);

    expect(getPublicEducation(portfolio)).toHaveLength(1);
    expect(getPublicCertifications(portfolio)).toHaveLength(1);
    expect(getPublicAwards(portfolio)).toHaveLength(1);
    expect(getPublicMemberships(portfolio)).toHaveLength(1);
    expect(getPublicSocialLinks(portfolio)).toHaveLength(1);
  });

  it('never exposes non-public narratives or generates detail routes for listing-only or draft records', () => {
    const portfolio = getSyntheticPortfolio();

    expect(
      hasPublicDetailPage(portfolio, 'projects', 'project:telemetry-engine'),
    ).toBe(true);
    expect(
      hasPublicDetailPage(portfolio, 'projects', 'project:listing-only'),
    ).toBe(false);
    expect(
      hasPublicDetailPage(portfolio, 'projects', 'project:draft-secret'),
    ).toBe(false);
    expect(
      getPublicNarrativeForRecord(
        portfolio,
        'projects',
        'project:draft-secret',
      ),
    ).toBeUndefined();

    const projectDetails = getPublicDetailEntries(portfolio, 'projects');
    expect(projectDetails).toHaveLength(1);
    expect(projectDetails[0]?.route).toBe('/projects/telemetry-engine/');

    // Renamed narrative file still resolves route from JSON metadata slug.
    const researchDetails = getPublicDetailEntries(portfolio, 'research');
    expect(researchDetails).toHaveLength(1);
    expect(researchDetails[0]?.narrative.slug).toBe('renamed-research-body');
    expect(researchDetails[0]?.route).toBe('/research/explainable-ids/');
  });
});

describe('Decision 2 (experience-to-skills) and Decision 3 (interests vs demonstrated skills)', () => {
  it('separates professional interests from demonstrated skills', () => {
    const portfolio = getSyntheticPortfolio();

    expect(getPublicInterests(portfolio).map((s) => s.id)).toEqual([
      'skill:interest-xai',
    ]);
    expect(getPublicDemonstratedSkills(portfolio).map((s) => s.id)).toEqual([
      'skill:typescript',
      'skill:distributed-tracing',
      'skill:zero-trust',
    ]);
    expect(
      getPublicDemonstratedSkills(portfolio).some(
        (s) => s.category === 'interest',
      ),
    ).toBe(false);
  });

  it('combines direct and project-derived experience skills while preserving distinction and privacy', () => {
    const portfolio = getSyntheticPortfolio();

    const currentRoleSkills = getSkillsForExperience(
      portfolio,
      'experience:current-role',
    );
    // Direct excludes archived skill; projectDerived excludes draft project and unlisted skill.
    expect(currentRoleSkills.direct.map((s) => s.id)).toEqual([
      'skill:typescript',
      'skill:zero-trust',
    ]);
    expect(currentRoleSkills.projectDerived.map((s) => s.id)).toEqual([
      'skill:typescript',
      'skill:distributed-tracing',
    ]);
    // Combined list is deduplicated by immutable ID and sorted deterministically.
    expect(currentRoleSkills.all.map((s) => s.id)).toEqual([
      'skill:typescript',
      'skill:distributed-tracing',
      'skill:zero-trust',
    ]);

    // Employment record without associated public projects works cleanly.
    const advisorySkills = getSkillsForExperience(
      portfolio,
      'experience:no-projects-role',
    );
    expect(advisorySkills.direct.map((s) => s.id)).toEqual([
      'skill:zero-trust',
    ]);
    expect(advisorySkills.projectDerived).toEqual([]);
    expect(advisorySkills.all.map((s) => s.id)).toEqual(['skill:zero-trust']);

    // Non-public experience returns empty skill sets.
    expect(
      getSkillsForExperience(portfolio, 'experience:archived-role'),
    ).toEqual({
      direct: [],
      projectDerived: [],
      all: [],
    });
  });
});

describe('relationships, filtering, and deterministic sorting', () => {
  it('resolves forward and reverse relationships while filtering non-public records', () => {
    const portfolio = getSyntheticPortfolio();

    expect(
      getPublicationsForResearch(portfolio, 'research:explainable-ids').map(
        (p) => p.id,
      ),
    ).toEqual(['publication:xai-paper-2025']);
    expect(
      getResearchForPublication(portfolio, 'publication:xai-paper-2025').map(
        (r) => r.id,
      ),
    ).toEqual(['research:explainable-ids']);

    expect(
      getSkillsForProject(portfolio, 'project:telemetry-engine').map(
        (s) => s.id,
      ),
    ).toEqual(['skill:typescript', 'skill:distributed-tracing']);
    expect(
      getProjectsForSkill(portfolio, 'skill:typescript').map((p) => p.id),
    ).toEqual(['project:telemetry-engine', 'project:listing-only']);

    expect(
      getResearchForProject(portfolio, 'project:telemetry-engine').map(
        (r) => r.id,
      ),
    ).toEqual(['research:explainable-ids']);
    expect(
      getProjectsForResearch(portfolio, 'research:explainable-ids').map(
        (p) => p.id,
      ),
    ).toEqual(['project:telemetry-engine']);

    expect(
      getProjectsForExperience(portfolio, 'experience:current-role').map(
        (p) => p.id,
      ),
    ).toEqual(['project:telemetry-engine']);
    expect(
      getExperienceForProject(portfolio, 'project:telemetry-engine').map(
        (e) => e.id,
      ),
    ).toEqual(['experience:current-role']);

    const related = getRelatedRecords(
      portfolio,
      'projects',
      'project:telemetry-engine',
    );
    expect(related.skills.map((s) => s.id)).toEqual([
      'skill:typescript',
      'skill:distributed-tracing',
    ]);
    expect(related.research.map((r) => r.id)).toEqual([
      'research:explainable-ids',
    ]);
    expect(related.experience.map((e) => e.id)).toEqual([
      'experience:current-role',
    ]);
  });

  it('filters by category and stage cleanly', () => {
    const portfolio = getSyntheticPortfolio();
    expect(getPublicSkillsByCategory(portfolio, 'security')).toHaveLength(1);
    expect(getPublicResearchByStage(portfolio, 'ongoing')).toHaveLength(1);
    expect(getPublicProjectsByStage(portfolio, 'completed')).toHaveLength(1);
    expect(getPublicPublicationsByState(portfolio, 'published')).toHaveLength(
      1,
    );
  });

  it('sorts deterministically by order ascending, then date descending, then id tie-breaker', () => {
    const items = [
      { id: 'item:no-date-b', order: undefined, date: undefined },
      { id: 'item:no-date-a', order: undefined, date: undefined },
      { id: 'item:older', order: undefined, date: '2023-05' },
      { id: 'item:newer-b', order: undefined, date: '2025-01' },
      { id: 'item:newer-a', order: undefined, date: '2025-01' },
      { id: 'item:ordered-2', order: 2, date: '2020' },
      { id: 'item:ordered-1', order: 1, date: undefined },
    ];

    const sorted = sortRecords(items, (item) => item.date);
    expect(sorted.map((item) => item.id)).toEqual([
      'item:ordered-1',
      'item:ordered-2',
      'item:newer-a',
      'item:newer-b',
      'item:older',
      'item:no-date-a',
      'item:no-date-b',
    ]);
  });
});
