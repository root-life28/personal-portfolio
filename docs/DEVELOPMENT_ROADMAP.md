# Development roadmap

Each phase requires explicit approval before it starts. Finishing a phase, documenting a future phase, or discovering missing input is not permission to implement the next one. Keep validation proportional to the work; Phase 0 requires documentation checks, not application tests.

| Phase | Scope | Acceptance criteria and exit gate |
| --- | --- | --- |
| 0 — Definition and architecture | Inspect workspace; create seven planning documents and permanent agent instructions. | Eight requested files present; architecture, content, design, CI/CD, tests, risks, questions, and boundaries documented; no dependencies or application code. Report completion and stop. |
| 1 — Toolchain and static foundation | Verify stable versions and compatibility; approve runtime/package baseline; initialize minimal Astro strict-TypeScript project; configure Tailwind, lint/format, Vitest, and Playwright; establish a minimal static build and test harness. | Compatibility matrix with source links and verified date; one lockfile; reproducible install, type/lint/format checks, representative harness tests, and static build pass. No full portfolio pages, invented content, DNS, or deployment. |
| 2 — Validated content layer | Implement Zod contracts, derived TS types/interfaces, JSON loading, selectors, narrative loading, joins, and built-content validation. Ingest only supplied/confirmed facts. | Valid data passes; malformed fields, duplicate IDs/slugs, bad references/dates, and orphan bodies fail clearly; unpublished records excluded; add-entry workflow demonstrated using labeled test fixtures outside production data. |
| 3 — Design system and core pages | Review references/assets; implement reusable shell, typography, responsive patterns, eight main pages, SEO shell, and custom 404 using the content layer. | Owner approves visual direction; all eight routes work without JS; no fake claims or dummy links; responsive, keyboard, contrast, and initial accessibility checks pass. Missing real content is disclosed, never fabricated. |
| 4 — Detail pages and enhancements | Implement automatic research/publication/project detail routes; add justified filters, restrained Motion effects, and deferred Three.js visualization. | New records/bodies generate routes without component edits; detail links match generated pages; filters remain usable; motion, WebGL failure, pause, no-JS, and performance budgets verified. Owner accepts representative details. |
| 5 — Release hardening and CI | Implement separate validation/deployment workflow definitions, full tests, content review, SEO, links, accessibility, and performance checks. Deployment remains disabled until authorization. | Exact revision passes complete gate; workflows reviewed for branch/environment permissions; dependency/license/security review complete; content/assets approved; production inputs and rollback procedure documented. No live deployment in this phase. |
| 6 — Authorized production launch | Configure confirmed GitHub Pages repository/environment/domain and HTTPS; enable deployment; perform smoke checks. | Explicit launch authorization; approved production branch only; tested artifact deployed; HTTPS, direct routes, 404, metadata, and assets verified; recovery path recorded. DNS changes and remote pushes require explicit scope authorization. |
| 7 — Optional expansion | Technical blog, additional case studies, or static research demonstrations under separately approved scope. | Each feature has content, accessibility, performance, testing, and privacy criteria before implementation; static hosting compatibility retained. |

## Phase 1 proposed work package

Before installing, verify Astro, supported Node LTS, TypeScript, Tailwind integration, React integration, MDX integration, Three.js, Motion, Zod/Astro schema compatibility, Vitest, Playwright/browser binaries, ESLint, and Prettier compatibility using official documentation and package metadata. Record exact stable versions and relevant peer constraints. This is verification of the intended stack, not a requirement to install every package immediately.

Install only the foundation packages used in this phase. Defer React/Three.js/Motion/MDX integrations until needed unless the compatibility proof requires a focused check. Choose a single Zod strategy compatible with Astro's installed version. Prove a static build and a small, meaningful test harness before adding professional pages. Do not commit generated output, dependency directories, or browser reports.

Clarify repository owner/name and desired production branch before configuring GitHub workflows. Git initialization and remote operations are distinct actions, not implied by Phase 0. Domain, reference images, portrait, and professional content are not blockers to toolchain planning, but become blockers for final visual/content/deployment acceptance in their respective phases.

