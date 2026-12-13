import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ResearchArchitecture from '../../src/components/research/ResearchArchitecture.astro';
import ResearchDirections from '../../src/components/research/ResearchDirections.astro';
import ResearchHero from '../../src/components/research/ResearchHero.astro';
import ResearchInterestCards from '../../src/components/research/ResearchInterestCards.astro';
import ResearchMethodology from '../../src/components/research/ResearchMethodology.astro';
import {
  getPublicResearch,
  getResearchOverview,
  getSkillsForResearch,
  hasPublicDetailPage,
  loadPortfolioFromDisk,
} from '../../src/lib/index.ts';

describe('Research page components (data-driven rendering, zero SVG/JS, content integrity)', () => {
  it('renders ResearchHero with luminous wave backdrop, CTAs, and no portrait or JS/SVG', async () => {
    const portfolio = loadPortfolioFromDisk();
    const overview = getResearchOverview(portfolio);
    const container = await AstroContainer.create();
    const html = await container.renderToString(ResearchHero, {
      props: {
        hero: overview.hero,
        basePath: '/',
      },
    });

    expect(html).toContain('Research');
    expect(html).toContain(
      'Explainable Security Intelligence for Cloud-Hosted Applications',
    );
    expect(html).toContain('href="#research-overview"');
    expect(html).toContain('href="/publications/"');
    expect(html).not.toContain('Portrait');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<script');
  });

  it('renders all four Research Interest cards from validated JSON', async () => {
    const portfolio = loadPortfolioFromDisk();
    const overview = getResearchOverview(portfolio);
    const container = await AstroContainer.create();
    const html = await container.renderToString(ResearchInterestCards, {
      props: {
        interestsSection: overview.interestsSection,
      },
    });

    expect(html).toContain('id="research-overview"');
    expect(html).toContain('AI for Security');
    expect(html).toContain('Cloud Security');
    expect(html).toContain('Explainable AI (XAI)');
    expect(html).toContain('System Performance');
    expect(html).not.toContain('<svg');
  });

  it('renders the five-stage proposed Research Methodology workflow with all stage points', async () => {
    const portfolio = loadPortfolioFromDisk();
    const overview = getResearchOverview(portfolio);
    const container = await AstroContainer.create();
    const html = await container.renderToString(ResearchMethodology, {
      props: {
        methodology: overview.methodology,
      },
    });

    expect(html).toContain('Proposed research methodology');
    expect(html).toContain('Data &amp; Threat Modeling');
    expect(html).toContain('Method Development');
    expect(html).toContain('Experimentation &amp; Evaluation');
    expect(html).toContain('Interpretability &amp; Analysis');
    expect(html).toContain('Prototype &amp; Validation');
    expect(html).toContain(
      'Precision, recall, F1-score, and false-positive rate',
    );
    expect(html).toContain('Reproducible experiments');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<script');
  });

  it('renders the three Research Directions with hierarchy labels, tags, and zero dead links when no narrative exists', async () => {
    const portfolio = loadPortfolioFromDisk();
    const overview = getResearchOverview(portfolio);
    const records = getPublicResearch(portfolio);
    const items = records.map((record) => ({
      record,
      resolvedSkills: getSkillsForResearch(portfolio, record.id),
      hasDetailPage: hasPublicDetailPage(portfolio, 'research', record.id),
    }));

    const container = await AstroContainer.create();
    const html = await container.renderToString(ResearchDirections, {
      props: {
        section: overview.directionsSection,
        items,
        basePath: '/',
      },
    });

    expect(html).toContain(
      'Explainable Anomaly Detection in Cloud Applications',
    );
    expect(html).toContain('Primary Direction');
    expect(html).toContain('Machine Learning-Based Malware Detection');
    expect(html).toContain('Complementary Area');
    expect(html).toContain('Adaptive Threat Detection');
    expect(html).toContain('Exploratory Direction');
    expect(html).toContain('Malware Analysis');
    expect(html).toContain('Concept Drift');
    // Listing-only records must not emit dead detail links.
    expect(html).not.toContain('Read research brief');
    expect(html).not.toContain('<svg');
  });

  it('renders a detail route link only when a joined Markdown narrative exists (synthetic fixture)', async () => {
    const fixtureRoot = path.resolve(
      process.cwd(),
      'tests/fixtures/synthetic-portfolio',
    );
    const portfolio = loadPortfolioFromDisk({
      dataDir: path.join(fixtureRoot, 'data'),
      contentDir: path.join(fixtureRoot, 'content'),
      assetRoot: path.join(fixtureRoot, 'assets'),
      forbidFixtureMarkers: false,
    });
    const overview = getResearchOverview(portfolio);
    const records = getPublicResearch(portfolio);
    const items = records.map((record) => ({
      record,
      resolvedSkills: getSkillsForResearch(portfolio, record.id),
      hasDetailPage: hasPublicDetailPage(portfolio, 'research', record.id),
    }));

    const container = await AstroContainer.create();
    const html = await container.renderToString(ResearchDirections, {
      props: {
        section: overview.directionsSection,
        items,
        basePath: '/',
      },
    });

    expect(html).toContain('Read research brief');
    expect(html).toContain('href="/research/explainable-ids/"');
  });

  it('renders the conceptual Research Architecture diagram with all three layers and explicit conceptual framing', async () => {
    const portfolio = loadPortfolioFromDisk();
    const overview = getResearchOverview(portfolio);
    const container = await AstroContainer.create();
    const html = await container.renderToString(ResearchArchitecture, {
      props: {
        architecture: overview.architecture,
      },
    });

    expect(html).toContain('Conceptual research architecture');
    expect(html).toContain('Input Layer');
    expect(html).toContain('Application Logs');
    expect(html).toContain('Threat Intelligence Data');
    expect(html).toContain('Security Intelligence Pipeline');
    expect(html).toContain('1. Data Preprocessing');
    expect(html).toContain('2. ML-Based Detection');
    expect(html).toContain('3. Explainability and Interpretation');
    expect(html).toContain('Output Layer');
    expect(html).toContain('Anomaly Alerts');
    expect(html).toContain('Potential Root-Cause Indicators');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<script');
  });
});
