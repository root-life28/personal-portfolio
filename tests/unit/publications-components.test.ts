import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import PublicationCard from '../../src/components/publications/PublicationCard.astro';
import PublicationFilters from '../../src/components/publications/PublicationFilters.astro';
import PublicationsHero from '../../src/components/publications/PublicationsHero.astro';
import {
  buildBibTeX,
  getPublicationMetrics,
  getPublicPublicationsByRelevance,
  loadPortfolioFromDisk,
} from '../../src/lib/index.ts';

describe('Publications components and bibliographic helpers', () => {
  it('renders PublicationsHero with dated Google Scholar metrics and confirmed Scholar link (omitting cleanly when unset)', async () => {
    const portfolio = loadPortfolioFromDisk();
    const metrics = getPublicationMetrics(portfolio);
    const container = await AstroContainer.create();
    const html = await container.renderToString(PublicationsHero, {
      props: {
        metrics,
        scholarUrl: portfolio.dataset.social.find(
          (record) => record.id === 'social:google-scholar',
        )?.url,
      },
    });

    expect(html).toContain('Research Publications');
    expect(html).toContain('11');
    expect(html).toContain('180');
    expect(html).toContain('h-index');
    expect(html).toContain('i10-index');
    expect(html).toContain('Dec 13, 2026');
    expect(html).toContain('data-social-icon="google-scholar"');
    expect(html).toContain(
      'href="https://scholar.google.com/citations?user=tl-6nl0AAAAJ&amp;hl=en"',
    );
    expect(html).not.toContain('href="#"');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<script');

    const { profileUrl: _unused, ...metricsWithoutUrl } = metrics;
    void _unused;
    const htmlWithoutUrl = await container.renderToString(PublicationsHero, {
      props: { metrics: metricsWithoutUrl },
    });
    expect(htmlWithoutUrl).not.toContain('data-social-icon="google-scholar"');
    expect(htmlWithoutUrl).not.toContain('href="#"');
  });

  it('renders verified DOI, Publisher link, BibTeX button, citations, and highlighted owner author for published papers', async () => {
    const portfolio = loadPortfolioFromDisk();
    const publications = getPublicPublicationsByRelevance(portfolio);
    const xaiPaper = publications.find(
      (p) => p.id === 'publication:xai-cloud-bi-compliance-2023',
    )!;

    const bibtex = buildBibTeX(xaiPaper);
    expect(bibtex).toContain('@article{');
    expect(bibtex).toContain('doi = {10.63125/5etfhh77}');

    const container = await AstroContainer.create();
    const html = await container.renderToString(PublicationCard, {
      props: { publication: xaiPaper, hasDetailPage: false, basePath: '/' },
    });

    expect(html).toContain('47');
    expect(html).toContain('Citations');
    expect(html).toContain('href="https://doi.org/10.63125/5etfhh77"');
    expect(html).toContain('data-copy-label');
    expect(html).toContain('Copy BibTeX');
    expect(html).toContain('data-thumbnail-category="explainable-ai"');
    expect(html).toContain('pub-card-featured');
    expect(html).not.toContain('surface-card-accent');
    expect(html).toContain(
      '<strong class="font-semibold text-text-primary">Md Muzahidul Islam</strong>',
    );
    expect(html).not.toContain('<svg');
  });

  it('handles missing DOI and unset citation counts honestly without showing 0 Citations or fake BibTeX', async () => {
    const portfolio = loadPortfolioFromDisk();
    const publications = getPublicPublicationsByRelevance(portfolio);
    const adasynPaper = publications.find(
      (p) => p.id === 'publication:adasyn-breast-cancer-models-2025',
    )!;

    expect(buildBibTeX(adasynPaper)).toBeUndefined();

    const container = await AstroContainer.create();
    const html = await container.renderToString(PublicationCard, {
      props: { publication: adasynPaper, hasDetailPage: false, basePath: '/' },
    });

    expect(html).toContain('DOI pending publisher confirmation');
    expect(html).toContain('accepted');
    expect(html).not.toContain('0 Citations');
    expect(html).not.toContain('Copy BibTeX');
    expect(html).not.toContain('href="#"');
  });

  it('renders PublicationFilters with accessible labels and live result count without SVG', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(PublicationFilters, {
      props: {
        types: ['conference-paper', 'journal-article'],
        topics: ['Cybersecurity', 'Explainable AI', 'Malware Detection'],
        years: ['2025', '2024', '2023', '2022'],
        totalCount: 11,
      },
    });

    expect(html).toContain('Search publications...');
    expect(html).toContain('All Types');
    expect(html).toContain('All Topics');
    expect(html).toContain('All Years');
    expect(html).toContain('Sort: Relevance');
    expect(html).toContain('Sort: Most Cited');
    expect(html).toContain('Showing all 11 publications');
    expect(html).not.toContain('<svg');
  });
});