## Phase 0 acceptance checklist

- [x] Workspace inspected before writing: empty directory, no Git repository, no ancestor instructions found in checked paths.
- [x] Eight requested documentation files created; no application scaffold.
- [x] Objectives, audiences, all eight pages, and 404 documented.
- [x] Static architecture, folder structure, routes, and component boundaries specified.
- [x] Metadata ownership, validation, types, controls, joins, and relationships specified.
- [x] Visual, responsive, motion, accessibility, and performance strategy documented.
- [x] Testing, security, CI/CD, custom-domain deployment, and verification planned.
- [x] Phase gates, tradeoffs, risks, unresolved inputs, and permanent engineering rules recorded.
- [x] No fabricated professional records, installed dependencies, implementation, deployment, DNS changes, or remote pushes.
- [x] Owner approved Phase 1 separately on 2026-12-12.

## Phase 1 authorization and scope refinements

The Phase 1 request authorizes local Git initialization on `main`, local `origin` remote configuration (`https://github.com/root-life28/personal-portfolio.git`), and a local closeout commit after successful checks, security verification under `SEC-001`, and confirmed Git author identity. It does not authorize pushing, GitHub Actions configuration, DNS changes, deployment, or Phase 2. Use npm; defer direct React, Three.js, Motion, Zod, and MDX dependencies. Begin browser testing with Chromium desktop/mobile only; additional engines and full release-hardening checks remain later-phase work. These explicit instructions supersede the broader future-stack verification proposal above.

## Phase 1 implementation status — 2026-12-12

- [x] Reviewed all eight Phase 0 documents and inspected the macOS arm64 environment; verified Node.js `v26.15.0` Active LTS (`Lithium`) against official release data.
- [x] Verified/pinned compatible stable direct dependencies and Node/npm declarations.
- [x] User explicitly approved upstream transitive prereleases; exact exceptions are recorded in DECISIONS.md.
- [x] Initialized local `main`, configured the user-supplied author name locally, configured authorized remote `origin`, preserved Phase 0 documents, and preserved existing Codex checkpoint refs.
- [x] Created minimal static Astro layout/status page, Tailwind Vite integration scoped to `src/`, strict TypeScript, lint/format/editor settings, and README.
- [x] Installed Chromium in the standard local Playwright cache and updated no-JavaScript E2E tests to use configured `baseURL` while preserving desktop/mobile viewport emulation; replaced internal Astro runtime type import with public `astro/container`-derived typing and documented `experimental_AstroContainer` maintenance risk.
- [x] Verified clean `npm ci` and complete quality gates (`check`, `lint`, `format:check`, `test:unit`, `build`, `test:e2e`, `validate`), including 2 unit tests and 4 Chromium browser tests.
- [x] Measured freshly verified production output: 5,475 bytes total (2,090 bytes gzip), 488 bytes HTML (341 gzip), 4,987 bytes CSS (1,749 gzip), 0 bytes client JavaScript.
- [x] Re-verified `npm audit --json`, upstream registry metadata, prereleases, deprecations, secret patterns, and ignore coverage under owner-approved `SEC-001` (three underlying moderate advisories affecting four dependency nodes; exit 1, not a zero-finding audit). See [SECURITY_EXCEPTIONS.md](SECURITY_EXCEPTIONS.md).
- [x] Phase 1 technical implementation and validation approved by owner (2026-12-13) under `SEC-001`.
- [ ] Pending administrative task — Git author email & initial commit: configure owner-supplied GitHub noreply `user.email` locally (never use personal Gmail; do not guess/generate an address) and create `chore: initialize portfolio engineering foundation`. Deferred by owner; does not block local Phase 2 development once Phase 2 is authorized.
- [ ] Phase 2 authorization: intentionally pending; no content data layer or production features implemented.

Phase 1 technical implementation and validation are complete and approved under `SEC-001` (mandatory reassessment conditions preserved). Git noreply email configuration and the initial local commit remain deferred administrative tasks until the owner supplies the noreply address. See [PHASE_1_REPORT.md](PHASE_1_REPORT.md) for verified results.

