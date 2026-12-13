import { getPortfolio } from '../lib/content.ts';
import { assetUrl } from '../lib/urls.ts';
export function GET(): Response {
  const site = getPortfolio().dataset.site;
  return new Response(
    `User-agent: *\nAllow: ${site.basePath}\nSitemap: ${site.canonicalOrigin}${assetUrl('sitemap.xml', site.basePath)}\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
}
