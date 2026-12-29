/**
 * Explicit development-only configuration for loading local demo datasets
 * (`src/data/projects.demo.json` + `src/content/projects-demo/*.md`, and
 * `src/data/experience.demo.json`) during `astro dev` visual testing.
 *
 * Production safety guarantees:
 * 1. Both `isProjectsDemoModeEnabled()` and `isExperienceDemoModeEnabled()`
 *    ALWAYS return `false` in production builds (`import.meta.env.PROD === true`
 *    or `NODE_ENV === 'production'`).
 * 2. Production builds exclusively read `src/data/projects.json`,
 *    `src/content/projects/`, and `src/data/experience.json`, and Zod/content
 *    validation rejects `project:demo-` and `experience:demo-` identifiers
 *    whenever `forbidFixtureMarkers` is enabled (the default).
 * 3. Toggle `enabled` to `false` (or set `DISABLE_PROJECTS_DEMO=true` /
 *    `DISABLE_EXPERIENCE_DEMO=true`) to preview empty production states locally.
 */
export const DEV_PROJECTS_DEMO_CONFIG = {
  // Real records live in src/data/projects.json, so demo projects stay off.
  enabled: false,
  demoDataFile: 'projects.demo.json',
  demoNarrativesSubdir: 'projects-demo',
  noticeLabel: 'LOCAL DEMO DATA',
  noticeMessage:
    'Development-only preview populated from src/data/projects.demo.json. Excluded from production builds; src/data/projects.json remains authoritative.',
} as const;

export const DEV_EXPERIENCE_DEMO_CONFIG = {
  // Real records live in src/data/experience.json, so demo roles stay off.
  enabled: false,
  demoDataFile: 'experience.demo.json',
} as const;

export const DEV_CREDENTIALS_DEMO_CONFIG = {
  // Real records live in src/data/, so demo credentials and awards stay off.
  enabled: false,
  certificationsDemoFile: 'certifications.demo.json',
  awardsDemoFile: 'awards.demo.json',
  membershipsDemoFile: 'memberships.demo.json',
} as const;

export const DEV_CONTACT_DEMO_CONFIG = {
  enabled: true,
  demoDataFile: 'contact.demo.json',
} as const;

export function isDevRuntime(): boolean {
  const metaEnv = (
    import.meta as ImportMeta & { env?: { DEV?: boolean; PROD?: boolean } }
  ).env;
  if (metaEnv?.PROD === true) return false;
  if (process.env.NODE_ENV === 'production') return false;
  if (process.env.VITEST === 'true') return false;
  return metaEnv?.DEV === true;
}

export function isProjectsDemoModeEnabled(): boolean {
  if (!isDevRuntime()) return false;
  if (process.env.DISABLE_PROJECTS_DEMO === 'true') return false;
  return DEV_PROJECTS_DEMO_CONFIG.enabled;
}

export function isExperienceDemoModeEnabled(): boolean {
  if (!isDevRuntime()) return false;
  if (process.env.DISABLE_EXPERIENCE_DEMO === 'true') return false;
  return DEV_EXPERIENCE_DEMO_CONFIG.enabled;
}

export function isCredentialsDemoModeEnabled(): boolean {
  if (!isDevRuntime()) return false;
  if (process.env.DISABLE_CREDENTIALS_DEMO === 'true') return false;
  return DEV_CREDENTIALS_DEMO_CONFIG.enabled;
}

export function isContactDemoModeEnabled(): boolean {
  if (!isDevRuntime()) return false;
  if (process.env.DISABLE_CONTACT_DEMO === 'true') return false;
  return DEV_CONTACT_DEMO_CONFIG.enabled;
}