## Phase 2 implementation status — 2026-12-13

- [x] Reassessed `SEC-001` before and after installing exact-pinned `zod@4.6.7` (`devDependencies`, deduplicated with Astro `7.5.1`); owner explicitly extended `SEC-001` to Phase 2 local development only (Decision 1). Deferred MDX (`@astrojs/mdx`) in favor of Astro native Markdown collections.
- [x] Implemented authoritative strict Zod schemas (`src/schemas/`), derived TypeScript types (`src/types/content.ts`), actionable validation engine (`src/lib/validation.ts`, `src/lib/errors.ts`), base-aware URL helpers (`src/lib/urls.ts`), pure deterministic selectors (`src/lib/selectors.ts`), and build-time loader (`src/lib/content.ts`).
- [x] Implemented Decision 2 (`experience.skillIds` + direct/project-derived `getSkillsForExperience()`) and Decision 3 (8 owner-stated interests seeded in `src/data/skills.json` as `category: "interest"`, linked from `src/data/profile.json`, excluded from `getPublicDemonstratedSkills()`). All other unavailable datasets remain valid empty arrays `[]`.
- [x] Configured Astro native Markdown content collections (`src/content.config.ts`) for `research`, `publications`, and `projects` joined solely by immutable `recordId`, with zero fabricated production narratives.
- [x] Added isolated synthetic test fixtures (`tests/fixtures/synthetic-portfolio/`) and comprehensive Vitest unit suites covering schemas, validation errors, relationships, privacy/visibility exclusion, URL helpers, empty collections, and build artifact isolation while preserving Phase 1 tests.
- [x] Documented content management, contract extensions, security exception extension, and verification results ([CONTENT_MANAGEMENT.md](CONTENT_MANAGEMENT.md), [PHASE_2_REPORT.md](PHASE_2_REPORT.md), [DATA_ARCHITECTURE.md](DATA_ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md), [SECURITY_EXCEPTIONS.md](SECURITY_EXCEPTIONS.md), `README.md`).
- [x] Preserved the Phase 1 staged Git snapshot (30 files) and configured `origin` remote without committing, staging Phase 2 over Phase 1, pushing, or deploying.
- [ ] Pending administrative task — Git author email & initial commit: still deferred until the owner supplies the GitHub noreply email.
- [ ] Phase 3 authorization: intentionally pending; no production page designs, navigation, footer, animations, GitHub Actions, or deployment implemented.

Phase 2 local implementation and validation are complete under `SEC-001` Phase 2 extension. See [PHASE_2_REPORT.md](PHASE_2_REPORT.md) for full verification details.

## Phase 3 implementation status — 2026-12-13 (Design System)

- [x] Reassessed `SEC-001` before and after installing exact-pinned `@fontsource-variable/geist@5.3.1` and `@fontsource-variable/jetbrains-mono@5.3.1` (`devDependencies`, SIL OFL-1.1, 0 transitive deps); owner explicitly extended `SEC-001` to Phase 3 local development only.
- [x] Implemented semantic CSS custom properties integrated with Tailwind v4 (`src/styles/tokens.css`), Latin-only self-hosted variable WOFF2 font declarations (`src/styles/fonts.css`), and CSS-only visual effects (`src/styles/effects.css`) faithful to the owner-supplied visual design reference, with zero `.svg` assets and reduced-motion compliance.
- [x] Implemented all 11 accessible, zero-JS Astro UI primitives under `src/components/ui/` (`Button`, `TextLink`, `Card`, `Badge`, `Tag`, `Container`, `SectionHeading`, `Divider`, `EmptyState`, `Input`, `Textarea`), using `#0B0F17` dark foreground text on `#22B8F0` primary accent buttons (`8.39:1` AAA).
- [x] Built development-only showcase (`src/pages/design-system/[...view].astro`) excluded from production `dist/`, audited keyboard focus, touch targets (`>= 44px`), reduced motion, and zero overflow across 320/390/768/1440 px, and captured desktop/tablet/mobile screenshots for owner review.
- [x] Added Vitest component/contrast/exclusion tests (`tests/unit/design-system.test.ts`) and Playwright production checks (`tests/e2e/design-system.spec.ts`); preserved Phase 1 & Phase 2 tests and Git snapshot boundaries.
- [x] Updated `DESIGN_SYSTEM.md`, `ARCHITECTURE.md`, `DECISIONS.md`, `SECURITY_EXCEPTIONS.md`, `DEVELOPMENT_ROADMAP.md`, `README.md`, and created [PHASE_3_REPORT.md](PHASE_3_REPORT.md).
- [ ] Pending administrative task — Git author email & initial commit: still deferred until owner supplies the GitHub noreply email.
- [ ] Production pages (shell, navigation, footer, Home, About, Research, Publications, Projects, Experience, Credentials, Contact, 404): intentionally deferred; each production page will be designed and approved in subsequent phases.

