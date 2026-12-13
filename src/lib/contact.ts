import { formatPartialDate } from '../schemas/common.ts';
import type {
  ContactCollaboration,
  ContactDemoOverlay,
  ContactOverview,
  Profile,
  SiteConfig,
  SocialRecord,
} from '../types/content.ts';
import {
  resolveSupportedSocialPlatform,
  type SupportedSocialPlatform,
} from './social.ts';
import { assetUrl } from './urls.ts';

export interface AuthoritativeCvConfig {
  href: string;
  label: string;
  version?: string;
  updatedLabel?: string;
}

export interface ContactProfileLink {
  record: SocialRecord;
  iconPlatform?: SupportedSocialPlatform;
}

export interface ResolvedContactMethods {
  location?: string;
  locationIsDemo: boolean;
  phone?: string;
  phoneHref?: string;
  sampleNotice?: string;
}

/**
 * Authoritative CV resolver shared by Contact, Footer, and Homepage so all
 * routes consume the exact same validated profile document configuration.
 */
export function getAuthoritativeCvConfig(
  profile: Pick<Profile, 'resumeAsset' | 'resumeMetadata'>,
  basePath = '/',
): AuthoritativeCvConfig | undefined {
  if (!profile.resumeAsset) return undefined;
  return {
    href: assetUrl(profile.resumeAsset, basePath),
    label: profile.resumeMetadata?.label ?? 'Download CV',
    version: profile.resumeMetadata?.version,
    updatedLabel: profile.resumeMetadata?.updatedAt
      ? formatPartialDate(profile.resumeMetadata.updatedAt)
      : undefined,
  };
}

/**
 * Formats a safe `tel:` URI stripping formatting spaces/parentheses while
 * preserving a leading `+` country prefix when present.
 */
export function buildSafeTelHref(phone: string): string | undefined {
  const cleaned = phone.trim().replace(/[^\d+]/g, '');
  if (cleaned.replace(/\+/g, '').length < 7) return undefined;
  return `tel:${cleaned}`;
}

/**
 * Resolves visible contact channels from authoritative profile/site/contact
 * records, optionally applying a strictly dev-only demonstration overlay
 * ONLY when verified public fields are not yet configured.
 */
export function resolveContactMethods(
  profile: Profile,
  _site: SiteConfig,
  overview: ContactOverview,
  demoOverlay?: ContactDemoOverlay,
): ResolvedContactMethods {
  const prefs = overview.preferences;
  const locationAllowed = prefs?.showLocation ?? true;
  const phoneAllowed = prefs?.showPhone === true;

  let location: string | undefined;
  let locationIsDemo = false;

  if (locationAllowed && profile.location) {
    location = profile.location;
  } else if (demoOverlay?.location && locationAllowed) {
    location = demoOverlay.location;
    locationIsDemo = true;
  }

  const phone =
    phoneAllowed && profile.publicPhone ? profile.publicPhone : undefined;
  const phoneHref = phone ? buildSafeTelHref(phone) : undefined;

  return {
    location,
    locationIsDemo,
    phone,
    phoneHref,
    sampleNotice: locationIsDemo ? demoOverlay?.sampleNotice : undefined,
  };
}

/**
 * Returns visible collaboration categories sorted deterministically by
 * explicit `order` ascending, then immutable `id` ascending.
 */
export function getVisibleCollaborations(
  overview: ContactOverview,
): ContactCollaboration[] {
  return overview.collaborations
    .filter((item) => item.visible !== false)
    .sort((a, b) => {
      const aHas = a.order !== undefined;
      const bHas = b.order !== undefined;
      if (aHas && bHas && a.order !== b.order) return a.order! - b.order!;
      if (aHas !== bHas) return aHas ? -1 : 1;
      return a.id.localeCompare(b.id, 'en');
    });
}

/**
 * Resolves all verified public social & academic profiles for the Contact page
 * (GitHub, LinkedIn, Google Scholar, plus any verified ORCID, ResearchGate, or
 * other profile present in social.json without altering Header/Footer icons).
 */
export function getContactProfileLinks(
  socialLinks: readonly SocialRecord[],
  site: SiteConfig,
  overview: ContactOverview,
): ContactProfileLink[] {
  if (
    site.contactPreferences?.showSocial === false ||
    overview.preferences?.showSocial === false
  ) {
    return [];
  }

  return [...socialLinks]
    .sort(
      (a, b) =>
        Number(b.id === overview.primaryProfileId) -
        Number(a.id === overview.primaryProfileId),
    )
    .map((record) => ({
      record,
      iconPlatform: resolveSupportedSocialPlatform(record.platform),
    }));
}
