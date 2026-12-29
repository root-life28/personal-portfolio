import fs from 'node:fs';
import path from 'node:path';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Header from '../../src/components/layout/Header.astro';
import InfoCardGrid from '../../src/components/home/InfoCardGrid.astro';
import ProjectsPageContent from '../../src/components/projects/ProjectsPageContent.astro';
import {
  ContentValidationError,
  DATA_FILE_MAP,
  getFeaturedProjects,
  getHomepageFeaturedProject,
  getExperienceStats,
  getProjectCategoryCounts,
  getProjectsOverview,
  getProjectPublications,
  getProjectTechnologies,
  getRelatedProjects,
  getPublicDetailEntries,
  getPublicExperience,
  getPublicProjects,
  getPublicProjectsByCategory,
  loadPortfolioFromDisk,
  parseJsonText,
  parseMarkdownFrontmatter,
  sortProjects,
  validatePortfolioDataset,
  type DataKey,
  type RawPortfolioInput,
} from '../../src/lib/index.ts';
import type {
  ProjectRecord,
  RawNarrativeDocument,
  ValidatedPortfolio,
} from '../../src/types/content.ts';

const SYNTHETIC_BASE_DATA = path.resolve(
  process.cwd(),
  'tests/fixtures/synthetic-portfolio/data',
);
const SHOWCASE_DIR = path.resolve(
  process.cwd(),
  'tests/fixtures/projects-showcase',
);

function loadShowcaseRaw(): {
  raw: RawPortfolioInput;
  narratives: RawNarrativeDocument[];
} {
  const raw: Partial<RawPortfolioInput> = {};
  for (const key of Object.keys(DATA_FILE_MAP) as DataKey[]) {
    const fileName = DATA_FILE_MAP[key];
    const sourcePath =
      key === 'projects'
        ? path.join(SHOWCASE_DIR, 'projects.json')
        : path.join(SYNTHETIC_BASE_DATA, fileName);
    raw[key] = parseJsonText(fileName, fs.readFileSync(sourcePath, 'utf8'));
  }

  // Clear synthetic experience.projectIds so CRUD tests can mutate showcase projects cleanly
  raw.experience = [];

  const mdPath = path.join(
    SHOWCASE_DIR,
    'content/projects/fixture-xai-cloud-anomaly.md',
  );
  const parsed = parseMarkdownFrontmatter(
    'projects/fixture-xai-cloud-anomaly.md',
    fs.readFileSync(mdPath, 'utf8'),
  );

  return {
    raw: raw as RawPortfolioInput,
    narratives: [
      {
        collection: 'projects',
        file: 'projects/fixture-xai-cloud-anomaly.md',
        slug: 'fixture-xai-cloud-anomaly',
        frontmatter: parsed.frontmatter,
        body: parsed.body,
      },
    ],
  };
}

function buildShowcasePortfolio(
  mutate?: (raw: RawPortfolioInput, narratives: RawNarrativeDocument[]) => void,
  options?: { assetRoot?: string; forbidFixtureMarkers?: boolean },
): ValidatedPortfolio {
  const { raw, narratives } = loadShowcaseRaw();
  mutate?.(raw, narratives);
  return validatePortfolioDataset(raw, narratives, {
    forbidFixtureMarkers: options?.forbidFixtureMarkers ?? false,
    assetRoot: options?.assetRoot,
  });
}

