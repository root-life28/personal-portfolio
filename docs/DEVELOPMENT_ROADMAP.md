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

Phase 1 technical implementation and validation are complete and approved under `SEC-001` (mandatory reassessment conditions preserved). Git noreply email configuration and the initial local commit remain deferred administrative tasks until the owner supplies the noreply address. See [PHASE_1_REPORT.md](PHASE_1_REPORT.md) for verified results. Phase 2 remains unapproved.
