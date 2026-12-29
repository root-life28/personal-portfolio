import { formatPartialDate } from '../schemas/common.ts';
import type {
  AwardRecord,
  CertificationRecord,
  CredentialType,
  EducationRecord,
  MembershipRecord,
  ValidatedPortfolio,
} from '../types/content.ts';
import {
  getPublicAwards,
  getPublicCertifications,
  getPublicEducation,
  getPublicMemberships,
  getPublicSkills,
} from './selectors.ts';

export type BadgeVariant =
  'accent' | 'neutral' | 'success' | 'warning' | 'error';

export interface ComputedCredentialStatus {
  state: 'active' | 'completed' | 'expired' | 'in-progress' | 'no-expiration';
  label: string;
  badgeVariant: BadgeVariant;
}

export interface ComputedMembershipStatus {
  /** `unconfirmed` renders no status badge: current standing is not documented. */
  state: 'active' | 'past' | 'unconfirmed';
  label: string;
  badgeVariant: BadgeVariant;
}

export interface CredentialsSummaryCounts {
  /** All learning credentials and certifications. */
  certificationsCount: number;
  byType: Record<CredentialType, number>;
  /** Courses listed across all learning credentials; not separately issued certificates. */
  listedCourseCount: number;
  awardsCount: number;
  membershipsCount: number;
  /** Distinct organizations, counting a community under its parent. */
  independentOrganizationsCount: number;
  activeCertificationsCount: number;
  totalCount: number;
}

export const CREDENTIAL_TYPE_LABELS: Record<CredentialType, string> = {
  'professional-certificate': 'Professional Certificate',
  specialization: 'Specialization',
  'course-certificate': 'Course Certificate',
  'certification-exam': 'Professional Certification',
};

export function getCredentialType(
  cert: Pick<CertificationRecord, 'credentialType'>,
): CredentialType {
  return cert.credentialType ?? 'certification-exam';
}

/** Number of courses a credential lists; an individual course certificate is one. */
export function getListedCourseCount(
  cert: Pick<CertificationRecord, 'credentialType' | 'courseCount' | 'courses'>,
): number {
  return (
    cert.courseCount ??
    cert.courses?.length ??
    (cert.credentialType === 'course-certificate' ? 1 : 0)
  );
}

/**
 * Converts a validated partial ISO date (`YYYY`, `YYYY-MM`, or `YYYY-MM-DD`)
 * into the end-of-period UTC timestamp (inclusive) for expiration checks.
 */
export function partialDateToEndOfPeriodUtc(date: string): number {
  const parts = date.split('-').map(Number);
  const year = parts[0]!;
  if (parts.length === 1) {
    return Date.UTC(year, 11, 31, 23, 59, 59, 999);
  }
  const month = parts[1]!;
  if (parts.length === 2) {
    // Day 0 of next month = last day of `month`.
    return Date.UTC(year, month, 0, 23, 59, 59, 999);
  }
  const day = parts[2]!;
  return Date.UTC(year, month - 1, day, 23, 59, 59, 999);
}

/**
 * Dynamically calculates certification status from valid dates and optional
 * explicit status (e.g., `in-progress`). An explicit expiration date in the
 * past always resolves to `expired`.
 */
export function getCertificationStatus(
  cert: Pick<
    CertificationRecord,
    'issueDate' | 'expirationDate' | 'credentialStatus'
  >,
  referenceDate: Date = new Date(),
): ComputedCredentialStatus {
  if (cert.credentialStatus === 'in-progress') {
    return {
      state: 'in-progress',
      label: 'In Progress',
      badgeVariant: 'warning',
    };
  }

  const refUtc = referenceDate.getTime();

  if (cert.expirationDate) {
    const expiryUtc = partialDateToEndOfPeriodUtc(cert.expirationDate);
    if (expiryUtc < refUtc) {
      return {
        state: 'expired',
        label: 'Expired',
        badgeVariant: 'neutral',
      };
    }
    return {
      state: 'active',
      label: 'Active',
      badgeVariant: 'success',
    };
  }

  if (cert.credentialStatus === 'expired') {
    return {
      state: 'expired',
      label: 'Expired',
      badgeVariant: 'neutral',
    };
  }

  if (cert.credentialStatus === 'completed') {
    return {
      state: 'completed',
      label: 'Completed',
      badgeVariant: 'success',
    };
  }

  if (cert.credentialStatus === 'active') {
    return {
      state: 'active',
      label: 'Active',
      badgeVariant: 'success',
    };
  }

  return {
    state: 'no-expiration',
    label: 'No Expiration',
    badgeVariant: 'accent',
  };
}

/**
 * Dynamically calculates membership status from `current`, `endDate`,
 * `certificateYear`, and the documented `standing`.
 */
export function getMembershipStatus(
  membership: Pick<
    MembershipRecord,
    'startDate' | 'endDate' | 'current' | 'certificateYear' | 'standing'
  >,
  referenceDate: Date = new Date(),
): ComputedMembershipStatus {
  const activeLabel =
    membership.standing === 'good-standing' ? 'In Good Standing' : 'Active';

  if (membership.current === true) {
    return {
      state: 'active',
      label: 'Active',
      badgeVariant: 'success',
    };
  }

  if (membership.endDate) {
    const endUtc = partialDateToEndOfPeriodUtc(membership.endDate);
    if (endUtc < referenceDate.getTime()) {
      return {
        state: 'past',
        label: 'Past Member',
        badgeVariant: 'neutral',
      };
    }
  }

  // A certificate documents standing only for its own year.
  const certificateLapsed =
    !membership.endDate &&
    membership.certificateYear !== undefined &&
    partialDateToEndOfPeriodUtc(String(membership.certificateYear)) <
      referenceDate.getTime();
  if (membership.standing === 'unconfirmed' || certificateLapsed) {
    return {
      state: 'unconfirmed',
      label: 'Unconfirmed',
      badgeVariant: 'neutral',
    };
  }

  return {
    state: 'active',
    label: activeLabel,
    badgeVariant: 'success',
  };
}

