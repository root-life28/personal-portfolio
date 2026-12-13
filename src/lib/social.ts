import type { SocialRecord } from '../types/content.ts';

export const SUPPORTED_SOCIAL_PLATFORMS = [
  'github',
  'linkedin',
  'google-scholar',
] as const;

export type SupportedSocialPlatform =
  (typeof SUPPORTED_SOCIAL_PLATFORMS)[number];

export type SocialIconKind = SupportedSocialPlatform | 'email' | 'contact';

export interface ResolvedSocialLink {
  record: SocialRecord;
  platform: SupportedSocialPlatform;
}

/**
 * Resolves a social record's platform string strictly to one of the three
 * approved external brand icons (GitHub, LinkedIn, Google Scholar).
 * Explicitly excludes ResearchGate, ORCID, and all other unsupported platforms.
 */
export function resolveSupportedSocialPlatform(
  platform: string,
): SupportedSocialPlatform | undefined {
  const normalized = platform.trim().toLowerCase();
  if (normalized === 'github') return 'github';
  if (normalized === 'linkedin') return 'linkedin';
  if (
    normalized === 'google scholar' ||
    normalized === 'google-scholar' ||
    normalized === 'scholar'
  ) {
    return 'google-scholar';
  }
  return undefined;
}

/**
 * Filters validated public social links strictly to approved platforms
 * (GitHub, LinkedIn, Google Scholar), preserving deterministic ordering.
 */
export function getSupportedSocialLinks(
  socialLinks: readonly SocialRecord[],
): ResolvedSocialLink[] {
  const resolved: ResolvedSocialLink[] = [];
  for (const record of socialLinks) {
    const platform = resolveSupportedSocialPlatform(record.platform);
    if (platform) {
      resolved.push({ record, platform });
    }
  }
  return resolved;
}
