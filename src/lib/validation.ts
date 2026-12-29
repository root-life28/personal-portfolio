import fs from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';
import {
  awardsCollectionSchema,
  certificationsCollectionSchema,
  COLLECTION_TO_ID_PREFIX,
  contactOverviewSchema,
  credentialsOverviewSchema,
  educationCollectionSchema,
  experienceCollectionSchema,
  experienceOverviewSchema,
  membershipsCollectionSchema,
  narrativeFrontmatterSchema,
  profileSchema,
  projectsCollectionSchema,
  projectsOverviewSchema,
  publicationMetricsSchema,
  publicationsCollectionSchema,
  researchCollectionSchema,
  researchOverviewSchema,
  siteSchema,
  skillsCollectionSchema,
  socialCollectionSchema,
} from '../schemas/index.ts';
import type {
  AnyArrayRecord,
  ArrayCollectionName,
  PortfolioDataset,
  RawNarrativeDocument,
  ValidatedNarrative,
  ValidatedPortfolio,
  ValidationIssue,
} from '../types/content.ts';
import { ContentValidationError } from './errors.ts';
import { detailRoute } from './urls.ts';

export const DATA_FILE_MAP = {
  profile: 'profile.json',
  site: 'site.json',
  researchOverview: 'research-overview.json',
  publicationMetrics: 'publication-metrics.json',
  projectsOverview: 'projects-overview.json',
  experienceOverview: 'experience-overview.json',
  credentialsOverview: 'credentials-overview.json',
  contactOverview: 'contact-overview.json',
  education: 'education.json',
  skills: 'skills.json',
  research: 'research.json',
  publications: 'publications.json',
  projects: 'projects.json',
  experience: 'experience.json',
  certifications: 'certifications.json',
  awards: 'awards.json',
  memberships: 'memberships.json',
  social: 'social.json',
} as const;

export type DataKey = keyof typeof DATA_FILE_MAP;

export type RawPortfolioInput = Record<DataKey, unknown>;

export interface ValidatePortfolioOptions {
  /**
   * Optional directory root against which referenced local assets are checked.
   * When provided, every referenced portrait, resume, socialImage, and project media file must exist.
   */
  assetRoot?: string;
  /**
   * Reject synthetic test-fixture markers in production datasets (default: true).
   */
  forbidFixtureMarkers?: boolean;
}

const ARRAY_COLLECTION_SCHEMAS: Record<ArrayCollectionName, z.ZodType> = {
  education: educationCollectionSchema,
  skills: skillsCollectionSchema,
  research: researchCollectionSchema,
  publications: publicationsCollectionSchema,
  projects: projectsCollectionSchema,
  experience: experienceCollectionSchema,
  certifications: certificationsCollectionSchema,
  awards: awardsCollectionSchema,
  memberships: membershipsCollectionSchema,
  social: socialCollectionSchema,
};

const SYNTHETIC_MARKER_PATTERN =
  /\bSYNTHETIC_FIXTURE\b|fixture:|project:demo-|experience:demo-|certification:demo-|award:demo-|membership:demo-/i;

function extractRecordIdFromRaw(
  rawValue: unknown,
  pathSegments: readonly PropertyKey[],
): string | undefined {
  if (
    Array.isArray(rawValue) &&
    pathSegments.length > 0 &&
    typeof pathSegments[0] === 'number'
  ) {
    const item = rawValue[pathSegments[0]];
    if (
      item &&
      typeof item === 'object' &&
      'id' in item &&
      typeof (item as { id?: unknown }).id === 'string'
    ) {
      return (item as { id: string }).id;
    }
  }
  if (
    rawValue &&
    typeof rawValue === 'object' &&
    !Array.isArray(rawValue) &&
    'id' in rawValue &&
    typeof (rawValue as { id?: unknown }).id === 'string'
  ) {
    return (rawValue as { id: string }).id;
  }
  return undefined;
}

function formatZodPath(pathSegments: readonly PropertyKey[]): string {
  if (pathSegments.length === 0) return '(root)';
  return pathSegments
    .map((segment) =>
      typeof segment === 'number' ? `[${segment}]` : String(segment),
    )
    .join('.')
    .replaceAll('.[', '[');
}

function collectZodIssues(
  file: string,
  rawValue: unknown,
  zodError: z.ZodError,
  issues: ValidationIssue[],
): void {
  for (const issue of zodError.issues) {
    issues.push({
      file,
      recordId: extractRecordIdFromRaw(rawValue, issue.path),
      field: formatZodPath(issue.path),
      message: issue.message,
    });
  }
}

