import { z } from 'zod';

/**
 * Route-reserved slug segments that must never be used as content slugs.
 */
export const RESERVED_SLUGS = new Set([
  'index',
  '404',
  'new',
  'edit',
  'admin',
  'api',
  '_astro',
  'assets',
  'public',
]);

export const RECORD_STATUSES = ['draft', 'published', 'archived'] as const;
export const RECORD_VISIBILITIES = ['public', 'unlisted'] as const;
export const VERIFICATION_STATES = ['pending', 'confirmed'] as const;

export const statusSchema = z.enum(RECORD_STATUSES);
export const visibilitySchema = z.enum(RECORD_VISIBILITIES);
export const verificationStateSchema = z.enum(VERIFICATION_STATES);

export const nonEmptyStringSchema = z
  .string()
  .trim()
  .min(1, 'Value must be a non-empty string');

const KEBAB_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NAMESPACED_ID_PATTERN = /^[a-z]+:[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const recordIdSchema = z
  .string()
  .regex(
    NAMESPACED_ID_PATTERN,
    'ID must use lowercase namespaced kebab-case format "<namespace>:<key>"',
  );

export function namespacedIdSchema(namespace: string) {
  const pattern = new RegExp(`^${namespace}:[a-z0-9]+(?:-[a-z0-9]+)*$`);
  return z
    .string()
    .regex(
      pattern,
      `ID must start with "${namespace}:" followed by lowercase ASCII kebab-case`,
    );
}

export const slugSchema = z
  .string()
  .regex(
    KEBAB_KEY_PATTERN,
    'Slug must be lowercase ASCII kebab-case (letters, digits, single hyphens)',
  )
  .superRefine((value, ctx) => {
    if (RESERVED_SLUGS.has(value)) {
      ctx.addIssue({
        code: 'custom',
        message: `Slug "${value}" is a reserved route segment and cannot be used`,
      });
    }
  });

const PARTIAL_DATE_PATTERN = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

export type DatePrecision = 'year' | 'month' | 'day';

export interface ParsedPartialDate {
  raw: string;
  year: number;
  month?: number;
  day?: number;
  precision: DatePrecision;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parsePartialDate(value: string): ParsedPartialDate | null {
  const match = PARTIAL_DATE_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = match[2] !== undefined ? Number(match[2]) : undefined;
  const day = match[3] !== undefined ? Number(match[3]) : undefined;

  if (year < 1900 || year > 2100) return null;

  if (month !== undefined) {
    if (month < 1 || month > 12) return null;
    if (day !== undefined) {
      if (day < 1 || day > daysInMonth(year, month)) return null;
      return { raw: value, year, month, day, precision: 'day' };
    }
    return { raw: value, year, month, precision: 'month' };
  }

  return { raw: value, year, precision: 'year' };
}

/**
 * Deterministic chronological comparison without browser timezone conversion.
 * Returns negative if a < b, 0 if equal, positive if a > b.
 * For chronological ordering, more specific dates within the same year/month
 * sort after less specific ones (e.g. 2026 < 2026-01 < 2026-01-15).
 */
export function comparePartialDates(a: string, b: string): number {
  const pa = parsePartialDate(a);
  const pb = parsePartialDate(b);
  if (!pa || !pb) {
    throw new Error(`Cannot compare invalid partial dates: "${a}" vs "${b}"`);
  }

  if (pa.year !== pb.year) return pa.year - pb.year;
  const ma = pa.month ?? 0;
  const mb = pb.month ?? 0;
  if (ma !== mb) return ma - mb;
  const da = pa.day ?? 0;
  const db = pb.day ?? 0;
  return da - db;
}

/**
 * Validates that an end date is not chronologically earlier than a start date,
 * respecting deliberate date precision (e.g., start "2024-05" and end "2024" is
 * allowed only when overlapping intervals are consistent; end "2023" < "2024-05" fails).
 */
export function isValidDateRange(startDate: string, endDate: string): boolean {
  const start = parsePartialDate(startDate);
  const end = parsePartialDate(endDate);
  if (!start || !end) return false;

  if (end.year < start.year) return false;
  if (end.year > start.year) return true;

  if (start.month === undefined || end.month === undefined) return true;
  if (end.month < start.month) return false;
  if (end.month > start.month) return true;

  if (start.day === undefined || end.day === undefined) return true;
  return end.day >= start.day;
}

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Formats a validated partial date (YYYY, YYYY-MM, or YYYY-MM-DD) for human display
 * without browser or system timezone conversion.
 */
export function formatPartialDate(value: string): string {
  const parsed = parsePartialDate(value);
  if (!parsed) return value;

  if (parsed.precision === 'year') {
    return String(parsed.year);
  }
  const monthLabel = SHORT_MONTH_NAMES[parsed.month! - 1];
  if (parsed.precision === 'month') {
    return `${monthLabel} ${parsed.year}`;
  }
  return `${monthLabel} ${parsed.day}, ${parsed.year}`;
}

export const partialDateSchema = z
  .string()
  .refine(
    (value) => parsePartialDate(value) !== null,
    'Date must be a valid calendar date in YYYY, YYYY-MM, or YYYY-MM-DD format (1900–2100)',
  );

export const httpsUrlSchema = z.string().refine((value) => {
  if (value !== value.trim() || value.length === 0) return false;
  if (value.startsWith('#')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}, 'URL must be a valid absolute HTTPS URL (no http:, javascript:, data:, or # placeholders)');

export const httpsOriginSchema = httpsUrlSchema.refine((value) => {
  const parsed = new URL(value);
  return (
    (parsed.pathname === '/' || parsed.pathname === '') &&
    parsed.search === '' &&
    parsed.hash === '' &&
    !value.endsWith('/')
  );
}, 'Canonical origin must be an HTTPS origin without trailing slash, path, query, or fragment (e.g. "https://muzahidul.xyz")');

export const basePathSchema = z
  .string()
  .refine(
    (value) =>
      value.startsWith('/') &&
      value.endsWith('/') &&
      !value.includes('..') &&
      !value.includes('//') &&
      !/\s/.test(value),
    'Base path must start and end with "/" and contain no ".." or duplicate slashes',
  );

const SAFE_LOCAL_ASSET_PATTERN = /^[a-zA-Z0-9._/-]+$/;

export const localAssetPathSchema = z.string().refine((value) => {
  if (!SAFE_LOCAL_ASSET_PATTERN.test(value)) return false;
  if (value.startsWith('/') || value.startsWith('//')) return false;
  if (value.includes('..') || value.includes('//')) return false;
  if (value.endsWith('/')) return false;
  return true;
}, 'Local asset path must be a safe relative path without leading "/", "..", or protocol schemes');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const publicEmailSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      EMAIL_PATTERN.test(value) &&
      !value.includes(':') &&
      !/^mailto:/i.test(value),
    'Email must be a valid email address without mailto: prefix',
  );

const DOI_PATTERN = /^10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+$/;

export const doiSchema = z
  .string()
  .trim()
  .transform((value) =>
    value.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '').replace(/^doi:/i, ''),
  )
  .refine(
    (value) => DOI_PATTERN.test(value),
    'DOI must be a valid identifier matching "10.<registrant>/<suffix>"',
  );

export const verificationSchema = z
  .object({
    state: verificationStateSchema,
    confirmedAt: partialDateSchema.optional(),
    sources: z.array(httpsUrlSchema).optional(),
  })
  .strict();

export const labeledLinkSchema = z
  .object({
    label: nonEmptyStringSchema,
    url: httpsUrlSchema,
  })
  .strict();

export const mediaAssetSchema = z
  .object({
    src: localAssetPathSchema.refine(
      (value) => /\.(png|jpe?g|webp|avif)$/i.test(value),
      'Image must be a local PNG, JPEG, WebP, or AVIF raster',
    ),
    alt: nonEmptyStringSchema,
    caption: nonEmptyStringSchema.optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
  })
  .strict();

export function createRecordEnvelopeShape(namespace: string) {
  return {
    id: namespacedIdSchema(namespace),
    slug: slugSchema,
    status: statusSchema,
    visibility: visibilitySchema,
    featured: z.boolean().default(false),
    order: z.number().int().optional(),
    verification: verificationSchema.optional(),
  };
}
