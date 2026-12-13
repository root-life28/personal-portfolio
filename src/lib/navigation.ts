import { internalRoute } from './urls.ts';

export interface NavItem {
  readonly label: string;
  readonly route: string;
}

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Home', route: '/' },
  { label: 'About', route: '/about/' },
  { label: 'Research', route: '/research/' },
  { label: 'Publications', route: '/publications/' },
  { label: 'Projects', route: '/projects/' },
  { label: 'Experience', route: '/experience/' },
  { label: 'Credentials', route: '/credentials/' },
  { label: 'Contact', route: '/contact/' },
] as const;

export const FOOTER_EXPLORE_ITEMS: readonly NavItem[] = [
  { label: 'Home', route: '/' },
  { label: 'About', route: '/about/' },
  { label: 'Research', route: '/research/' },
  { label: 'Publications', route: '/publications/' },
] as const;

export const FOOTER_WORK_ITEMS: readonly NavItem[] = [
  { label: 'Projects', route: '/projects/' },
  { label: 'Experience', route: '/experience/' },
  { label: 'Credentials', route: '/credentials/' },
] as const;

function normalizePathname(pathname: string): string {
  const withoutQueryOrHash = pathname.split(/[?#]/)[0] ?? '/';
  const trimmed = withoutQueryOrHash.trim();
  if (trimmed === '' || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

/**
 * Determines whether a navigation route is active for the current URL pathname.
 * - Home ("/") matches only the exact site root (respecting basePath).
 * - Section routes (e.g. "/projects/") match both the index route and any nested
 *   detail route (e.g. "/projects/telemetry-engine/").
 */
export function isRouteActive(
  currentPathname: string,
  targetRoute: string,
  basePath: string = '/',
): boolean {
  const normalizedCurrent = normalizePathname(currentPathname);
  const resolvedTarget = normalizePathname(
    internalRoute(targetRoute, basePath),
  );
  const resolvedRoot = normalizePathname(internalRoute('/', basePath));

  if (resolvedTarget === resolvedRoot) {
    return normalizedCurrent === resolvedRoot;
  }

  return (
    normalizedCurrent === resolvedTarget ||
    normalizedCurrent.startsWith(resolvedTarget)
  );
}