export function parseJsonText(file: string, rawText: string): unknown {
  try {
    return JSON.parse(rawText) as unknown;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ContentValidationError([
      {
        file,
        field: '(json)',
        message: `Invalid JSON syntax: ${detail}`,
        suggestion:
          'Fix JSON formatting (quotes, commas, brackets) and rerun validation.',
      },
    ]);
  }
}

/**
 * Parses a YAML frontmatter block from a Markdown narrative file.
 * Supports flat key/value pairs, quoted strings, booleans, numbers, and inline/block arrays
 * so strict schema validation rejects unknown or duplicated metadata fields cleanly.
 */
export function parseMarkdownFrontmatter(
  file: string,
  rawContent: string,
): { frontmatter: Record<string, unknown>; body: string } {
  const normalized = rawContent.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---(?:\n([\s\S]*))?$/.exec(normalized);
  if (!match) {
    throw new ContentValidationError([
      {
        file,
        field: 'frontmatter',
        message:
          'Markdown narrative is missing a valid "---" frontmatter block',
        suggestion:
          'Add frontmatter containing only "recordId: <collection>:<key>" at the top of the file.',
      },
    ]);
  }

  const rawFrontmatter = match[1] ?? '';
  const body = (match[2] ?? '').trim();
  const frontmatter: Record<string, unknown> = {};
  const lines = rawFrontmatter.split('\n');

  let currentArrayKey: string | null = null;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }

    if (currentArrayKey && /^\s*-\s+/.test(line)) {
      const itemValue = parseScalar(trimmed.replace(/^-\s+/, ''));
      const existing = frontmatter[currentArrayKey];
      if (Array.isArray(existing)) {
        existing.push(itemValue);
      }
      continue;
    }

    currentArrayKey = null;
    const colonIndex = line.indexOf(':');
    if (colonIndex <= 0) {
      throw new ContentValidationError([
        {
          file,
          field: `frontmatter (line ${index + 2})`,
          message: `Malformed frontmatter line "${trimmed}"`,
          suggestion: 'Use valid "key: value" YAML syntax.',
        },
      ]);
    }

    const key = line.slice(0, colonIndex).trim();
    const rawVal = line.slice(colonIndex + 1).trim();

    if (rawVal === '') {
      frontmatter[key] = [];
      currentArrayKey = key;
    } else if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
      const inner = rawVal.slice(1, -1).trim();
      frontmatter[key] =
        inner === ''
          ? []
          : inner.split(',').map((item) => parseScalar(item.trim()));
    } else {
      frontmatter[key] = parseScalar(rawVal);
    }
  }

  return { frontmatter, body };
}

function parseScalar(raw: string): unknown {
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    return raw.slice(1, -1);
  }
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  if (raw === 'null') return null;
  if (/^-?\d+(?:\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}

function checkDuplicateReferences(
  file: string,
  recordId: string,
  field: string,
  ids: readonly string[] | undefined,
  issues: ValidationIssue[],
): void {
  if (!ids || ids.length <= 1) return;
  const seen = new Set<string>();
  for (const refId of ids) {
    if (seen.has(refId)) {
      issues.push({
        file,
        recordId,
        field,
        message: `Duplicate reference "${refId}" in ${field}`,
        suggestion: `Remove repeated occurrences of "${refId}".`,
      });
    }
    seen.add(refId);
  }
}

function checkLocalAsset(
  file: string,
  recordId: string,
  field: string,
  assetPath: string,
  assetRoot: string,
  issues: ValidationIssue[],
): void {
  const resolvedRoot = path.resolve(assetRoot);
  const resolvedTarget = path.resolve(resolvedRoot, assetPath);
  if (
    resolvedTarget !== resolvedRoot &&
    !resolvedTarget.startsWith(`${resolvedRoot}${path.sep}`)
  ) {
    issues.push({
      file,
      recordId,
      field,
      message: `Asset path "${assetPath}" escapes allowed asset directory`,
    });
    return;
  }
  if (!fs.existsSync(resolvedTarget) || !fs.statSync(resolvedTarget).isFile()) {
    issues.push({
      file,
      recordId,
      field,
      message: `Referenced local asset "${assetPath}" does not exist under ${assetRoot}`,
      suggestion:
        'Add the verified local asset file or remove the optional asset reference.',
    });
  }
}

function detectCycles(
  adjacency: ReadonlyMap<string, readonly string[]>,
): string[] | null {
  const state = new Map<string, 'visiting' | 'visited'>();
  const stack: string[] = [];

  function dfs(node: string): string[] | null {
    state.set(node, 'visiting');
    stack.push(node);

    for (const neighbor of adjacency.get(node) ?? []) {
      const neighborState = state.get(neighbor);
      if (neighborState === 'visiting') {
        const cycleStart = stack.indexOf(neighbor);
        return [...stack.slice(cycleStart), neighbor];
      }
      if (!neighborState) {
        const found = dfs(neighbor);
        if (found) return found;
      }
    }

    stack.pop();
    state.set(node, 'visited');
    return null;
  }

  for (const node of adjacency.keys()) {
    if (!state.has(node)) {
      const cycle = dfs(node);
      if (cycle) return cycle;
    }
  }
  return null;
}

function scanValueForFixtureMarkers(
  value: unknown,
  file: string,
  recordId: string | undefined,
  field: string,
  issues: ValidationIssue[],
): void {
  if (typeof value === 'string') {
    if (SYNTHETIC_MARKER_PATTERN.test(value)) {
      issues.push({
        file,
        recordId,
        field,
        message: `Synthetic fixture marker detected in production content ("${value.slice(0, 60)}")`,
        suggestion:
          'Keep synthetic test fixtures exclusively under tests/fixtures/ and outside src/data/ and src/content/.',
      });
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      scanValueForFixtureMarkers(
        item,
        file,
        recordId,
        `${field}[${index}]`,
        issues,
      );
    });
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      const nextField = field === '(root)' ? key : `${field}.${key}`;
      scanValueForFixtureMarkers(nested, file, recordId, nextField, issues);
    }
  }
}

