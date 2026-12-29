import { comparePartialDates } from '../schemas/common.ts';
import type {
  AnyArrayRecord,
  ArrayCollectionName,
  AwardRecord,
  CertificationRecord,
  CollectionRecordMap,
  ContactOverview,
  CredentialsOverview,
  EducationRecord,
  ExperienceOverview,
  ExperienceRecord,
  ExperienceSkillsResult,
  JoinedDetailEntry,
  MembershipRecord,
  NarrativeCollection,
  NarrativeRecordMap,
  Profile,
  ProjectRecord,
  ProjectsOverview,
  ProjectStage,
  PublicationMetrics,
  PublicationRecord,
  PublicationState,
  RelatedRecordsResult,
  ResearchOverview,
  ResearchRecord,
  ResearchStage,
  SiteConfig,
  SkillCategory,
  SkillRecord,
  SocialRecord,
  ValidatedNarrative,
  ValidatedPortfolio,
} from '../types/content.ts';
import { detailRoute } from './urls.ts';

/**
 * Authoritative publishing and visibility gate.
 * Draft, archived, unlisted, and unconfirmed records are strictly excluded.
 */
export function isPubliclyEligible(
  record: Pick<AnyArrayRecord, 'status' | 'visibility' | 'verification'>,
): boolean {
  return (
    record.status === 'published' &&
    record.visibility === 'public' &&
    record.verification?.state === 'confirmed'
  );
}

/**
 * Deterministic sorting per DATA_ARCHITECTURE.md:
 * 1. Explicit integer `order` ascending (records with `order` come before those without).
 * 2. Applicable date descending (missing dates sort last).
 * 3. Stable immutable `id` ascending as tie-breaker.
 */
export function sortRecords<T extends Pick<AnyArrayRecord, 'id' | 'order'>>(
  records: readonly T[],
  getDate: (record: T) => string | undefined = () => undefined,
): T[] {
  return [...records].sort((a, b) => {
    const aHasOrder = a.order !== undefined;
    const bHasOrder = b.order !== undefined;
    if (aHasOrder && bHasOrder && a.order !== b.order) {
      return a.order! - b.order!;
    }
    if (aHasOrder !== bHasOrder) {
      return aHasOrder ? -1 : 1;
    }

    const aDate = getDate(a);
    const bDate = getDate(b);
    if (aDate && bDate) {
      const dateCmp = comparePartialDates(bDate, aDate);
      if (dateCmp !== 0) return dateCmp;
    } else if (aDate !== bDate) {
      return aDate ? -1 : 1;
    }

    return a.id.localeCompare(b.id, 'en');
  });
}

function getApplicableDate<K extends ArrayCollectionName>(
  collection: K,
  record: CollectionRecordMap[K],
): string | undefined {
  switch (collection) {
    case 'education': {
      const r = record as EducationRecord;
      return r.endDate ?? r.startDate;
    }
    case 'skills':
      return undefined;
    case 'research': {
      const r = record as ResearchRecord;
      return r.endDate ?? r.startDate;
    }
    case 'publications': {
      const r = record as PublicationRecord;
      return r.date;
    }
    case 'projects': {
      const r = record as ProjectRecord;
      return r.endDate ?? r.startDate;
    }
    case 'experience': {
      const r = record as ExperienceRecord;
      return r.current ? '9999-12-31' : (r.endDate ?? r.startDate);
    }
    case 'certifications': {
      const r = record as CertificationRecord;
      return r.issueDate;
    }
    case 'awards': {
      const r = record as AwardRecord;
      return r.date;
    }
    case 'memberships': {
      const r = record as MembershipRecord;
      return r.current ? '9999-12-31' : (r.endDate ?? r.startDate);
    }
    case 'social':
      return undefined;
  }
}

function compareExperienceOrMembership<
  T extends Pick<ExperienceRecord, 'id' | 'order' | 'endDate' | 'current'> & {
    startDate?: string;
    certificateYear?: number;
  },
