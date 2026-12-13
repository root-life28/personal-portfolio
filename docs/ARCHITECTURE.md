# Architecture

## Rendering and boundaries

Use Astro static output with strict TypeScript and Tailwind CSS. Astro renders layouts, navigation, typography, cards, lists, and metadata at build time. React is reserved for islands whose client-side state warrants it; simple controls may use a small native browser script. Three.js powers a single optional, lazy visualization. Motion is used only where a justified interaction exceeds CSS transitions.

The build pipeline is: local JSON and narratives → schema and relationship validation → published content selectors → Astro pages/components → static `dist/` → GitHub Pages. Visitors receive HTML, CSS, images, fonts, and bounded enhancement scripts. Node and development dependencies run locally/in CI, never as a production server.

Astro's build-time content collections support file and glob loaders and static route generation with `getStaticPaths()`. Use them for narratives; use a small validated JSON data module for metadata and singleton configuration. Avoid a CMS abstraction or redundant content cache. See [Astro content collections](https://docs.astro.build/en/guides/content-collections/).

## Proposed folder structure

Only `AGENTS.md` and the seven files under `docs/` are created in Phase 0. Everything else below is a future proposal, including tests and workflows.

```text
/
├── AGENTS.md
├── docs/
│   ├── PROJECT_VISION.md
│   ├── REQUIREMENTS.md
│   ├── ARCHITECTURE.md
│   ├── DATA_ARCHITECTURE.md
│   ├── DESIGN_SYSTEM.md
│   ├── DEVELOPMENT_ROADMAP.md
│   └── DECISIONS.md
├── .github/workflows/
│   ├── ci.yml
│   └── deploy.yml
├── public/
│   ├── icons/                  # future approved favicon/brand icons (post-SEC-001 reassessment)
│   └── CNAME                   # confirmed domain only, deployment phase
# Self-hosted fonts are package-managed via exact-pinned @fontsource-variable/*
# packages (Geist + JetBrains Mono, SIL OFL-1.1) and bundled into dist/_astro/
# as Latin-only WOFF2 subsets by Vite/Astro (src/styles/fonts.css).
├── src/
│   ├── assets/images/          # optimized portrait and approved media
│   ├── data/
│   │   ├── profile.json
│   │   ├── education.json
│   │   ├── skills.json
│   │   ├── research.json
│   │   ├── publications.json
│   │   ├── projects.json
│   │   ├── experience.json
│   │   ├── certifications.json
│   │   ├── awards.json
│   │   ├── memberships.json
│   │   ├── social.json
│   │   └── site.json
│   ├── content/
│   │   ├── research/
│   │   ├── publications/
│   │   └── projects/
│   ├── content.config.ts
│   ├── schemas/                # authoritative Zod contracts
│   ├── types/                  # derived data types and component interfaces
│   ├── lib/
│   │   ├── content.ts          # load, validate, select, sort, join
│   │   └── urls.ts             # base-aware internal and canonical URLs
│   ├── layouts/
│   │   ├── BaseLayout.astro
│   │   └── DetailLayout.astro
│   ├── components/
│   │   ├── layout/             # header, footer, navigation
│   │   ├── ui/                 # links, badges, cards, section headings
│   │   ├── content/            # record-specific presentation
│   │   └── islands/            # optional filters, visualization controls
│   ├── styles/global.css
│   └── pages/
│       ├── index.astro
│       ├── about.astro
│       ├── research/index.astro
│       ├── research/[slug].astro
│       ├── publications/index.astro
│       ├── publications/[slug].astro
│       ├── projects/index.astro
│       ├── projects/[slug].astro
│       ├── experience.astro
│       ├── credentials.astro
│       ├── contact.astro
│       └── 404.astro
├── scripts/                    # content/link validation as needed
├── tests/
│   ├── unit/
│   ├── e2e/
│   └── fixtures/               # explicitly synthetic, never published
├── astro.config.mjs
├── tsconfig.json
├── eslint.config.js
├── .prettierrc.json
├── vitest.config.ts
├── playwright.config.ts
├── package.json
└── package-lock.json
```

