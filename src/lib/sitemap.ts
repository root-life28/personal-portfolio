import { PRIMARY_NAV_ITEMS } from './navigation.ts';
import { getPublicDetailEntries } from './selectors.ts';
import { canonicalUrl, detailRoute } from './urls.ts';
import { NARRATIVE_COLLECTIONS } from '../schemas/narratives.ts';
import type { ValidatedPortfolio } from '../types/content.ts';

export function getSitemapUrls(portfolio: ValidatedPortfolio): string[] {
  const site = portfolio.dataset.site;
  return [
    ...new Set([
      ...PRIMARY_NAV_ITEMS.map((item) => canonicalUrl(item.route, site)),
      ...NARRATIVE_COLLECTIONS.flatMap((collection) =>
        getPublicDetailEntries(portfolio, collection).map((entry) =>
          canonicalUrl(detailRoute(collection, entry.record.slug), site),
        ),
      ),
    ]),
  ];
}

export function escapeXml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
      })[char]!,
  );
}