>(records: readonly T[]): T[] {
  return [...records].sort((a, b) => {
    const aHasOrder = a.order !== undefined;
    const bHasOrder = b.order !== undefined;
    if (aHasOrder && bHasOrder && a.order !== b.order) {
      return a.order! - b.order!;
    }
    if (aHasOrder !== bHasOrder) {
      return aHasOrder ? -1 : 1;
    }

    const aCurrent = a.current === true;
    const bCurrent = b.current === true;
    if (aCurrent !== bCurrent) {
      return aCurrent ? -1 : 1;
    }

    const primaryDate = (record: T) =>
      record.endDate ?? record.startDate ?? record.certificateYear?.toString();
    const aPrimaryDate = primaryDate(a);
    const bPrimaryDate = primaryDate(b);
    if (aPrimaryDate && bPrimaryDate) {
      const primaryCmp = comparePartialDates(bPrimaryDate, aPrimaryDate);
      if (primaryCmp !== 0) return primaryCmp;
    }

    if (a.startDate && b.startDate) {
      const startCmp = comparePartialDates(b.startDate, a.startDate);
      if (startCmp !== 0) return startCmp;
    }

    return a.id.localeCompare(b.id, 'en');
  });
}

export function getSiteConfig(portfolio: ValidatedPortfolio): SiteConfig {
  return portfolio.dataset.site;
}

export function getResearchOverview(
  portfolio: ValidatedPortfolio,
): ResearchOverview {
  return portfolio.dataset.researchOverview;
}

export function getPublicationMetrics(
  portfolio: ValidatedPortfolio,
): PublicationMetrics {
  return portfolio.dataset.publicationMetrics;
}

export function getProjectsOverview(
  portfolio: ValidatedPortfolio,
): ProjectsOverview {
  return portfolio.dataset.projectsOverview;
}

export function getExperienceOverview(
  portfolio: ValidatedPortfolio,
): ExperienceOverview {
  return portfolio.dataset.experienceOverview;
}

export function getCredentialsOverview(
  portfolio: ValidatedPortfolio,
): CredentialsOverview {
  return portfolio.dataset.credentialsOverview;
}

export function getContactOverview(
  portfolio: ValidatedPortfolio,
): ContactOverview {
  return portfolio.dataset.contactOverview;
}

/**
 * Returns the owner profile with interestSkillIds filtered to publicly eligible
 * interest records only, preventing unpublished skill IDs from leaking.
 */
export function getPublicProfile(portfolio: ValidatedPortfolio): Profile {
  const { profile } = portfolio.dataset;
  if (!profile.interestSkillIds) {
    return { ...profile };
  }
  const publicInterestIds = new Set(
    getPublicInterests(portfolio).map((skill) => skill.id),
  );
  return {
    ...profile,
    interestSkillIds: profile.interestSkillIds.filter((id) =>
      publicInterestIds.has(id),
    ),
  };
}

export function getPublicCollection<K extends ArrayCollectionName>(
  portfolio: ValidatedPortfolio,
  collection: K,
): CollectionRecordMap[K][] {
  const eligible = portfolio.dataset[collection].filter((record) =>
    isPubliclyEligible(record),
  ) as CollectionRecordMap[K][];

  if (collection === 'experience' || collection === 'memberships') {
    return compareExperienceOrMembership(
      eligible as (ExperienceRecord | MembershipRecord)[],
    ) as CollectionRecordMap[K][];
  }

  return sortRecords(eligible, (record) =>
    getApplicableDate(collection, record),
  );
}

export function getPublicEducation(
  portfolio: ValidatedPortfolio,
): EducationRecord[] {
  return getPublicCollection(portfolio, 'education');
}

export function getPublicSkills(portfolio: ValidatedPortfolio): SkillRecord[] {
  return getPublicCollection(portfolio, 'skills');
}

/**
 * Returns publicly eligible demonstrated skills only.
 * Strictly excludes category === "interest" records per Decision 3 so professional
 * interests are never presented as demonstrated expertise.
 */
export function getPublicDemonstratedSkills(
  portfolio: ValidatedPortfolio,
): SkillRecord[] {
  return getPublicSkills(portfolio).filter(
    (skill) => skill.category !== 'interest',
  );
}

/**
 * Returns publicly eligible professional interests (category === "interest"),
 * preserving profile.interestSkillIds ordering when present and sorting any
 * remaining public interests deterministically.
 */
export function getPublicInterests(
  portfolio: ValidatedPortfolio,
): SkillRecord[] {
  const publicInterests = getPublicSkills(portfolio).filter(
    (skill) => skill.category === 'interest',
  );
  const profileOrder = portfolio.dataset.profile.interestSkillIds;
  if (!profileOrder || profileOrder.length === 0) {
    return publicInterests;
  }

  const byId = new Map(publicInterests.map((skill) => [skill.id, skill]));
  const ordered: SkillRecord[] = [];
  const included = new Set<string>();

  for (const id of profileOrder) {
    const match = byId.get(id);
    if (match) {
      ordered.push(match);
      included.add(id);
    }
  }
  for (const skill of publicInterests) {
    if (!included.has(skill.id)) {
      ordered.push(skill);
    }
  }
  return ordered;
}

