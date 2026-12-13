import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import AboutHero from '../../src/components/about/AboutHero.astro';
import { loadPortfolioFromDisk } from '../../src/lib/content.ts';
import { getSitemapUrls } from '../../src/lib/sitemap.ts';
import { canonicalUrl } from '../../src/lib/urls.ts';

describe('Preview release content and metadata integrity', () => {
  it('bundles a portrait using the same assets-relative path accepted by validation', async () => {
    const portfolio = loadPortfolioFromDisk();
    const profile = {
      ...portfolio.dataset.profile,
      portrait: {
        src: 'images/hero-wave-fallback.png',
        alt: 'Synthetic portrait-path regression fixture',
      },
    };
    const container = await AstroContainer.create();
    const html = await container.renderToString(AboutHero, {
      props: { profile },
    });
    expect(html).toContain('Synthetic portrait-path regression fixture');
    expect(html).not.toContain('src="/images/hero-wave-fallback.png"');
    expect(html).not.toContain('Portrait photograph pending');
  });

  it('includes public narrative routes and excludes draft or metadata-only records from sitemap', () => {
    const portfolio = loadPortfolioFromDisk();
    const record = portfolio.dataset.publications[0]!;
    portfolio.narratives = new Map([
      [
        record.id,
        {
          recordId: record.id,
          collection: 'publications',
          file: 'synthetic.md',
          slug: 'synthetic',
          body: 'Synthetic test fixture only.',
        },
      ],
    ]);
    const url = `https://muzahidul.xyz/publications/${record.slug}/`;
    expect(getSitemapUrls(portfolio)).toContain(url);
    record.status = 'draft';
    expect(getSitemapUrls(portfolio)).not.toContain(url);
    expect(getSitemapUrls(portfolio)).toHaveLength(8);
    expect(getSitemapUrls(portfolio).join(' ')).not.toMatch(
      /design-system|404|demo/,
    );
  });

  it('does not double-prefix a project-path canonical', () => {
    const site = {
      ...loadPortfolioFromDisk().dataset.site,
      basePath: '/portfolio/',
    };
    expect(canonicalUrl('/portfolio/about/', site)).toBe(
      'https://muzahidul.xyz/portfolio/about/',
    );
  });
});
