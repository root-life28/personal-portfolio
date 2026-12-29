import { comparePartialDates } from '../schemas/common.ts';
import type {
  ProjectCategoryDefinition,
  ProjectRecord,
  ProjectStage,
  PublicationRecord,
  ValidatedPortfolio,
} from '../types/content.ts';
import {
  getPublicProjects,
  getPublicPublications,
  getSkillsForProject,
} from './selectors.ts';

export type ProjectSortMode = 'featured' | 'newest' | 'oldest' | 'title';

export interface ProjectCategoryCount {
  id: string;
  label: string;
  icon: ProjectCategoryDefinition['icon'];
  count: number;
}

export interface ProjectStageMeta {
  label: string;
  badgeVariant: 'accent' | 'neutral' | 'success' | 'warning';
}

const STAGE_META_MAP: Record<ProjectStage, ProjectStageMeta> = {
  concept: { label: 'Proposed / Concept', badgeVariant: 'neutral' },
  'in-progress': { label: 'In Progress', badgeVariant: 'warning' },
  active: { label: 'Active Development', badgeVariant: 'accent' },
  completed: { label: 'Completed', badgeVariant: 'success' },
  maintained: { label: 'Maintained', badgeVariant: 'success' },
  'research-prototype': {
    label: 'Research Prototype',
    badgeVariant: 'accent',
  },
  'reference-implementation': {
    label: 'Reference Implementation',
    badgeVariant: 'neutral',
  },
  archived: { label: 'Archived', badgeVariant: 'neutral' },
};

export function getProjectStageMeta(stage: ProjectStage): ProjectStageMeta {
  return STAGE_META_MAP[stage];
}

/**
 * Computes exact unique total count ("All Projects") and per-category counts
 * dynamically from public projects without double-counting multi-category items.
 */
export function getProjectCategoryCounts(
  projects: readonly ProjectRecord[],
  categories: readonly ProjectCategoryDefinition[],
): {
  allCount: number;
  categories: ProjectCategoryCount[];
} {
  const countsById = new Map<string, number>();
  for (const cat of categories) {
    countsById.set(cat.id, 0);
  }

  for (const project of projects) {
    const uniqueCats = new Set(project.categories ?? []);
    for (const catId of uniqueCats) {
      if (countsById.has(catId)) {
        countsById.set(catId, (countsById.get(catId) ?? 0) + 1);
      }
    }
  }

  return {
    allCount: projects.length,
    categories: categories.map((cat) => ({
      id: cat.id,
      label: cat.label,
      icon: cat.icon,
      count: countsById.get(cat.id) ?? 0,
    })),
  };
}

/**
 * Merges public linked skills (skillIds) and explicit display technologies
 * cleanly, preserving deterministic order and removing case-insensitive duplicates.
 */
export function getProjectTechnologies(
  portfolio: ValidatedPortfolio,
  project: ProjectRecord,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const add = (label: string) => {
    const trimmed = label.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) return;
    seen.add(key);
    result.push(trimmed);
  };

  for (const tech of project.technologies ?? []) {
    add(tech);
  }
  for (const skill of getSkillsForProject(portfolio, project.id)) {
    add(skill.label);
  }

  return result;
}

export interface RelatedProjectLink {
  project: ProjectRecord;
  relation: string;
  hasDetail: boolean;
}

/** Public related projects in authored order; hidden records are omitted. */
export function getRelatedProjects(
  portfolio: ValidatedPortfolio,
  project: ProjectRecord,
): RelatedProjectLink[] {
  const byId = new Map(getPublicProjects(portfolio).map((p) => [p.id, p]));
  return (project.relatedProjects ?? []).flatMap(({ projectId, relation }) => {
    const related = byId.get(projectId);
    return related
      ? [
          {
            project: related,
            relation,
            hasDetail: portfolio.narratives.has(projectId),
          },
        ]
      : [];
  });
}

export interface ProjectPublicationLink {
  publication: PublicationRecord;
  url: string;
  note?: string;
}

/** Public publications associated with a project; hidden records are omitted. */
export function getProjectPublications(
  portfolio: ValidatedPortfolio,
  project: ProjectRecord,
): ProjectPublicationLink[] {
  const byId = new Map(getPublicPublications(portfolio).map((p) => [p.id, p]));
  return (project.relatedPublications ?? []).flatMap(
    ({ publicationId, url, note }) => {
      const publication = byId.get(publicationId);
      return publication ? [{ publication, url, note }] : [];
    },
  );
}

export function getProjectSortDate(project: ProjectRecord): string | undefined {
  return project.updatedDate ?? project.endDate ?? project.startDate;
}

/**
 * Pure deterministic project sorting supporting Featured, Newest, Oldest, and Title.
 */
export function sortProjects(
  projects: readonly ProjectRecord[],
  mode: ProjectSortMode = 'featured',
): ProjectRecord[] {
  return [...projects].sort((a, b) => {
    if (mode === 'title') {
      const cmp = a.title.localeCompare(b.title, 'en', { sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return a.id.localeCompare(b.id, 'en');
    }

    if (mode === 'newest' || mode === 'oldest') {
      const aDate = getProjectSortDate(a);
      const bDate = getProjectSortDate(b);
      if (aDate && bDate) {
        const cmp =
          mode === 'newest'
            ? comparePartialDates(bDate, aDate)
            : comparePartialDates(aDate, bDate);
        if (cmp !== 0) return cmp;
      } else if (aDate !== bDate) {
        return aDate ? -1 : 1;
      }
    }

    if (mode === 'featured') {
      const aFeat = a.featured === true ? 0 : 1;
      const bFeat = b.featured === true ? 0 : 1;
      if (aFeat !== bFeat) return aFeat - bFeat;
    }

    const aHasOrder = a.order !== undefined;
    const bHasOrder = b.order !== undefined;
    if (aHasOrder && bHasOrder && a.order !== b.order) {
      return a.order! - b.order!;
    }
    if (aHasOrder !== bHasOrder) {
      return aHasOrder ? -1 : 1;
    }

    const aDate = getProjectSortDate(a);
    const bDate = getProjectSortDate(b);
    if (aDate && bDate) {
      const cmp = comparePartialDates(bDate, aDate);
      if (cmp !== 0) return cmp;
    } else if (aDate !== bDate) {
      return aDate ? -1 : 1;
    }

    return a.id.localeCompare(b.id, 'en');
  });
}