export function getPublicResearch(
  portfolio: ValidatedPortfolio,
): ResearchRecord[] {
  return getPublicCollection(portfolio, 'research');
}

export function getPublicPublications(
  portfolio: ValidatedPortfolio,
): PublicationRecord[] {
  return getPublicCollection(portfolio, 'publications');
}

/**
 * Returns publicly eligible publications sorted by explicit relevance priority
 * (cybersecurity, malware forensics, XAI, cloud security, scalable systems first),
 * then descending date, then immutable ID.
 */
export function getPublicPublicationsByRelevance(
  portfolio: ValidatedPortfolio,
): PublicationRecord[] {
  return [...getPublicPublications(portfolio)].sort((a, b) => {
    const aRank = a.relevanceRank ?? Number.MAX_SAFE_INTEGER;
    const bRank = b.relevanceRank ?? Number.MAX_SAFE_INTEGER;
    if (aRank !== bRank) return aRank - bRank;

    if (a.date && b.date) {
      const cmp = comparePartialDates(b.date, a.date);
      if (cmp !== 0) return cmp;
    } else if (a.date !== b.date) {
      return a.date ? -1 : 1;
    }

    return a.id.localeCompare(b.id, 'en');
  });
}

export function getPublicProjects(
  portfolio: ValidatedPortfolio,
): ProjectRecord[] {
  return getPublicCollection(portfolio, 'projects');
}

export function getPublicExperience(
  portfolio: ValidatedPortfolio,
): ExperienceRecord[] {
  return getPublicCollection(portfolio, 'experience');
}

export function getPublicCertifications(
  portfolio: ValidatedPortfolio,
): CertificationRecord[] {
  return getPublicCollection(portfolio, 'certifications');
}

export function getPublicAwards(portfolio: ValidatedPortfolio): AwardRecord[] {
  return getPublicCollection(portfolio, 'awards');
}

export function getPublicMemberships(
  portfolio: ValidatedPortfolio,
): MembershipRecord[] {
  return getPublicCollection(portfolio, 'memberships');
}

export function getPublicSocialLinks(
  portfolio: ValidatedPortfolio,
): SocialRecord[] {
  return getPublicCollection(portfolio, 'social');
}

export function getPublicRecordById<K extends ArrayCollectionName>(
  portfolio: ValidatedPortfolio,
  collection: K,
  id: string,
): CollectionRecordMap[K] | undefined {
  return getPublicCollection(portfolio, collection).find(
    (record) => record.id === id,
  );
}

export function getPublicRecordBySlug<K extends ArrayCollectionName>(
  portfolio: ValidatedPortfolio,
  collection: K,
  slug: string,
): CollectionRecordMap[K] | undefined {
  return getPublicCollection(portfolio, collection).find(
    (record) => record.slug === slug,
  );
}

/**
 * Returns featured records strictly AFTER public eligibility filtering.
 */
export function getFeaturedRecords<K extends ArrayCollectionName>(
  portfolio: ValidatedPortfolio,
  collection: K,
): CollectionRecordMap[K][] {
  return getPublicCollection(portfolio, collection).filter(
    (record) => record.featured === true,
  );
}

// Category / stage filters
export function getPublicSkillsByCategory(
  portfolio: ValidatedPortfolio,
  category: SkillCategory,
): SkillRecord[] {
  return getPublicSkills(portfolio).filter(
    (skill) => skill.category === category,
  );
}

export function getPublicResearchByStage(
  portfolio: ValidatedPortfolio,
  stage: ResearchStage,
): ResearchRecord[] {
  return getPublicResearch(portfolio).filter(
    (record) => record.stage === stage,
  );
}

export function getPublicProjectsByStage(
  portfolio: ValidatedPortfolio,
  stage: ProjectStage,
): ProjectRecord[] {
  return getPublicProjects(portfolio).filter(
    (record) => record.stage === stage,
  );
}

export function getPublicProjectsByCategory(
  portfolio: ValidatedPortfolio,
  categoryId: string,
): ProjectRecord[] {
  return getPublicProjects(portfolio).filter(
    (record) => record.categories?.includes(categoryId) === true,
  );
}

