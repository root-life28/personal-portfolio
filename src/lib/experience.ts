import { formatPartialDate } from '../schemas/common.ts';
import type { ExperienceRecord, ValidatedPortfolio } from '../types/content.ts';
import {
  getExperienceOverview,
  getPublicProjects,
  getSkillsForExperience,
} from './selectors.ts';

export interface ExperienceSidebarStats {
  totalMonths: number;
  durationLabel: string;
  organizationCount: number;
  projectCount: number;
  coreAreas: string[];
}

/**
 * Parses a validated partial date (`YYYY`, `YYYY-MM`, or `YYYY-MM-DD`) into an
 * inclusive calendar month index (`year * 12 + monthIndex`).
 * Year-only start dates default to January (0); year-only end dates default to December (11).
 */
function parsePartialDateToMonthIndex(
  dateStr: string,
  bound: 'start' | 'end',
): number {
  const parts = dateStr.split('-');
  const year = Number(parts[0]);
  if (parts.length === 1) {
    return year * 12 + (bound === 'start' ? 0 : 11);
  }
  const month = Number(parts[1]) - 1;
  return year * 12 + month;
}

/**
 * Formats an employment period label cleanly for timeline pills and cards.
 * Uses `displayPeriod` when explicitly configured; otherwise formats
 * `startDate` and `endDate` (or `"Present"` when `current: true`).
 */
export function formatExperiencePeriod(record: ExperienceRecord): string {
  if (record.displayPeriod) {
    return record.displayPeriod;
  }
  const startLabel = formatPartialDate(record.startDate);
  if (record.current) {
    return `${startLabel} – Present`;
  }
  if (record.endDate) {
    return `${startLabel} – ${formatPartialDate(record.endDate)}`;
  }
  return startLabel;
}

/**
 * Calculates total unique professional experience in inclusive calendar months
 * across eligible records while merging overlapping or adjacent employment
 * intervals so concurrent roles are never double-counted.
 */
export function calculateExperienceMonths(
  records: readonly ExperienceRecord[],
  referenceDate: Date = new Date(),
): number {
  if (records.length === 0) return 0;

  const currentMonthIdx =
    referenceDate.getUTCFullYear() * 12 + referenceDate.getUTCMonth();

  const intervals: [number, number][] = [];
  for (const record of records) {
    const startIdx = parsePartialDateToMonthIndex(record.startDate, 'start');
    let endIdx: number;
    if (record.current) {
      endIdx = Math.max(startIdx, currentMonthIdx);
    } else if (record.endDate) {
      endIdx = parsePartialDateToMonthIndex(record.endDate, 'end');
    } else {
      endIdx = parsePartialDateToMonthIndex(record.startDate, 'end');
    }
    if (endIdx >= startIdx) {
      intervals.push([startIdx, endIdx]);
    }
  }

  if (intervals.length === 0) return 0;

  intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  const merged: [number, number][] = [intervals[0]!];
  for (let i = 1; i < intervals.length; i++) {
    const [start, end] = intervals[i]!;
    const last = merged[merged.length - 1]!;
    if (start <= last[1] + 1) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }

  return merged.reduce((sum, [start, end]) => sum + (end - start + 1), 0);
}

/**
 * Formats total merged months into a concise, accurate duration label without
 * exaggerating or rounding upward past actual elapsed experience.
 */
export function formatExperienceDuration(totalMonths: number): string {
  if (totalMonths <= 0) return '0 mos';
  if (totalMonths < 12) {
    return totalMonths === 1 ? '1 mo' : `${totalMonths} mos`;
  }
  const years = Math.floor(totalMonths / 12);
  const remainder = totalMonths % 12;
  if (remainder === 0) {
    return years === 1 ? '1 yr' : `${years} yrs`;
  }
  return `${years}+ yrs`;
}

/**
 * Resolves deduplicated technical highlight labels for an employment record by
 * combining explicit `technologies` with direct (`skillIds`) and project-derived
 * (`projectIds -> skillIds`) public skills deterministically.
 */
export function getExperienceTechnologies(
  portfolio: ValidatedPortfolio,
  record: ExperienceRecord,
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const pushUnique = (label: string) => {
    const key = label.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    ordered.push(label.trim());
  };

  for (const tech of record.technologies ?? []) {
    pushUnique(tech);
  }
  const resolvedSkills = getSkillsForExperience(portfolio, record.id);
  for (const skill of resolvedSkills.all) {
    pushUnique(skill.label);
  }

  return ordered;
}

/**
 * Computes all At-a-Glance sidebar statistics dynamically from eligible public
 * JSON records (overlap-free duration, unique organizations, role-linked
 * projects, and core areas: the curated overview list when configured, otherwise
 * frequency-ranked technologies).
 */
export function getExperienceStats(
  portfolio: ValidatedPortfolio,
  records: readonly ExperienceRecord[],
  referenceDate: Date = new Date(),
): ExperienceSidebarStats {
  const totalMonths = calculateExperienceMonths(records, referenceDate);
  const durationLabel = formatExperienceDuration(totalMonths);

  const uniqueOrgs = new Set(
    records.map((r) => r.organization.trim().toLowerCase()).filter(Boolean),
  );

  // Only projects explicitly linked to a role count as employment projects;
  // independent research repositories in projects.json do not.
  const publicProjectIds = new Set(
    getPublicProjects(portfolio).map((p) => p.id),
  );
  const linkedProjectIds = new Set(
    records
      .flatMap((record) => record.projectIds ?? [])
      .filter((id) => publicProjectIds.has(id)),
  );

  // Aggregate core technical areas across eligible roles ordered by frequency, then first appearance
  const areaCounts = new Map<
    string,
    { label: string; count: number; firstIndex: number }
  >();
  let seq = 0;
  for (const record of records) {
    const techs = getExperienceTechnologies(portfolio, record);
    for (const label of techs) {
      const key = label.toLowerCase();
      const existing = areaCounts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        areaCounts.set(key, { label, count: 1, firstIndex: seq++ });
      }
    }
  }

  const derivedCoreAreas = Array.from(areaCounts.values())
    .sort((a, b) => b.count - a.count || a.firstIndex - b.firstIndex)
    .slice(0, 10)
    .map((item) => item.label);

  return {
    totalMonths,
    durationLabel,
    organizationCount: uniqueOrgs.size,
    projectCount: linkedProjectIds.size,
    coreAreas: getExperienceOverview(portfolio).coreAreas ?? derivedCoreAreas,
  };
}