Phase 3 design system implementation and validation are complete under `SEC-001` Phase 3 extension. See [PHASE_3_REPORT.md](PHASE_3_REPORT.md) for full details.

## Phase 4 implementation status — 2026-12-13 (Global Layout, Header, Navigation & Footer)

- [x] Reassessed `SEC-001` before implementation and received explicit owner extension for Phase 4 local development only (zero new dependencies, zero `.svg` assets, zero client JS).
- [x] Completed pending Phase 3 mobile visual review (`390×844`).
- [x] Implemented `src/lib/navigation.ts` (`PRIMARY_NAV_ITEMS`, `FOOTER_EXPLORE_ITEMS`, `FOOTER_WORK_ITEMS`, base-aware `isRouteActive()` supporting nested detail routes).
- [x] Implemented sticky `Header.astro` (cyan `MI` monogram, owner name, thin bottom border, 8-route desktop nav with active cyan underline + `aria-current="page"`, accessible zero-JS `<details>` mobile menu).
- [x] Implemented 4-column `Footer.astro` matching the uploaded footer reference via pure CSS (luminous electric-blue top horizon separator, bottom-right dotted mist, Brand + Explore + Work + Connect columns, dynamic copyright year, circular `#top` back-to-top anchor, conditional Download CV and verified JSON social links).
- [x] Implemented `PortfolioLayout.astro` with aligned `1440px` (`90rem`) container width across Header, Main, and Footer, plus minimal clearly labeled temporary route shells for all 8 routes.
- [x] Verified with 39 passing Vitest unit tests, 16 passing Playwright desktop/mobile browser tests (covering 8-route nav, sticky header, keyboard access, mobile menu, 320–1920px reflow, and no-JS navigation), and desktop/tablet/mobile visual review screenshots (`phase4_visual_review.md`).
- [x] Documented results in [PHASE_4_REPORT.md](PHASE_4_REPORT.md), [DECISIONS.md](DECISIONS.md), and [SECURITY_EXCEPTIONS.md](SECURITY_EXCEPTIONS.md); preserved Phase 1 staged Git snapshot (`30` files), `origin` remote, and deferred Git noreply email/initial commit.

## Updated roadmap for individual page implementation phases

Per owner direction, each production page will be designed, reviewed, and approved individually before implementation:

| Phase | Scope | Status |
| --- | --- | --- |
| 4 — Global Layout, Header, Navigation & Footer | Shared `PortfolioLayout`, `Header`, `Footer`, 1440px container alignment, minimal temporary route shells. | Complete & approved locally. |
| 5A — Homepage (`/`) | Production Home page two-column hero, hybrid Canvas 2D + static WebP 3D dotted-wave visualization, 4 focus areas, 6 data-driven summary cards, Header/Footer refinements. | Complete & approved locally. |
| 5B — About (`/about/`) | 60/40 introduction with static dotted-wave backdrop, asymmetric portrait frame (neutral placeholder ready for Astro `<Image>`), 3 professional pillars, populated 3-paragraph biography, Education timeline, 6 categorized Technical Expertise groups, and 6 prioritized Research Interests. | Complete & approved locally. |
| 5C — Research (`/research/` & `/research/[slug]/`) | Luminous dotted-wave Research hero, 4 interest area cards, 5-stage proposed methodology workflow, 3 prioritized research directions (`stage: "interest"`), pure HTML/CSS conceptual Research Architecture diagram, and `/research/[slug].astro` Markdown detail route foundation. | Complete & approved locally. |
| 5D — Publications (`/publications/` & `/publications/[slug]/`) | Dotted-wave Publications hero, dated Google Scholar metrics (`publication-metrics.json`), 11 verified records (`publications.json`), vanilla TS search/filter/sort/BibTeX, distinctive 3:2 category thumbnails, and `/publications/[slug].astro` detail route foundation. | Complete & deployed in `v0.1.0-preview`. |
| 5E — Projects (`/projects/` & `/projects/[slug]/`) | JSON-driven Engineering Projects (`projects-overview.json`, `projects.json`, dev-only `projects.demo.json`), dynamic category filters, featured architecture diagram & benchmark visualization, 3-column grid, Homepage sync, and Markdown case studies. | Complete locally (empty production `projects.json`, populated local demo). |
| 5F — Experience (`/experience/`) | JSON-driven Work Experience (`experience-overview.json`, `experience.json`, dev-only `experience.demo.json`), dynamic At a Glance sidebar stats (non-overlapping duration), vertical career timeline, and Homepage sync. | Complete locally (empty production `experience.json`, populated local demo). |
| 5T — Global Dark/Light Theme System | Centralized semantic CSS custom properties (`data-theme="dark"` default + WCAG 2.2 AA+ `data-theme="light"`), pre-paint zero-flash boot script, visible desktop & mobile header toggle, native light raster icons/waves, and live Canvas wave palette sync. | Complete & verified locally. |
| 5G — Credentials (`/credentials/`) | JSON-driven Credentials & Recognition (`credentials-overview.json`, `certifications.json`, `awards.json`, `memberships.json`, dev-only demo sets), dynamic counts and expiration calculations, auto-discovered emblems, and Homepage sync. | Complete locally (empty production arrays, populated local demo). |
| 5H — Contact (`/contact/` & `404.astro`) | JSON-driven Contact page (`contact-overview.json`, shared `profile.json`/`social.json`/`site.json`, dev-only RFC 2606 `contact.demo.json`), two-column Contact Info + Collaboration Grid, `mailto:` + Copy Email, authoritative CV sync across Contact/Footer/Homepage, and custom `404.html`. | Complete locally (awaiting visual approval). |
| 6 — Enhancements, Release Hardening & CI | Final content population, security/accessibility/performance/link release hardening, and full CI/CD release verification. | Pending separate approval. |
| 7 — Authorized Production Launch | GitHub Pages environment/custom domain HTTPS finalization, authorized production deployment from `main`, post-deploy smoke checks. | Pending separate approval. |
| 8 — Optional Expansion | Technical blog, additional case studies, or approved static backend-less contact form integration. | Pending separate approval. |

Phase 5H (Contact Page — final main portfolio page) is complete locally under `SEC-001` Phase 5H extension. See [PHASE_5H_REPORT.md](PHASE_5H_REPORT.md) and [CONTACT_MANAGEMENT.md](CONTACT_MANAGEMENT.md) for verification details. Stop here and await visual approval before beginning **Phase 6** or any commit/deployment step.

## v0.2.0-preview release candidate

Owner authorized release preparation and deployment on 2026-12-13, subject to fresh validation and a new SEC-001 production exception. Implementation is preserved; push and deployment remain blocked pending that exception.

## Phase 6 content population — 2026-12-29

- [x] Real Work Experience records (Phase 6C).
- [x] Six real projects with case studies, thumbnails, relationships, homepage sync, and sitemap entries. See [PHASE_6_PROJECTS_REPORT.md](PHASE_6_PROJECTS_REPORT.md).
- [ ] Owner pushes the four empty project repositories before deployment.
- [ ] Owner decision on SEC-001, whose audit findings have grown beyond the approved set.
- [x] Real learning credentials and memberships (Phase 6D, 2026-12-29).
- [ ] Research awards.