describe('Phase 5E — JSON-driven Engineering Projects architecture & CRUD', () => {
  it('computes dynamic multi-category counts without double-counting in All Projects and excludes draft records', () => {
    const portfolio = buildShowcasePortfolio();
    const overview = getProjectsOverview(portfolio);
    const publicProjects = getPublicProjects(portfolio);

    // 4 public confirmed projects (1 draft/unlisted record strictly excluded)
    expect(publicProjects).toHaveLength(4);
    expect(
      publicProjects.some((p) => p.id === 'project:fixture-hidden-draft'),
    ).toBe(false);

    const counts = getProjectCategoryCounts(
      publicProjects,
      overview.categories,
    );
    expect(counts.allCount).toBe(4);
    expect(counts.categories.find((c) => c.id === 'ai-ml')?.count).toBe(2);
    expect(counts.categories.find((c) => c.id === 'cybersecurity')?.count).toBe(
      2,
    );
    expect(counts.categories.find((c) => c.id === 'cloud-systems')?.count).toBe(
      2,
    );
    expect(counts.categories.find((c) => c.id === 'quant-trading')?.count).toBe(
      2,
    );

    // Multi-category filtering matches accurately
    const aiProjects = getPublicProjectsByCategory(portfolio, 'ai-ml');
    expect(aiProjects.map((p) => p.id)).toEqual([
      'project:fixture-xai-cloud-anomaly',
      'project:fixture-adaptive-signal-engine',
    ]);
  });

  it('supports adding, updating, hiding, restoring, featuring (multiple), reordering, and deleting projects via JSON only', () => {
    // 1. Add a new project + feature a second project (testing multiple featured projects in deterministic order)
    const afterAdd = buildShowcasePortfolio((raw) => {
      const list = raw.projects as ProjectRecord[];
      list[2]!.featured = true;
      list[2]!.order = 0; // Should sort ahead of order=1 featured project!
      list.push({
        id: 'project:fixture-new-scanner',
        slug: 'fixture-new-scanner',
        title: 'SYNTHETIC_FIXTURE Cloud Policy Scanner',
        summary: 'SYNTHETIC_FIXTURE IAM verification utility.',
        stage: 'active',
        categories: ['cybersecurity', 'cloud-systems'],
        technologies: ['Go', 'AWS'],
        startDate: '2026-09',
        status: 'published',
        visibility: 'public',
        featured: false,
        order: 5,
        verification: { state: 'confirmed', confirmedAt: '2026-12-01' },
      });
    });

    expect(getPublicProjects(afterAdd)).toHaveLength(5);
    const featured = getFeaturedProjects(afterAdd);
    expect(featured.map((p) => p.id)).toEqual([
      'project:fixture-cloud-bridge-orchestrator',
      'project:fixture-xai-cloud-anomaly',
    ]);
    // Homepage automatically synchronizes with the top featured project
    expect(getHomepageFeaturedProject(afterAdd)?.id).toBe(
      'project:fixture-cloud-bridge-orchestrator',
    );

    // 2. Update a project's title, description, technologies, status, thumbnail, links, and categories
    const afterUpdate = buildShowcasePortfolio(
      (raw) => {
        delete (raw.profile as Record<string, unknown>).portrait;
        const list = raw.projects as ProjectRecord[];
        list[1]!.title = 'Updated Signal Platform';
        list[1]!.summary = 'Updated summary for signal analytics.';
        list[1]!.stage = 'completed';
        list[1]!.technologies = ['Python', 'Rust'];
        list[1]!.categories = ['ai-ml', 'cloud-systems'];
        list[1]!.thumbnail = {
          src: 'projects/ai-ml.png',
          alt: 'Updated AI/ML thumbnail',
        };
        list[1]!.repositoryUrl = 'https://github.com/example/updated-signal';
        // Also verify category addition and renaming via projects-overview.json
        const overview = raw.projectsOverview as {
          categories: { id: string; label: string; icon: string }[];
        };
        overview.categories[0]!.label = 'AI & Machine Learning';
        overview.categories.push({
          id: 'systems-research',
          label: 'Systems Research',
          icon: 'cog',
        });
        list[2]!.categories = ['cloud-systems', 'systems-research'];
      },
      { assetRoot: path.resolve(process.cwd(), 'src/assets') },
    );
    const updated = getPublicProjects(afterUpdate).find(
      (p) => p.id === 'project:fixture-adaptive-signal-engine',
    )!;
    expect(updated.title).toBe('Updated Signal Platform');
    expect(updated.stage).toBe('completed');
    expect(updated.thumbnail?.src).toBe('projects/ai-ml.png');
    expect(updated.categories).toEqual(['ai-ml', 'cloud-systems']);
    expect(getProjectTechnologies(afterUpdate, updated)).toEqual([
      'Python',
      'Rust',
    ]);
    const updatedCounts = getProjectCategoryCounts(
      getPublicProjects(afterUpdate),
      getProjectsOverview(afterUpdate).categories,
    );
    expect(updatedCounts.categories.find((c) => c.id === 'ai-ml')?.label).toBe(
      'AI & Machine Learning',
    );
    expect(
      updatedCounts.categories.find((c) => c.id === 'systems-research')?.count,
    ).toBe(1);

    // 3. Hide a project (status: 'draft') -> automatically removed from public selectors, counts, and homepage
    const afterHide = buildShowcasePortfolio((raw) => {
      const list = raw.projects as ProjectRecord[];
      list[0]!.status = 'draft';
    });
    expect(getPublicProjects(afterHide)).toHaveLength(3);
    expect(getFeaturedProjects(afterHide)).toHaveLength(0);
    expect(getHomepageFeaturedProject(afterHide)?.id).toBe(
      'project:fixture-adaptive-signal-engine',
    );

    // 4. Delete a project (and its narrative) -> cleanly removed across all sections
    const afterDelete = buildShowcasePortfolio((raw, narratives) => {
      raw.projects = (raw.projects as ProjectRecord[]).filter(
        (p) => p.id !== 'project:fixture-xai-cloud-anomaly',
      );
      narratives.length = 0;
    });
    expect(getPublicProjects(afterDelete)).toHaveLength(3);
    expect(getPublicDetailEntries(afterDelete, 'projects', '/')).toHaveLength(
      0,
    );
    expect(getHomepageFeaturedProject(afterDelete)?.id).toBe(
      'project:fixture-adaptive-signal-engine',
    );
  });

  it('sorts projects deterministically by featured, newest, oldest, and title', () => {
    const portfolio = buildShowcasePortfolio();
    const publicProjects = getPublicProjects(portfolio);

    expect(sortProjects(publicProjects, 'featured')[0]?.id).toBe(
      'project:fixture-xai-cloud-anomaly',
    );
    expect(sortProjects(publicProjects, 'newest')[0]?.id).toBe(
      'project:fixture-xai-cloud-anomaly',
    );
    expect(sortProjects(publicProjects, 'oldest')[0]?.id).toBe(
      'project:fixture-structure-backtester',
    );
    expect(sortProjects(publicProjects, 'title').map((p) => p.title)).toEqual([
      'Adaptive Signal Analytics Engine',
      'Deterministic Market Structure Analyzer',
      'Distributed Bridge Orchestrator',
      'Explainable Anomaly Detection in Cloud Applications',
    ]);
  });

  it('rejects quantitative results without evidence, unknown categories, duplicate IDs/slugs, invalid URLs, missing thumbnails, and orphaned narratives', () => {
    // Missing evidence on published quantitative results (even when project verification.state === 'confirmed')
    expect(() =>
      buildShowcasePortfolio((raw) => {
        const list = raw.projects as Record<string, unknown>[];
        const first = list[0]!;
        first.results = {
          metrics: [{ value: '99%', label: 'Unverified Metric' }],
          verifiedAt: '2026-12-01',
          evidence: [],
        };
      }),
    ).toThrow(ContentValidationError);

    // Unknown category not configured in projects-overview.json
    expect(() =>
      buildShowcasePortfolio((raw) => {
        const list = raw.projects as ProjectRecord[];
        list[1]!.categories = ['non-existent-category'];
      }),
    ).toThrow(/Unknown project category/);

    // Duplicate ID
    expect(() =>
      buildShowcasePortfolio((raw) => {
        const list = raw.projects as ProjectRecord[];
        list.push({ ...list[1]!, slug: 'unique-slug-copy' });
      }),
    ).toThrow(/Duplicate global ID/);

    // Duplicate slug
    expect(() =>
      buildShowcasePortfolio((raw) => {
        const list = raw.projects as ProjectRecord[];
        list.push({ ...list[1]!, id: 'project:fixture-unique-id' });
      }),
    ).toThrow(/Duplicate slug/);

    // Invalid URL scheme
    expect(() =>
      buildShowcasePortfolio((raw) => {
        const list = raw.projects as Record<string, unknown>[];
        list[1]!.demoUrl = 'javascript:alert(1)';
      }),
    ).toThrow(ContentValidationError);

    // Missing thumbnail asset on disk
    expect(() =>
      buildShowcasePortfolio(
        (raw) => {
          const list = raw.projects as ProjectRecord[];
          list[1]!.thumbnail = {
            src: 'projects/does-not-exist-thumbnail.png',
            alt: 'Missing thumbnail',
          };
        },
        { assetRoot: path.resolve(process.cwd(), 'src/assets') },
      ),
    ).toThrow(
      /Referenced local asset "projects\/does-not-exist-thumbnail\.png" does not exist/,
    );

    // Deleting a project without deleting its case study narrative fails with orphaned narrative error
    expect(() =>
      buildShowcasePortfolio((raw) => {
        raw.projects = (raw.projects as ProjectRecord[]).filter(
          (p) => p.id !== 'project:fixture-xai-cloud-anomaly',
        );
      }),
    ).toThrow(/Orphaned narrative/);
  });

  it('renders ProjectsPageContent for both populated synthetic fixtures and an empty dataset with zero SVGs or placeholder links, and synchronizes Homepage card', async () => {
    const container = await AstroContainer.create();

    // 1. Populated synthetic render
    const syntheticPortfolio = buildShowcasePortfolio();
    const populatedHtml = await container.renderToString(ProjectsPageContent, {
      props: { portfolio: syntheticPortfolio, basePath: '/' },
    });

    expect(populatedHtml).toContain('Engineering Projects');
    expect(populatedHtml).toContain(
      'Explainable Anomaly Detection in Cloud Applications',
    );
    expect(populatedHtml).toContain('System Architecture');
    expect(populatedHtml).toContain('Fixture Benchmark Metrics');
    expect(populatedHtml).toContain('Fixture Benchmark Report');
    expect(populatedHtml).toContain('Adaptive Signal Analytics Engine');
    expect(populatedHtml).toContain('Distributed Bridge Orchestrator');
    expect(populatedHtml).not.toContain('Hidden Draft Prototype');
    expect(populatedHtml).not.toContain('<svg');
    expect(populatedHtml).not.toContain('href="#"');

    // Homepage InfoCardGrid synchronization check with synthetic portfolio
    const homepageHtml = await container.renderToString(InfoCardGrid, {
      props: {
        profile: syntheticPortfolio.dataset.profile,
        interests: [],
        publications: [],
        projects: [
          ...getFeaturedProjects(syntheticPortfolio),
          ...getPublicProjects(syntheticPortfolio).filter((p) => !p.featured),
        ],
        experience: [],
        education: [],
        certifications: [],
        awards: [],
        memberships: [],
        basePath: '/',
      },
    });
    expect(homepageHtml).toContain(
      'Explainable Anomaly Detection in Cloud Applications',
    );

    // 2. An empty dataset hides filters/sorting and shows Coming Soon
    const emptyPortfolio = buildShowcasePortfolio((raw, narratives) => {
      raw.projects = [];
      narratives.length = 0;
      raw.projectsOverview = JSON.parse(
        fs.readFileSync('src/data/projects-overview.json', 'utf8'),
      );
    });

    const emptyProdHtml = await container.renderToString(ProjectsPageContent, {
      props: { portfolio: emptyPortfolio, basePath: '/' },
    });
    expect(emptyProdHtml).toContain('Engineering Projects');
    expect(emptyProdHtml).toContain('Engineering Projects — Coming Soon');
    expect(emptyProdHtml).toContain(
      'Selected engineering projects, technical implementations, and research prototypes will be showcased here.',
    );
    expect(emptyProdHtml).not.toContain('data-project-category');
    expect(emptyProdHtml).not.toContain('data-projects-sort');
    expect(emptyProdHtml).not.toContain('AWAITING VERIFIED ENTRIES');
    expect(emptyProdHtml).not.toContain('SYNTHETIC_FIXTURE');
    expect(emptyProdHtml).not.toContain('98.4%');
    expect(emptyProdHtml).not.toContain('<svg');
    expect(emptyProdHtml).not.toContain('href="#"');

    // Verify card title appears ABOVE domain subtitle in rendered ProjectCard markup
    const titlePos = populatedHtml.indexOf('Adaptive Signal Analytics Engine');
    const subtitlePos = populatedHtml.indexOf(
      'Quantitative Analysis · ML · Risk Controls',
    );
    expect(titlePos).toBeGreaterThan(-1);
    expect(subtitlePos).toBeGreaterThan(titlePos);
  });

  it('handles single-project (non-featured & featured), architecture/results removal, and dev preview Projects nav highlight cleanly', async () => {
    const container = await AstroContainer.create();

    // 1. Single non-featured project: filters appear automatically, no Featured section, grid uses "All Projects"
    const singleNonFeatured = buildShowcasePortfolio((raw, narratives) => {
      const list = raw.projects as ProjectRecord[];
      raw.projects = [list[1]!];
      narratives.length = 0;
    });
    const singleGridHtml = await container.renderToString(ProjectsPageContent, {
      props: { portfolio: singleNonFeatured, basePath: '/' },
    });
    expect(singleGridHtml).toContain('data-project-category="all"');
    expect(singleGridHtml).toContain('data-projects-sort');
    expect(singleGridHtml).toContain('Showing 1 project');
    expect(singleGridHtml).not.toContain('data-featured-projects-section');
    expect(singleGridHtml).toContain('All Projects</h2>');
    expect(singleGridHtml).toContain('Adaptive Signal Analytics Engine');

    // 2. Single featured project with architecture & results removed: adapts cleanly to thumbnail fallback without More Projects grid
    const singleFeaturedFallback = buildShowcasePortfolio((raw) => {
      const list = raw.projects as ProjectRecord[];
      const featuredOnly: ProjectRecord = { ...list[0]! };
      delete featuredOnly.architecture;
      delete featuredOnly.results;
      raw.projects = [featuredOnly];
    });
    const singleFeaturedHtml = await container.renderToString(
      ProjectsPageContent,
      {
        props: { portfolio: singleFeaturedFallback, basePath: '/' },
      },
    );
    expect(singleFeaturedHtml).toContain('data-project-category="all"');
    expect(singleFeaturedHtml).toContain('data-featured-projects-section');
    expect(singleFeaturedHtml).not.toContain('data-projects-grid-section');
    expect(singleFeaturedHtml).not.toContain(
      'aria-label="System Architecture"',
    );
    expect(singleFeaturedHtml).not.toContain('Fixture Benchmark Metrics');
    expect(singleFeaturedHtml).toContain('pub-thumb-frame');
    expect(singleFeaturedHtml).toContain('Showing 1 project');

    // 3. Header activePath override highlights Projects on dev preview
    const headerHtml = await container.renderToString(Header, {
      props: {
        ownerName: 'Md Muzahidul Islam',
        currentPath: '/projects/',
        basePath: '/',
      },
    });
    expect(headerHtml).toMatch(/href="\/projects\/"[^>]*aria-current="page"/);
  });

  it('validates local dev demo dataset (6 projects, 1 featured, 5 distinct thumbnails, 3 case studies, illustrative metrics, homepage sync) and isolates it from production', async () => {
    const demoPortfolio = loadPortfolioFromDisk({ useDevProjectsDemo: true });
    const publicDemoProjects = getPublicProjects(demoPortfolio);
    const featuredDemo = getFeaturedProjects(demoPortfolio);
    const regularDemo = publicDemoProjects.filter((p) => !p.featured);

    expect(publicDemoProjects).toHaveLength(6);
    expect(featuredDemo).toHaveLength(1);
    expect(featuredDemo[0]?.title).toBe(
      'Explainable Anomaly Detection in Cloud Applications',
    );
    expect(featuredDemo[0]?.results?.framingLabel).toBe('ILLUSTRATIVE DEMO');
    expect(regularDemo).toHaveLength(5);

    // Every regular demo card uses a distinct local technical thumbnail and no fabricated GitHub/demo URLs
    const regularThumbs = new Set(regularDemo.map((p) => p.thumbnail?.src));
    expect(regularThumbs.size).toBe(5);
    for (const proj of publicDemoProjects) {
      expect(proj.repositoryUrl).toBeUndefined();
      expect(proj.demoUrl).toBeUndefined();
    }

    // Dynamic category counts across the 6 demo projects
    const counts = getProjectCategoryCounts(
      publicDemoProjects,
      getProjectsOverview(demoPortfolio).categories,
    );
    expect(counts.allCount).toBe(6);
    expect(counts.categories.find((c) => c.id === 'ai-ml')?.count).toBe(4);
    expect(counts.categories.find((c) => c.id === 'cybersecurity')?.count).toBe(
      3,
    );
    expect(counts.categories.find((c) => c.id === 'cloud-systems')?.count).toBe(
      3,
    );
    expect(counts.categories.find((c) => c.id === 'quant-trading')?.count).toBe(
      1,
    );

    // At least two sample case studies resolve to detail routes
    const demoDetailEntries = getPublicDetailEntries(
      demoPortfolio,
      'projects',
      '/',
    );
    expect(demoDetailEntries.length).toBeGreaterThanOrEqual(2);

    // Homepage featured project synchronizes with the active local demo dataset
    expect(getHomepageFeaturedProject(demoPortfolio)?.id).toBe(
      'project:demo-xai-cloud-anomaly',
    );

    // Render shared ProjectsPageContent with demo dataset and verify zero SVGs / clear illustrative label
    const container = await AstroContainer.create();
    const demoHtml = await container.renderToString(ProjectsPageContent, {
      props: {
        portfolio: demoPortfolio,
        basePath: '/',
        previewBadgeLabel: 'LOCAL DEMO DATA',
        previewNotice: 'Development-only preview.',
      },
    });
    expect(demoHtml).toContain('LOCAL DEMO DATA');
    expect(demoHtml).toContain('ILLUSTRATIVE DEMO');
    expect(demoHtml).toContain('Intelligent Document Processing');
    expect(demoHtml).toContain('Cloud Infrastructure Monitor');
    expect(demoHtml).toContain('Malware Analysis Engine');
    expect(demoHtml).toContain('Distributed Task Processing System');
    expect(demoHtml).toContain('Quantitative Analytics Platform');
    expect(demoHtml).not.toContain('<svg');

    // Production loader strictly rejects demo IDs if ever placed in production data
    expect(() =>
      loadPortfolioFromDisk({
        useDevProjectsDemo: true,
        forbidFixtureMarkers: true,
      }),
    ).toThrow(ContentValidationError);

    expect(
      getPublicProjects(loadPortfolioFromDisk()).some((p) =>
        p.id.startsWith('project:demo-'),
      ),
    ).toBe(false);
  });

  it('publishes six real projects with case studies, repositories, evidence, themed thumbnails, and relationships', async () => {
    const portfolio = loadPortfolioFromDisk();
    const projects = getPublicProjects(portfolio);
    expect(projects.map((p) => p.slug)).toEqual([
      'malmem-family-holdout',
      'web-request-anomaly',
      'csf-malware-triage',
      'alert-explain',
      'alarm-budget',
      'awv-ecc',
    ]);
    expect(getFeaturedProjects(portfolio).map((p) => p.slug)).toEqual([
      'malmem-family-holdout',
    ]);
    expect(getHomepageFeaturedProject(portfolio)?.slug).toBe(
      'malmem-family-holdout',
    );
    expect(getPublicDetailEntries(portfolio, 'projects', '/')).toHaveLength(6);

    for (const project of projects) {
      const repo = `https://github.com/root-life28/${project.slug}`;
      expect(project.repositoryUrl).toBe(repo);
      expect(
        project.results?.evidence.some((e) => e.url.startsWith(`${repo}/`)),
      ).toBe(true);
      expect(project.results?.note).toBeTruthy();
      // No creation or development dates are claimed.
      expect(project.startDate ?? project.updatedDate).toBeUndefined();
      const light = project.thumbnail!.src.replace('.png', '-light.png');
      expect(fs.existsSync(path.resolve('src/assets', light))).toBe(true);
      expect(portfolio.narratives.get(project.id)?.body).toContain(
        '## Limitations and Research Status',
      );
      expect(getRelatedProjects(portfolio, project)).toHaveLength(
        project.relatedProjects?.length ?? 0,
      );
    }

    const holdout = projects[0]!;
    const [publication] = getProjectPublications(portfolio, holdout);
    expect(publication?.url).toBe(
      'https://doi.org/10.1109/ICCIT68739.2025.11490479',
    );
    expect(publication?.note).toContain('has not been peer reviewed');

    // Project links must stay in step with the publication record's own DOI.
    for (const project of projects) {
      for (const link of getProjectPublications(portfolio, project)) {
        expect(link.url).toBe(`https://doi.org/${link.publication.doi}`);
        expect(link.publication.publicationState).toBe('published');
      }
    }

    // Independent repositories never count as employment projects.
    expect(
      getExperienceStats(portfolio, getPublicExperience(portfolio))
        .projectCount,
    ).toBe(0);

    const container = await AstroContainer.create();
    const html = await container.renderToString(ProjectsPageContent, {
      props: { portfolio, basePath: '/' },
    });
    expect(html).toContain('Showing all 6 projects');
    expect(html).toContain('data-project-category="explainable-ai"');
    // Configured categories without projects are not offered as filters.
    expect(html).not.toContain('data-project-category="quant-trading"');
    expect(html).not.toMatch(/data-sample-|LOCAL DEMO DATA|Coming Soon|<svg/);
  });

  it('rejects unknown, duplicate, and self-referencing project relationships', () => {
    const withRelated = (ids: string[]) => () =>
      buildShowcasePortfolio((raw) => {
        const list = raw.projects as ProjectRecord[];
        list[1]!.relatedProjects = ids.map((projectId) => ({
          projectId,
          relation: 'Fixture relation.',
        }));
      });
    const own = 'project:fixture-adaptive-signal-engine';
    const other = 'project:fixture-xai-cloud-anomaly';
    expect(withRelated([other])).not.toThrow();
    expect(withRelated(['project:missing'])).toThrow(/does not exist/);
    expect(withRelated([own])).toThrow(/related to itself/);
    expect(withRelated([other, other])).toThrow(ContentValidationError);
    expect(() =>
      buildShowcasePortfolio((raw) => {
        const list = raw.projects as ProjectRecord[];
        list[1]!.relatedPublications = [
          {
            publicationId: 'publication:missing',
            url: 'https://doi.org/10.1000/x',
          },
        ];
      }),
    ).toThrow(/does not exist in publications.json/);
  });
});