/**
 * Resolves combined skill labels for a certification from direct `skills` and
 * publicly eligible `skillIds`, preserving order and deduplicating cleanly.
 */
export function getCertificationSkills(
  portfolio: ValidatedPortfolio,
  cert: CertificationRecord,
): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];

  for (const label of cert.skills ?? []) {
    const key = label.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      labels.push(label);
    }
  }

  if (cert.skillIds && cert.skillIds.length > 0) {
    const publicSkills = new Map(
      getPublicSkills(portfolio).map((s) => [s.id, s.label]),
    );
    for (const id of cert.skillIds) {
      const resolved = publicSkills.get(id);
      if (resolved && !seen.has(resolved.toLowerCase())) {
        seen.add(resolved.toLowerCase());
        labels.push(resolved);
      }
    }
  }

  return labels;
}

/**
 * Formats membership start/end range cleanly (`Jan 2023 – Present`, `Mar 2021 – Dec 2024`, etc.).
 */
export function formatMembershipPeriod(
  membership: Pick<
    MembershipRecord,
    'startDate' | 'endDate' | 'current' | 'certificateYear'
  >,
  referenceDate: Date = new Date(),
): string {
  if (!membership.startDate) {
    // No joining date was supplied, so none is implied.
    return membership.endDate
      ? `Valid through ${formatPartialDate(membership.endDate)}`
      : `Certificate year ${membership.certificateYear}`;
  }
  const start = formatPartialDate(membership.startDate);
  if (membership.current === true) {
    return `${start} – Present`;
  }
  if (membership.endDate) {
    const end = formatPartialDate(membership.endDate);
    const status = getMembershipStatus(membership, referenceDate);
    return status.state === 'active'
      ? `${start} – Renews ${end}`
      : `${start} – ${end}`;
  }
  return `Member since ${start}`;
}

/**
 * Dynamically computes Credentials overview counts strictly from publicly eligible records.
 */
export function getCredentialsSummaryCounts(
  portfolio: ValidatedPortfolio,
  referenceDate: Date = new Date(),
): CredentialsSummaryCounts {
  const certifications = getPublicCertifications(portfolio);
  const awards = getPublicAwards(portfolio);
  const memberships = getPublicMemberships(portfolio);

  const activeCertificationsCount = certifications.filter((cert) => {
    const status = getCertificationStatus(cert, referenceDate).state;
    return (
      status === 'active' ||
      status === 'completed' ||
      status === 'no-expiration'
    );
  }).length;

  const byType: CredentialsSummaryCounts['byType'] = {
    'professional-certificate': 0,
    specialization: 0,
    'course-certificate': 0,
    'certification-exam': 0,
  };
  for (const cert of certifications) byType[getCredentialType(cert)] += 1;

  return {
    certificationsCount: certifications.length,
    byType,
    listedCourseCount: certifications.reduce(
      (total, cert) => total + getListedCourseCount(cert),
      0,
    ),
    awardsCount: awards.length,
    membershipsCount: memberships.length,
    independentOrganizationsCount: new Set(
      memberships.map((m) => m.parentOrganization ?? m.organization),
    ).size,
    activeCertificationsCount,
    totalCount: certifications.length + awards.length + memberships.length,
  };
}

/**
 * Produces deterministic, deduplicated credential highlights for the Homepage
 * Credentials summary card so Homepage stays automatically synchronized with
 * Education, Certifications, Awards, and Memberships JSON databases.
 */
export function getHomepageCredentialHighlights(
  education: readonly EducationRecord[],
  certifications: readonly CertificationRecord[],
  awards: readonly AwardRecord[],
  memberships: readonly MembershipRecord[],
  limit = 4,
): string[] {
  const featuredCerts = certifications.filter((c) => c.featured);
  const otherCerts = certifications.filter((c) => !c.featured);
  const orderedCerts = [...featuredCerts, ...otherCerts];

  const featuredAwards = awards.filter((a) => a.featured);
  const otherAwards = awards.filter((a) => !a.featured);
  const orderedAwards = [...featuredAwards, ...otherAwards];

  const entries: string[] = [
    ...education.map((e) => `${e.qualification} — ${e.institution}`),
    ...orderedCerts.map((c) => {
      const issuer = c.issuerShortName ?? c.issuer;
      return c.credentialType
        ? `${c.title} — ${CREDENTIAL_TYPE_LABELS[c.credentialType]}, ${issuer}`
        : `${c.title} (${issuer})`;
    }),
    ...orderedAwards.map((a) => `${a.title} (${formatPartialDate(a.date)})`),
    ...memberships.map((m) => `${m.membershipType}, ${m.organization}`),
  ];

  return entries.slice(0, limit);
}

/**
 * Convenience wrapper loading all public credentials directly from a validated portfolio.
 */
export function getPublicCredentialsBundle(portfolio: ValidatedPortfolio) {
  return {
    education: getPublicEducation(portfolio),
    certifications: getPublicCertifications(portfolio),
    awards: getPublicAwards(portfolio),
    memberships: getPublicMemberships(portfolio),
  };
}
