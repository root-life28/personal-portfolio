# Professional and Research Portfolio

The current `v0.2.0-preview` candidate implements all eight main pages, a custom 404, dark/light themes, validated JSON content, Markdown detail routes, and static SEO metadata. Projects, employment, certifications, and memberships use owner-confirmed records; awards stay hidden until records are supplied. Contact is LinkedIn-first; public email actions are disabled. Local fictional demos are excluded from production.

Release status: deployed from `main` at the owner's direction. The build-tool advisories tracked as SEC-001 remain open. See the [production readiness report](docs/PRODUCTION_READINESS_REPORT.md) for blockers and measured results.

## Prerequisites

- Node.js **26.15.0 LTS**, pinned in `.nvmrc`; the supported project range is `>=26.15.0 <27`.
- npm **11.21.3** (supported range `>=11.21.3 <12`).
- Git and a local author identity if creating commits.

No global package installation is required. If using an existing nvm installation, run `nvm use`; otherwise select the documented Node version through your existing runtime manager. This project does not install or modify system software.

## Install and develop

```sh
npm ci
npm exec playwright install chromium
npm run dev
```

Playwright installs a version-matched local browser cache, not a system browser. Where the default user cache is unavailable, set `PLAYWRIGHT_BROWSERS_PATH` to a writable cache directory for both installation and testing. npm likewise supports `--cache /path/to/writable/cache`.

Astro prints the local development URL. Configuration uses static output, directory-style routes, and a trailing slash. Production uses `https://muzahidul.xyz`, base `/`, and `public/CNAME`.

The preview script uses Astro's `--ignore-lock` option to run in the foreground even in an agent environment, so Playwright can own and stop the server process. Stop manual preview with Ctrl-C. In a restricted environment, `ASTRO_TELEMETRY_DISABLED=1` avoids Astro trying to create preferences outside the workspace.

## Commands

| Command                              | Purpose                                                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `npm run dev`                        | Start the development server.                                                                           |
| `npm run build`                      | Generate static production output in `dist/`.                                                           |
| `npm run preview`                    | Serve the existing production build locally.                                                            |
| `npm run check`                      | Run Astro diagnostics and TypeScript checking without emitting files.                                   |
| `npm run lint`                       | Lint Astro, TypeScript, and JavaScript; warnings fail.                                                  |
| `npm run format`                     | Format maintained files with Prettier.                                                                  |
| `npm run format:check`               | Verify formatting without modifying files.                                                              |
| `npm run test` / `npm run test:unit` | Run Vitest once and return an exit code.                                                                |
| `npm run test:e2e`                   | Build, start local production preview, and test desktop/mobile Chromium.                                |
| `npm run validate:content`           | Validate all 12 JSON datasets, Zod schemas, entity relationships, assets, and Markdown narrative joins. |
| `npm run validate`                   | Run content validation, checks, lint, formatting, unit tests, build, and browser tests sequentially.    |
| `npm audit`                          | Check the complete installed dependency tree against current advisories.                                |

`validate` **includes browser tests** and therefore requires the matching Playwright Chromium installation. It stops on the first failed check. `test:e2e` builds automatically so it cannot accidentally validate stale output. Preview binds to `127.0.0.1:4321`; browser tests require that port to be free and never reuse an unrelated server.

## Testing and static delivery

Unit tests exercise the shared Astro layout, authoritative Zod schemas (`src/schemas/`), cross-entity validation and narrative joins (`src/lib/validation.ts`), deterministic public selectors (`src/lib/selectors.ts`), base-aware URL helpers (`src/lib/urls.ts`), all 11 accessible UI primitives (`src/components/ui/`), WCAG 2.2 AA design-token contrast, and production dataset/build isolation (including `/design-system/` exclusion) using clearly labeled synthetic fixtures under `tests/fixtures/`. Browser tests cover the production status page, midnight theme tokens, loaded self-hosted `Geist Variable` font, `/design-system/` 404 exclusion in production preview, desktop/mobile layout, browser errors, absence of client scripts and SVGs, and viewport-preserving operation without JavaScript.

```sh
npm run validate
npm run preview -- --host 127.0.0.1 --port 4321
```

The generated `dist/` consists only of static assets and can be served by an ordinary static file host. Astro preview is a local verification tool, not a required production backend. Build artifacts, dependencies, caches, test reports, and local environment files are ignored by Git.

The production layout emits canonical and social metadata; the development showcase and custom 404 are not indexed. The original Phase 0 documents are excluded from blanket Prettier rewrites to preserve their reviewed formatting; maintain their formatting when making targeted updates.

## Documentation and status

Read [AGENTS.md](AGENTS.md), the [roadmap](docs/DEVELOPMENT_ROADMAP.md), the [design system](docs/DESIGN_SYSTEM.md), and the [content management guide](docs/CONTENT_MANAGEMENT.md) before changing scope or content. The [decision register](docs/DECISIONS.md) records dependency, typography, layout, visualization, and schema contract choices. All eight pages are implemented locally. The existing CI and deployment workflows validate the exact checked-out revision; the deployment job and GitHub environment restrict production to `main`.

Content maintenance: edit validated JSON in `src/data/` and optional narratives in `src/content/`. Store raster media relative to `src/assets/` and public CV PDFs relative to `public/`. Keep sensitive documents out of Git. The publication with unresolved authorship remains draft. Historical phase reports describe their original verification runs, not the current release gate.

`SEC-001` remains unresolved. The prior exception covered only `v0.1.0-preview`; it does not authorize this candidate. See the [security register](docs/SECURITY_EXCEPTIONS.md).