Add a blog collection and route family only in an approved expansion phase. Do not create empty abstraction directories merely to match this tree.

## Component responsibilities

`BaseLayout` owns the document shell, SEO, global styles, header, footer, and skip navigation. `DetailLayout` adds readable article structure and related entries. Page modules select records and compose components. Content components receive typed, validated view data; they never read files or fetch professional information. UI primitives contain presentation only. Content selectors centralize publishing, featuring, and ordering rules so pages cannot disagree.

Server-rendered lists remain the authoritative accessible output. Optional filters enhance an existing list and expose clear/reset behavior and result counts. Hydrate only islands needed on a route. Prefer a plain Three.js module when React adds no value; do not add a Three.js React wrapper by default.

## Routing and URLs

Main routes are `/`, `/about/`, `/research/`, `/publications/`, `/projects/`, `/experience/`, `/credentials/`, and `/contact/`. Detail routes are `/research/{slug}/`, `/publications/{slug}/`, and `/projects/{slug}/`. Use directory-style output and a consistent trailing-slash policy. Generate static paths only for eligible entries with a joined narrative. An entry may appear in a list with external evidence and no internal detail page.

Never use SPA history fallback. The custom `404.astro` must emit `404.html` for GitHub Pages. Check this behavior against the selected Astro version. Slug changes require a reviewed redirect/link migration plan; GitHub Pages lacks general server redirect rules.

Keep the canonical production origin in validated site configuration and derive Astro `site` from it. A custom domain normally uses base `/`; a project Pages URL can require `/{repository}/`. Centralize base-prefix handling for links, assets, sitemap, and tests. Do not insert the repository path into a custom-domain URL by assumption. Verify direct detail-page requests, 404, canonical URLs, social asset URLs, sitemap, robots output, and HTTPS on the actual deployment.

## CI/CD design

Choose npm with one committed lockfile as the proposed package manager. Confirm a mutually supported Node LTS and exact stable package versions before installation. Pin Node in development and CI. No version numbers are approved in Phase 0.

**`ci.yml`:** run on pull requests and pushes to the approved production branch. Start with `contents: read`; fork contributions receive no deployment secrets or write permissions. Install via `npm ci`, validate content, type-check, lint/format-check, run unit tests, build once, validate built links/assets, and serve that output for Playwright and accessibility checks. Preserve useful test reports with limited retention. Use branch protection to require this gate.

**`deploy.yml`:** run only on pushes to the approved production branch or an authorized manual run targeting that branch. Re-run the complete validation/test gate against the exact checked-out commit in this workflow; this deliberately duplicates CI execution to prevent deployment from relying on an unrelated successful run. Upload the same tested static build as the Pages artifact, then deploy in a separate job with `needs` on the successful gate. A future reusable validation workflow can remove configuration duplication when justified.

Only the deployment job gets `pages: write` and `id-token: write`; build/test jobs need only `contents: read`. Use the `github-pages` environment with branch restrictions and least-privilege environment rules. Pin third-party actions to reviewed commit SHAs and maintain them. Serialize production deployments with a concurrency group; avoid canceling an active deployment midway. Do not use `pull_request_target` to execute untrusted contribution code with privileges.

After deployment, retry bounded HTTPS smoke requests to Home, a representative detail route when available, static assets, and an unknown route. Confirm expected content, canonical host, certificate validity, and 404 status. Fail visibly if verification fails. A failed smoke test does not automatically undo an already live deployment; recovery is an authorized redeployment of a known-good, revalidated revision. DNS/HTTPS setup and rollback actions require appropriate explicit authorization.

GitHub documents the Pages artifact/deploy process and required deployment permissions in [custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) and the [deploy-pages action](https://github.com/actions/deploy-pages). Recheck current action/runtime requirements during implementation.

## Hosting limits

No persistent writes, server handlers, secrets in browser code, or dynamic form submission backend. Start Contact with approved email and social links. A mail link opens the visitor's email client; it does not send mail by itself. No analytics or external service is assumed. Static demonstrations must run entirely in the browser and meet separate performance/privacy review.
