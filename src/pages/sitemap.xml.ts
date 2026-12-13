import { getPortfolio } from '../lib/content.ts';
import { getPreviewModeConfig, getPreviewRoutes } from '../lib/preview-mode.ts';
import { escapeXml, getSitemapUrls } from '../lib/sitemap.ts';
export function GET(): Response {
  const urls = getSitemapUrls(
    getPortfolio(),
    getPreviewRoutes(getPreviewModeConfig()),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${escapeXml(url)}</loc></url>`).join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
}