export function validatePortfolioDataset(
  rawInput: RawPortfolioInput,
  rawNarratives: readonly RawNarrativeDocument[] = [],
  options: ValidatePortfolioOptions = {},
): ValidatedPortfolio {
  const issues: ValidationIssue[] = [];
  const forbidFixtureMarkers = options.forbidFixtureMarkers ?? true;

  // Stage 1: Schema validation for singletons and all array collections.
  const profileResult = profileSchema.safeParse(rawInput.profile);
  if (!profileResult.success) {
    collectZodIssues(
      DATA_FILE_MAP.profile,
      rawInput.profile,
      profileResult.error,
      issues,
    );
  }

  const siteResult = siteSchema.safeParse(rawInput.site);
  if (!siteResult.success) {
    collectZodIssues(
      DATA_FILE_MAP.site,
      rawInput.site,
      siteResult.error,
      issues,
    );
  }

  const researchOverviewResult = researchOverviewSchema.safeParse(
    rawInput.researchOverview,
  );
  if (!researchOverviewResult.success) {
    collectZodIssues(
      DATA_FILE_MAP.researchOverview,
      rawInput.researchOverview,
      researchOverviewResult.error,
      issues,
    );
  }

  const publicationMetricsResult = publicationMetricsSchema.safeParse(
    rawInput.publicationMetrics,
  );
  if (!publicationMetricsResult.success) {
    collectZodIssues(
      DATA_FILE_MAP.publicationMetrics,
      rawInput.publicationMetrics,
      publicationMetricsResult.error,
      issues,
    );
  }

  const projectsOverviewResult = projectsOverviewSchema.safeParse(
    rawInput.projectsOverview,
  );
  if (!projectsOverviewResult.success) {
    collectZodIssues(
      DATA_FILE_MAP.projectsOverview,
      rawInput.projectsOverview,
      projectsOverviewResult.error,
      issues,
    );
  }

  const experienceOverviewResult = experienceOverviewSchema.safeParse(
    rawInput.experienceOverview,
  );
  if (!experienceOverviewResult.success) {
    collectZodIssues(
      DATA_FILE_MAP.experienceOverview,
      rawInput.experienceOverview,
      experienceOverviewResult.error,
      issues,
    );
  }

  const credentialsOverviewResult = credentialsOverviewSchema.safeParse(
    rawInput.credentialsOverview,
  );
  if (!credentialsOverviewResult.success) {
    collectZodIssues(
      DATA_FILE_MAP.credentialsOverview,
      rawInput.credentialsOverview,
      credentialsOverviewResult.error,
      issues,
    );
  }

  const contactOverviewResult = contactOverviewSchema.safeParse(
    rawInput.contactOverview,
  );
  if (!contactOverviewResult.success) {
    collectZodIssues(
      DATA_FILE_MAP.contactOverview,
      rawInput.contactOverview,
      contactOverviewResult.error,
      issues,
    );
  }

  const parsedArrays: Partial<Record<ArrayCollectionName, AnyArrayRecord[]>> =
    {};

  for (const collection of Object.keys(
    ARRAY_COLLECTION_SCHEMAS,
  ) as ArrayCollectionName[]) {
    const file = DATA_FILE_MAP[collection];
    const schema = ARRAY_COLLECTION_SCHEMAS[collection];
    const rawValue = rawInput[collection];
    const result = schema.safeParse(rawValue);
    if (!result.success) {
      collectZodIssues(file, rawValue, result.error, issues);
    } else {
      parsedArrays[collection] = result.data as AnyArrayRecord[];
    }
  }

  if (
    issues.length > 0 ||
    !profileResult.success ||
    !siteResult.success ||
    !researchOverviewResult.success ||
    !publicationMetricsResult.success ||
    !projectsOverviewResult.success ||
    !experienceOverviewResult.success ||
    !credentialsOverviewResult.success ||
    !contactOverviewResult.success
  ) {
    throw new ContentValidationError(issues);
  }

  const dataset: PortfolioDataset = {
    profile: profileResult.data,
    site: siteResult.data,
    researchOverview: researchOverviewResult.data,
    publicationMetrics: publicationMetricsResult.data,
    projectsOverview: projectsOverviewResult.data,
    experienceOverview: experienceOverviewResult.data,
    credentialsOverview: credentialsOverviewResult.data,
    contactOverview: contactOverviewResult.data,
    education: parsedArrays.education as PortfolioDataset['education'],
    skills: parsedArrays.skills as PortfolioDataset['skills'],
    research: parsedArrays.research as PortfolioDataset['research'],
    publications: parsedArrays.publications as PortfolioDataset['publications'],
    projects: parsedArrays.projects as PortfolioDataset['projects'],
    experience: parsedArrays.experience as PortfolioDataset['experience'],
    certifications:
      parsedArrays.certifications as PortfolioDataset['certifications'],
    awards: parsedArrays.awards as PortfolioDataset['awards'],
    memberships: parsedArrays.memberships as PortfolioDataset['memberships'],
    social: parsedArrays.social as PortfolioDataset['social'],
  };

  // Stage 2: Global ID uniqueness across all 12 files.
  const seenIds = new Map<string, string>();
  const registerId = (id: string, file: string) => {
    const existingFile = seenIds.get(id);
    if (existingFile) {
      issues.push({
        file,
        recordId: id,
        field: 'id',
        message: `Duplicate global ID "${id}" (already defined in ${existingFile})`,
        suggestion: 'Assign a unique immutable namespaced ID.',
      });
    } else {
      seenIds.set(id, file);
    }
  };

  registerId(dataset.profile.id, DATA_FILE_MAP.profile);
  registerId(dataset.site.id, DATA_FILE_MAP.site);
  registerId(dataset.researchOverview.id, DATA_FILE_MAP.researchOverview);
  registerId(dataset.publicationMetrics.id, DATA_FILE_MAP.publicationMetrics);
  registerId(dataset.projectsOverview.id, DATA_FILE_MAP.projectsOverview);
  registerId(dataset.experienceOverview.id, DATA_FILE_MAP.experienceOverview);
  registerId(dataset.credentialsOverview.id, DATA_FILE_MAP.credentialsOverview);
  registerId(dataset.contactOverview.id, DATA_FILE_MAP.contactOverview);

  // Stage 3: Per-collection slug uniqueness + Stage 6 public verification rules.
  const arrayCollections = Object.keys(
    ARRAY_COLLECTION_SCHEMAS,
  ) as ArrayCollectionName[];

  for (const collection of arrayCollections) {
    const file = DATA_FILE_MAP[collection];
    const records = dataset[collection];
    const seenSlugs = new Map<string, string>();

    for (const record of records) {
      registerId(record.id, file);

      const existingIdForSlug = seenSlugs.get(record.slug);
      if (existingIdForSlug) {
        issues.push({
          file,
          recordId: record.id,
          field: 'slug',
          message: `Duplicate slug "${record.slug}" in ${collection} (already used by ${existingIdForSlug})`,
          suggestion:
            'Choose a unique URL-safe kebab-case slug within this collection.',
        });
      } else {
        seenSlugs.set(record.slug, record.id);
      }

      if (
        record.status === 'published' &&
        record.visibility === 'public' &&
        record.verification?.state !== 'confirmed'
      ) {
        issues.push({
          file,
          recordId: record.id,
          field: 'verification.state',
          message:
            'Published public records must have verification.state set to "confirmed"',
          suggestion:
            'Confirm the record facts with the owner and set verification.state to "confirmed", or keep status as "draft".',
        });
      }
    }
  }

  // Profile confirmation check when public profile claims are present.
  const hasPublicProfileClaims =
    dataset.profile.headline !== undefined ||
    dataset.profile.bioSummary !== undefined ||
    dataset.profile.location !== undefined ||
    dataset.profile.publicEmail !== undefined ||
    dataset.profile.portrait !== undefined ||
    dataset.profile.resumeAsset !== undefined ||
    (dataset.profile.interestSkillIds !== undefined &&
      dataset.profile.interestSkillIds.length > 0);

  if (
    hasPublicProfileClaims &&
    dataset.profile.verification.state !== 'confirmed'
  ) {
    issues.push({
      file: DATA_FILE_MAP.profile,
      recordId: dataset.profile.id,
      field: 'verification.state',
      message:
        'Profile with published fields or interests requires verification.state to be "confirmed"',
      suggestion: 'Verify profile facts with the owner before publishing.',
    });
  }

  // Stage 4 & 5: Cross-entity referential integrity + duplicate reference checks.
  const skillsById = new Map(dataset.skills.map((s) => [s.id, s]));
  const researchById = new Map(dataset.research.map((r) => [r.id, r]));
  const publicationsById = new Map(dataset.publications.map((p) => [p.id, p]));
  const projectsById = new Map(dataset.projects.map((p) => [p.id, p]));

  const graph = new Map<string, string[]>();
  const addEdges = (from: string, targets: readonly string[] | undefined) => {
    if (!targets || targets.length === 0) return;
    const existing = graph.get(from) ?? [];
    existing.push(...targets);
    graph.set(from, existing);
  };

  // profile.interestSkillIds -> skills (must exist and have category === 'interest')
  checkDuplicateReferences(
    DATA_FILE_MAP.profile,
    dataset.profile.id,
    'interestSkillIds',
    dataset.profile.interestSkillIds,
    issues,
  );
  for (const skillId of dataset.profile.interestSkillIds ?? []) {
    const skill = skillsById.get(skillId);
    if (!skill) {
      issues.push({
        file: DATA_FILE_MAP.profile,
        recordId: dataset.profile.id,
        field: 'interestSkillIds',
        message: `Referenced skill "${skillId}" does not exist in skills.json`,
        suggestion: `Add "${skillId}" to src/data/skills.json with category "interest" or remove the reference.`,
      });
    } else if (skill.category !== 'interest') {
      issues.push({
        file: DATA_FILE_MAP.profile,
        recordId: dataset.profile.id,
        field: 'interestSkillIds',
        message: `Referenced skill "${skillId}" has category "${skill.category}", expected "interest"`,
        suggestion:
          'Only skills with category "interest" may be listed in profile.interestSkillIds.',
      });
    }
  }
  addEdges(dataset.profile.id, dataset.profile.interestSkillIds);

  // research -> skills & publications
  for (const record of dataset.research) {
    checkDuplicateReferences(
      DATA_FILE_MAP.research,
      record.id,
      'topicSkillIds',
      record.topicSkillIds,
      issues,
    );
    for (const skillId of record.topicSkillIds ?? []) {
      if (!skillsById.has(skillId)) {
        issues.push({
          file: DATA_FILE_MAP.research,
          recordId: record.id,
          field: 'topicSkillIds',
          message: `Referenced skill "${skillId}" does not exist in skills.json`,
        });
      }
    }

    checkDuplicateReferences(
      DATA_FILE_MAP.research,
      record.id,
      'publicationIds',
      record.publicationIds,
      issues,
    );
    for (const pubId of record.publicationIds ?? []) {
      if (!publicationsById.has(pubId)) {
        issues.push({
          file: DATA_FILE_MAP.research,
          recordId: record.id,
          field: 'publicationIds',
          message: `Referenced publication "${pubId}" does not exist in publications.json`,
        });
      }
    }

    addEdges(record.id, record.topicSkillIds);
    addEdges(record.id, record.publicationIds);
  }

  // publications.authors[].profileId -> profile.id
  for (const record of dataset.publications) {
    record.authors.forEach((author, index) => {
      if (author.profileId && author.profileId !== dataset.profile.id) {
        issues.push({
          file: DATA_FILE_MAP.publications,
          recordId: record.id,
          field: `authors[${index}].profileId`,
          message: `Author profileId "${author.profileId}" does not match profile.json id "${dataset.profile.id}"`,
        });
      }
    });
  }

  // projects -> categories, skills & research
  const validProjectCategories = new Set(
    dataset.projectsOverview.categories.map((cat) => cat.id),
  );
  const validCategoryList = [...validProjectCategories].join(', ');

  for (const record of dataset.projects) {
    checkDuplicateReferences(
      DATA_FILE_MAP.projects,
      record.id,
      'categories',
      record.categories,
      issues,
    );
    for (const categoryId of record.categories ?? []) {
      if (!validProjectCategories.has(categoryId)) {
        issues.push({
          file: DATA_FILE_MAP.projects,
          recordId: record.id,
          field: 'categories',
          message: `Unknown project category "${categoryId}" (not configured in projects-overview.json)`,
          suggestion: `Use one of the configured categories (${validCategoryList}) or add "${categoryId}" to src/data/projects-overview.json.`,
        });
      }
    }

    checkDuplicateReferences(
      DATA_FILE_MAP.projects,
      record.id,
      'skillIds',
      record.skillIds,
      issues,
    );
    for (const skillId of record.skillIds ?? []) {
      if (!skillsById.has(skillId)) {
        issues.push({
          file: DATA_FILE_MAP.projects,
          recordId: record.id,
          field: 'skillIds',
          message: `Referenced skill "${skillId}" does not exist in skills.json`,
        });
      }
    }

    checkDuplicateReferences(
      DATA_FILE_MAP.projects,
      record.id,
      'researchIds',
      record.researchIds,
      issues,
    );
    for (const researchId of record.researchIds ?? []) {
      if (!researchById.has(researchId)) {
        issues.push({
          file: DATA_FILE_MAP.projects,
          recordId: record.id,
          field: 'researchIds',
          message: `Referenced research record "${researchId}" does not exist in research.json`,
        });
      }
    }

    // Related projects are symmetric associations, so they are validated here
    // but deliberately kept out of the acyclic dependency graph.
    const relatedProjectIds = record.relatedProjects?.map((r) => r.projectId);
    checkDuplicateReferences(
      DATA_FILE_MAP.projects,
      record.id,
      'relatedProjects',
      relatedProjectIds,
      issues,
    );
    for (const projectId of relatedProjectIds ?? []) {
      if (projectId === record.id || !projectsById.has(projectId)) {
        issues.push({
          file: DATA_FILE_MAP.projects,
          recordId: record.id,
          field: 'relatedProjects',
          message:
            projectId === record.id
              ? 'A project cannot be related to itself'
              : `Referenced project "${projectId}" does not exist in projects.json`,
        });
      }
    }

    const relatedPublicationIds = record.relatedPublications?.map(
      (r) => r.publicationId,
    );
    checkDuplicateReferences(
      DATA_FILE_MAP.projects,
      record.id,
      'relatedPublications',
      relatedPublicationIds,
      issues,
    );
    for (const publicationId of relatedPublicationIds ?? []) {
      if (!publicationsById.has(publicationId)) {
        issues.push({
          file: DATA_FILE_MAP.projects,
          recordId: record.id,
          field: 'relatedPublications',
          message: `Referenced publication "${publicationId}" does not exist in publications.json`,
        });
      }
    }

    addEdges(record.id, record.skillIds);
    addEdges(record.id, record.researchIds);
    addEdges(record.id, relatedPublicationIds);
  }

  // experience -> projects & skills (Decision 2)
  for (const record of dataset.experience) {
    checkDuplicateReferences(
      DATA_FILE_MAP.experience,
      record.id,
      'projectIds',
      record.projectIds,
      issues,
    );
    for (const projectId of record.projectIds ?? []) {
      if (!projectsById.has(projectId)) {
        issues.push({
          file: DATA_FILE_MAP.experience,
          recordId: record.id,
          field: 'projectIds',
          message: `Referenced project "${projectId}" does not exist in projects.json`,
        });
      }
    }

    checkDuplicateReferences(
      DATA_FILE_MAP.experience,
      record.id,
      'skillIds',
      record.skillIds,
      issues,
    );
    for (const skillId of record.skillIds ?? []) {
      if (!skillsById.has(skillId)) {
        issues.push({
          file: DATA_FILE_MAP.experience,
          recordId: record.id,
          field: 'skillIds',
          message: `Referenced skill "${skillId}" does not exist in skills.json`,
        });
      }
    }

    addEdges(record.id, record.projectIds);
    addEdges(record.id, record.skillIds);
  }

  // certifications -> skills
  for (const record of dataset.certifications) {
    checkDuplicateReferences(
      DATA_FILE_MAP.certifications,
      record.id,
      'skillIds',
      record.skillIds,
      issues,
    );
    for (const skillId of record.skillIds ?? []) {
      if (!skillsById.has(skillId)) {
        issues.push({
          file: DATA_FILE_MAP.certifications,
          recordId: record.id,
          field: 'skillIds',
          message: `Referenced skill "${skillId}" does not exist in skills.json`,
        });
      }
    }
    addEdges(record.id, record.skillIds);
  }

  // Acyclicity guard across the relationship graph.
  const cycle = detectCycles(graph);
  if (cycle) {
    issues.push({
      file: '(relationships)',
      field: 'references',
      message: `Circular entity dependency detected: ${cycle.join(' -> ')}`,
      suggestion:
        'Keep references strictly one-directional (experience -> project -> research -> publication; entities -> skills).',
    });
  }

  // Stage 7: Local asset existence validation (when assetRoot is configured).
  if (options.assetRoot) {
    if (dataset.profile.portrait) {
      checkLocalAsset(
        DATA_FILE_MAP.profile,
        dataset.profile.id,
        'portrait.src',
        dataset.profile.portrait.src,
        options.assetRoot,
        issues,
      );
    }
    if (dataset.profile.resumeAsset) {
      const publicRoot = path.resolve(options.assetRoot, '../../public');
      checkLocalAsset(
        DATA_FILE_MAP.profile,
        dataset.profile.id,
        'resumeAsset',
        dataset.profile.resumeAsset,
        publicRoot,
        issues,
      );
    }

    if (dataset.site.socialImage) {
      checkLocalAsset(
        DATA_FILE_MAP.site,
        dataset.site.id,
        'socialImage.src',
        dataset.site.socialImage.src,
        options.assetRoot,
        issues,
      );
    }
    for (const project of dataset.projects) {
      if (project.thumbnail) {
        checkLocalAsset(
          DATA_FILE_MAP.projects,
          project.id,
          'thumbnail.src',
          project.thumbnail.src,
          options.assetRoot,
          issues,
        );
      }
      project.media?.forEach((item, index) => {
        checkLocalAsset(
          DATA_FILE_MAP.projects,
          project.id,
          `media[${index}].src`,
          item.src,
          options.assetRoot!,
          issues,
        );
      });
    }
    for (const cert of dataset.certifications) {
      if (cert.logo) {
        checkLocalAsset(
          DATA_FILE_MAP.certifications,
          cert.id,
          'logo.src',
          cert.logo.src,
          options.assetRoot,
          issues,
        );
      }
      if (cert.thumbnail) {
        checkLocalAsset(
          DATA_FILE_MAP.certifications,
          cert.id,
          'thumbnail.src',
          cert.thumbnail.src,
          options.assetRoot,
          issues,
        );
      }
    }
    for (const award of dataset.awards) {
      if (award.image) {
        checkLocalAsset(
          DATA_FILE_MAP.awards,
          award.id,
          'image.src',
          award.image.src,
          options.assetRoot,
          issues,
        );
      }
    }
    for (const membership of dataset.memberships) {
      if (membership.logo) {
        checkLocalAsset(
          DATA_FILE_MAP.memberships,
          membership.id,
          'logo.src',
          membership.logo.src,
          options.assetRoot,
          issues,
        );
      }
    }
  }

  // Stage 8: Markdown narrative joins.
  const narratives = new Map<string, ValidatedNarrative>();
  const generatedPublicRoutes = new Map<string, string>();

  const targetMaps = {
    research: researchById,
    publications: publicationsById,
    projects: projectsById,
  } as const;

  for (const rawNarrative of rawNarratives) {
    const parsedFm = narrativeFrontmatterSchema.safeParse(
      rawNarrative.frontmatter,
    );
    if (!parsedFm.success) {
      collectZodIssues(
        rawNarrative.file,
        rawNarrative.frontmatter,
        parsedFm.error,
        issues,
      );
      continue;
    }

    const { recordId } = parsedFm.data;
    const expectedPrefix = `${COLLECTION_TO_ID_PREFIX[rawNarrative.collection]}:`;
    if (!recordId.startsWith(expectedPrefix)) {
      issues.push({
        file: rawNarrative.file,
        recordId,
        field: 'frontmatter.recordId',
        message: `Mismatched collection: narrative in "${rawNarrative.collection}" references "${recordId}" (expected prefix "${expectedPrefix}")`,
        suggestion: `Move this file to the matching collection directory or fix recordId to start with "${expectedPrefix}".`,
      });
      continue;
    }

    const targetRecord = targetMaps[rawNarrative.collection].get(recordId);
    if (!targetRecord) {
      issues.push({
        file: rawNarrative.file,
        recordId,
        field: 'frontmatter.recordId',
        message: `Orphaned narrative: no matching record "${recordId}" exists in ${DATA_FILE_MAP[rawNarrative.collection]}`,
        suggestion:
          'Add the corresponding verified JSON metadata record or remove the orphaned narrative file.',
      });
      continue;
    }

    const existingNarrative = narratives.get(recordId);
    if (existingNarrative) {
      issues.push({
        file: rawNarrative.file,
        recordId,
        field: 'frontmatter.recordId',
        message: `Duplicate narrative for "${recordId}" (already joined by ${existingNarrative.file})`,
        suggestion:
          'Each metadata record may have at most one Markdown narrative file.',
      });
      continue;
    }

    if (rawNarrative.body.trim().length === 0) {
      issues.push({
        file: rawNarrative.file,
        recordId,
        field: 'body',
        message: 'Narrative Markdown body cannot be empty',
        suggestion:
          'Add narrative content or delete the empty Markdown file so the record stays listing-only.',
      });
      continue;
    }

    narratives.set(recordId, {
      collection: rawNarrative.collection,
      file: rawNarrative.file,
      slug: rawNarrative.slug,
      recordId,
      body: rawNarrative.body,
    });

    if (
      targetRecord.status === 'published' &&
      targetRecord.visibility === 'public' &&
      targetRecord.verification?.state === 'confirmed'
    ) {
      const route = detailRoute(
        rawNarrative.collection,
        targetRecord.slug,
        dataset.site.basePath,
      );
      const existingRouteOwner = generatedPublicRoutes.get(route);
      if (existingRouteOwner) {
        issues.push({
          file: rawNarrative.file,
          recordId,
          field: 'route',
          message: `Duplicate generated route "${route}" (collides with ${existingRouteOwner})`,
        });
      } else {
        generatedPublicRoutes.set(route, recordId);
      }
    }
  }

  if (forbidFixtureMarkers && dataset.profile.publicEmail) {
    issues.push({
      file: DATA_FILE_MAP.profile,
      field: 'publicEmail',
      message:
        'Public email is disabled by the LinkedIn-first privacy policy. Remove this field.',
    });
  }
  if (
    dataset.contactOverview.primaryProfileId &&
    !dataset.social.some(
      (record) =>
        record.id === dataset.contactOverview.primaryProfileId &&
        record.status === 'published' &&
        record.visibility === 'public' &&
        record.verification?.state === 'confirmed',
    )
  ) {
    issues.push({
      file: DATA_FILE_MAP.contactOverview,
      field: 'primaryProfileId',
      message:
        'Primary contact must reference a confirmed public social profile.',
    });
  }
  // Stage 9: Synthetic fixture marker leak guard for production datasets.
  if (forbidFixtureMarkers) {
    scanValueForFixtureMarkers(
      dataset.profile,
      DATA_FILE_MAP.profile,
      dataset.profile.id,
      '(root)',
      issues,
    );
    scanValueForFixtureMarkers(
      dataset.site,
      DATA_FILE_MAP.site,
      dataset.site.id,
      '(root)',
      issues,
    );
    scanValueForFixtureMarkers(
      dataset.researchOverview,
      DATA_FILE_MAP.researchOverview,
      dataset.researchOverview.id,
      '(root)',
      issues,
    );
    scanValueForFixtureMarkers(
      dataset.publicationMetrics,
      DATA_FILE_MAP.publicationMetrics,
      dataset.publicationMetrics.id,
      '(root)',
      issues,
    );
    scanValueForFixtureMarkers(
      dataset.projectsOverview,
      DATA_FILE_MAP.projectsOverview,
      dataset.projectsOverview.id,
      '(root)',
      issues,
    );
    scanValueForFixtureMarkers(
      dataset.experienceOverview,
      DATA_FILE_MAP.experienceOverview,
      dataset.experienceOverview.id,
      '(root)',
      issues,
    );
    scanValueForFixtureMarkers(
      dataset.credentialsOverview,
      DATA_FILE_MAP.credentialsOverview,
      dataset.credentialsOverview.id,
      '(root)',
      issues,
    );
    scanValueForFixtureMarkers(
      dataset.contactOverview,
      DATA_FILE_MAP.contactOverview,
      dataset.contactOverview.id,
      '(root)',
      issues,
    );
    for (const collection of arrayCollections) {
      for (const record of dataset[collection]) {
        scanValueForFixtureMarkers(
          record,
          DATA_FILE_MAP[collection],
          record.id,
          '(root)',
          issues,
        );
      }
    }
    for (const narrative of narratives.values()) {
      scanValueForFixtureMarkers(
        narrative.body,
        narrative.file,
        narrative.recordId,
        'body',
        issues,
      );
    }
  }

  if (issues.length > 0) {
    throw new ContentValidationError(issues);
  }

  return {
    dataset,
    narratives,
  };
}
