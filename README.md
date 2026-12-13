# Professional and Research Portfolio

A static Astro foundation, validated JSON/Markdown content architecture, midnight-dark design system, shared responsive layout shell (sticky `Header`, 8-route navigation, 4-column `Footer`), and production Homepage (`/`) for Md Muzahidul Islam's professional and research portfolio. The remaining 7 routes currently render minimal temporary route shells; a development-only design-system showcase is available locally at `/design-system/` during `npm run dev` and automatically excluded from production `dist/`. Remaining individual production pages, CI workflows, and deployment belong to subsequent approved phases.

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

Astro prints the local development URL. Configuration uses static output, directory-style routes, and a trailing slash. No production domain or repository-specific base path is configured.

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

The development layout emits `noindex, nofollow`. Remove that temporary directive only when implementing approved production metadata. The original Phase 0 documents are excluded from blanket Prettier rewrites to preserve their reviewed formatting; maintain their formatting when making targeted updates.

## Documentation and status

Read [AGENTS.md](AGENTS.md), the [roadmap](docs/DEVELOPMENT_ROADMAP.md), the [design system](docs/DESIGN_SYSTEM.md), and the [content management guide](docs/CONTENT_MANAGEMENT.md) before changing scope or content. The [decision register](docs/DECISIONS.md) records dependency, typography, layout, visualization, and schema contract choices. Phase 5A (Homepage) is complete locally; Phase 5B (About page) requires separate explicit approval.

See the [Phase 1](docs/PHASE_1_REPORT.md), [Phase 2](docs/PHASE_2_REPORT.md), [Phase 3](docs/PHASE_3_REPORT.md), [Phase 4](docs/PHASE_4_REPORT.md), [Phase 5A](docs/PHASE_5A_REPORT.md) reports and [security exception register](docs/SECURITY_EXCEPTIONS.md) for executed checks, build measurements, and `SEC-001` (three underlying moderate advisories affecting four dependency nodes in the SVG optimizer chain, temporarily accepted for Phase 1–5A local development only — not production deployment approval). The current codebase does not include SVG assets or untrusted content; the findings still require mandatory reassessment before future SVG/asset work, dependency changes, external content ingestion, or production release.