/**
 * Returns all featured public projects in deterministic order
 * (explicit order asc -> applicable date desc -> immutable id asc).
 */
export function getFeaturedProjects(
  portfolio: ValidatedPortfolio,
): ProjectRecord[] {
  return getFeaturedRecords(portfolio, 'projects');
}

/**
 * Authoritative selector for the Homepage Engineering Projects summary card.
 * Prioritizes the highest-ranked featured public project, falling back to the
 * top public project so homepage and /projects/ stay strictly synchronized.
 */
export function getHomepageFeaturedProject(
  portfolio: ValidatedPortfolio,
): ProjectRecord | undefined {
  return getFeaturedProjects(portfolio)[0] ?? getPublicProjects(portfolio)[0];
}

export function getPublicPublicationsByState(
  portfolio: ValidatedPortfolio,
  state: PublicationState,
): PublicationRecord[] {
  return getPublicPublications(portfolio).filter(
    (record) => record.publicationState === state,
  );
}

// Entity relationships (all hops strictly enforce public eligibility)
export function getPublicationsForResearch(
  portfolio: ValidatedPortfolio,
  researchId: string,
): PublicationRecord[] {
  const research = getPublicRecordById(portfolio, 'research', researchId);
  if (!research?.publicationIds || research.publicationIds.length === 0) {
    return [];
  }
  const allowed = new Set(research.publicationIds);
  return getPublicPublications(portfolio).filter((pub) => allowed.has(pub.id));
}

export function getResearchForPublication(
  portfolio: ValidatedPortfolio,
  publicationId: string,
): ResearchRecord[] {
  const pub = getPublicRecordById(portfolio, 'publications', publicationId);
  if (!pub) return [];
  return getPublicResearch(portfolio).filter(
    (research) => research.publicationIds?.includes(pub.id) === true,
  );
}

export function getSkillsForResearch(
  portfolio: ValidatedPortfolio,
  researchId: string,
): SkillRecord[] {
  const research = getPublicRecordById(portfolio, 'research', researchId);
  if (!research?.topicSkillIds || research.topicSkillIds.length === 0) {
    return [];
  }
  const allowed = new Set(research.topicSkillIds);
  return getPublicSkills(portfolio).filter((skill) => allowed.has(skill.id));
}

export function getSkillsForProject(
  portfolio: ValidatedPortfolio,
  projectId: string,
): SkillRecord[] {
  const project = getPublicRecordById(portfolio, 'projects', projectId);
  if (!project?.skillIds || project.skillIds.length === 0) {
    return [];
  }
  const allowed = new Set(project.skillIds);
  return getPublicSkills(portfolio).filter((skill) => allowed.has(skill.id));
}

export function getProjectsForSkill(
  portfolio: ValidatedPortfolio,
  skillId: string,
): ProjectRecord[] {
  const skill = getPublicRecordById(portfolio, 'skills', skillId);
  if (!skill) return [];
  return getPublicProjects(portfolio).filter(
    (project) => project.skillIds?.includes(skill.id) === true,
  );
}

export function getResearchForProject(
  portfolio: ValidatedPortfolio,
  projectId: string,
): ResearchRecord[] {
  const project = getPublicRecordById(portfolio, 'projects', projectId);
  if (!project?.researchIds || project.researchIds.length === 0) {
    return [];
  }
  const allowed = new Set(project.researchIds);
  return getPublicResearch(portfolio).filter((r) => allowed.has(r.id));
}

export function getProjectsForResearch(
  portfolio: ValidatedPortfolio,
  researchId: string,
): ProjectRecord[] {
  const research = getPublicRecordById(portfolio, 'research', researchId);
  if (!research) return [];
  return getPublicProjects(portfolio).filter(
    (project) => project.researchIds?.includes(research.id) === true,
  );
}

export function getProjectsForExperience(
  portfolio: ValidatedPortfolio,
  experienceId: string,
): ProjectRecord[] {
  const experience = getPublicRecordById(portfolio, 'experience', experienceId);
  if (!experience?.projectIds || experience.projectIds.length === 0) {
    return [];
  }
  const allowed = new Set(experience.projectIds);
  return getPublicProjects(portfolio).filter((project) =>
    allowed.has(project.id),
  );
}

export function getExperienceForProject(
  portfolio: ValidatedPortfolio,
  projectId: string,
): ExperienceRecord[] {
  const project = getPublicRecordById(portfolio, 'projects', projectId);
  if (!project) return [];
  return getPublicExperience(portfolio).filter(
    (experience) => experience.projectIds?.includes(project.id) === true,
  );
}

