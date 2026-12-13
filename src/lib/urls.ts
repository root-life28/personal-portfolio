import {
  basePathSchema,
  localAssetPathSchema,
  publicEmailSchema,
  slugSchema,
} from '../schemas/common.ts';
import type { NarrativeCollection, SiteConfig } from '../types/content.ts';

const FORBIDDEN_PROTOCOL_PATTERN = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

export function normalizeBasePath(basePath: string = '/'): string {
  const trimmed = basePath.trim();
  if (trimmed === '' || trimmed === '/') {
    return '/';
  }
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const normalized = withLeading.endsWith('/')
    ? withLeading
    : `${withLeading}/`;
  const parsed = basePathSchema.safeParse(normalized);
  if (!parsed.success) {
    throw new Error(
      `Invalid basePath "${basePath}": ${parsed.error.issues[0]?.message ?? 'malformed base path'}`,
    );
  }
  return parsed.data;
}

/**
 * Builds a base-aware internal page route with consistent directory-style
 * trailing slashes (matching Astro config trailingSlash: "always").
 * Supports optional hash fragments (e.g. "/about/#education").
 */
export function internalRoute(route: string, basePath: string = '/'): string {
  const base = normalizeBasePath(basePath);
  const trimmed = route.trim();

  if (trimmed === '' || trimmed.startsWith('#')) {
    throw new Error(
      `Invalid internal route "${route}": dummy "#" placeholders and empty routes are forbidden`,
    );
  }
  if (FORBIDDEN_PROTOCOL_PATTERN.test(trimmed) || trimmed.startsWith('//')) {
    throw new Error(
      `Invalid internal route "${route}": external or protocol-relative URLs are not allowed`,
    );
  }

  const hashIndex = trimmed.indexOf('#');
  const rawPath = hashIndex >= 0 ? trimmed.slice(0, hashIndex) : trimmed;
  const fragment = hashIndex >= 0 ? trimmed.slice(hashIndex) : '';

  if (rawPath.includes('..') || rawPath.includes('?')) {
    throw new Error(
      `Invalid internal route "${route}": path traversal and query strings are not permitted`,
    );
  }

  const cleanedSegments = rawPath
    .split('/')
    .filter((segment) => segment.length > 0);

  if (cleanedSegments.length === 0) {
    return `${base}${fragment}`;
  }

  const joined = cleanedSegments.join('/');
  return `${base}${joined}/${fragment}`;
}

export function detailRoute(
  collection: NarrativeCollection,
  slug: string,
  basePath: string = '/',
): string {
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    throw new Error(
      `Invalid detail slug "${slug}": ${parsedSlug.error.issues[0]?.message ?? 'invalid slug'}`,
    );
  }
  return internalRoute(`/${collection}/${parsedSlug.data}/`, basePath);
}

/**
 * Builds a base-aware URL for a static local asset (no trailing slash).
 */
export function assetUrl(assetPath: string, basePath: string = '/'): string {
  const base = normalizeBasePath(basePath);
  const cleaned = assetPath.trim().replace(/^\/+/, '');
  const parsed = localAssetPathSchema.safeParse(cleaned);
  if (!parsed.success) {
    throw new Error(
      `Invalid asset path "${assetPath}": ${parsed.error.issues[0]?.message ?? 'unsafe path'}`,
    );
  }
  return `${base}${parsed.data}`;
}

export function canonicalUrl(route: string, site: SiteConfig): string {
  const base = normalizeBasePath(site.basePath);
  const relativeRoute =
    base !== '/' && route.startsWith(base)
      ? `/${route.slice(base.length)}`
      : route;
  const path = internalRoute(relativeRoute, base);
  return `${site.canonicalOrigin}${path}`;
}

export function canonicalAssetUrl(assetPath: string, site: SiteConfig): string {
  const path = assetUrl(assetPath, site.basePath);
  return `${site.canonicalOrigin}${path}`;
}

/**
 * Exclusive mailto: generator for validated public email addresses.
 */
export function mailtoUrl(email: string): string {
  const parsed = publicEmailSchema.safeParse(email);
  if (!parsed.success) {
    throw new Error(
      `Invalid public email "${email}": ${parsed.error.issues[0]?.message ?? 'invalid email'}`,
    );
  }
  return `mailto:${parsed.data}`;
}