/**
 * Experience-to-skill selector (Decision 2).
 * Combines:
 *   1. Direct skills: experience.skillIds -> public skills
 *   2. Project-derived skills: experience.projectIds -> public projects -> public skills
 * Preserves distinction between direct and project-derived skills, enforces public
 * visibility rules across both paths, deduplicates by immutable ID, and sorts deterministically.
 */
export function getSkillsForExperience(
  portfolio: ValidatedPortfolio,
  experienceId: string,
): ExperienceSkillsResult {
  const experience = getPublicRecordById(portfolio, 'experience', experienceId);
  if (!experience) {
    return { direct: [], projectDerived: [], all: [] };
  }

  const publicSkillsById = new Map(
    getPublicSkills(portfolio).map((skill) => [skill.id, skill]),
  );

  const directIds = new Set<string>();
  for (const skillId of experience.skillIds ?? []) {
    if (publicSkillsById.has(skillId)) {
      directIds.add(skillId);
    }
  }

  const projectDerivedIds = new Set<string>();
  const publicProjects = getProjectsForExperience(portfolio, experience.id);
  for (const project of publicProjects) {
    for (const skillId of project.skillIds ?? []) {
      if (publicSkillsById.has(skillId)) {
        projectDerivedIds.add(skillId);
      }
    }
  }

  const allIds = new Set<string>([...directIds, ...projectDerivedIds]);

  const resolveSorted = (ids: ReadonlySet<string>): SkillRecord[] =>
    sortRecords(
      Array.from(ids, (id) => publicSkillsById.get(id)!),
      () => undefined,
    );

  return {
    direct: resolveSorted(directIds),
    projectDerived: resolveSorted(projectDerivedIds),
    all: resolveSorted(allIds),
  };
}

export function getRelatedRecords(
  portfolio: ValidatedPortfolio,
  collection: 'research' | 'publications' | 'projects' | 'experience',
  recordId: string,
): RelatedRecordsResult {
  switch (collection) {
    case 'research':
      return {
        skills: getSkillsForResearch(portfolio, recordId),
        research: [],
        publications: getPublicationsForResearch(portfolio, recordId),
        projects: getProjectsForResearch(portfolio, recordId),
        experience: [],
      };
    case 'publications':
      return {
        skills: [],
        research: getResearchForPublication(portfolio, recordId),
        publications: [],
        projects: [],
        experience: [],
      };
    case 'projects':
      return {
        skills: getSkillsForProject(portfolio, recordId),
        research: getResearchForProject(portfolio, recordId),
        publications: [],
        projects: [],
        experience: getExperienceForProject(portfolio, recordId),
      };
    case 'experience':
      return {
        skills: getSkillsForExperience(portfolio, recordId).all,
        research: [],
        publications: [],
        projects: getProjectsForExperience(portfolio, recordId),
        experience: [],
      };
  }
}

// Narrative and detail-route selectors (publicly eligible records only)
export function getPublicNarrativeForRecord<C extends NarrativeCollection>(
  portfolio: ValidatedPortfolio,
  collection: C,
  recordId: string,
): ValidatedNarrative | undefined {
  const record = getPublicRecordById(portfolio, collection, recordId);
  if (!record) return undefined;
  const narrative = portfolio.narratives.get(record.id);
  if (!narrative || narrative.collection !== collection) return undefined;
  return narrative;
}

export function hasPublicDetailPage(
  portfolio: ValidatedPortfolio,
  collection: NarrativeCollection,
  recordId: string,
): boolean {
  return (
    getPublicNarrativeForRecord(portfolio, collection, recordId) !== undefined
  );
}

export function getPublicDetailEntries<C extends NarrativeCollection>(
  portfolio: ValidatedPortfolio,
  collection: C,
  basePath: string = portfolio.dataset.site.basePath,
): JoinedDetailEntry<NarrativeRecordMap[C]>[] {
  const publicRecords = getPublicCollection(
    portfolio,
    collection,
  ) as NarrativeRecordMap[C][];
  const entries: JoinedDetailEntry<NarrativeRecordMap[C]>[] = [];

  for (const record of publicRecords) {
    const narrative = portfolio.narratives.get(record.id);
    if (narrative && narrative.collection === collection) {
      entries.push({
        record,
        narrative,
        route: detailRoute(collection, record.slug, basePath),
      });
    }
  }

  return entries;
}
