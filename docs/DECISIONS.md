# Decisions, risks, and open questions

Recorded 2026-12-12. “Accepted” below means required by the supplied brief, not authorization to implement a later phase. Version selection and operational settings remain pending.

## Decision register

| ID | Decision | Status and tradeoff |
| --- | --- | --- |
| D01 | Astro static output on GitHub Pages; no backend or database. | Accepted. Simple delivery and low runtime overhead; no server forms, private pages, or persistent application writes. |
| D02 | Strict TypeScript and Tailwind; Astro components by default. | Accepted. Strong contracts and consistent styling; tooling/integration compatibility must be verified. |
| D03 | React only for stateful islands; lightweight Three.js visualization; Motion only where useful. | Accepted stack, conditional use. Rich interaction costs download/GPU time; prefer static fallback and native/CSS behavior when adequate. |
| D04 | JSON metadata plus Markdown/MDX narratives, with Zod as authoritative schema. | Accepted. Git-reviewable and portable; editorial updates require schema discipline and builds. MDX has executable-source risk. |
| D05 | Derive persisted TypeScript types from schemas; use interfaces at presentation boundaries. | Proposed implementation detail. Meets type-safety intent without duplicated contracts. |
| D06 | Narrative joins use record IDs; routes use metadata slugs. | Proposed. Stable relationships through file renames; requires explicit join/route validation. |
| D07 | Exclude all draft, archived, and unlisted records from output. | Proposed. Simple, safe editorial behavior; no unlisted shareable pages in the initial model. Repository history remains public if repository is public. |
| D08 | Separate CI and deployment workflows; deployment reruns the complete gate against its exact commit and uploads the tested build. | Accepted separation, proposed gate implementation. Extra CI time buys clear provenance and avoids cross-workflow artifact trust complexity. |
| D09 | npm with one lockfile and a pinned mutually supported Node LTS. | Proposed. Familiar reproducibility; version and peer-dependency compatibility still need verification. |
| D10 | Inter plus JetBrains Mono, self-hosted; dark palette from brief. | Provisional. Geist remains an alternative until visual references are reviewed; font sizes/license/weight budget need checking. |
| D11 | Public email and social links, no contact submission form or analytics by default. | Proposed. Fits static/privacy constraints; no on-site submission confirmation or traffic analytics. |
| D12 | No exact package/action versions selected in Phase 0. | Accepted. Verify stable versions immediately before later installation; this planning document is not a compatibility certification. |

## Risks and mitigations

| Risk or limitation | Effect | Mitigation / resolution phase |
| --- | --- | --- |
| Visual references and portrait absent | Cannot assess reference fidelity or final hero composition. | Obtain owner-approved assets before Phase 3 acceptance. |
| Professional evidence absent | Lists and narratives cannot be populated truthfully. | Ingest supplied facts; owner review and confirmation before public rendering, Phases 2–5. |
| Three.js/React/motion weight or GPU use | Slow mobile experience and accessibility issues. | Lazy islands, measured budgets, pause/reduced motion/static fallback, Phase 4. |
| Evolving stack and integration compatibility | Installation or schema/type failures. | Official-source compatibility matrix and minimal build proof, Phase 1. |
| Public repository and static output | Draft flags cannot protect confidential data or erase history. | Never commit confidential data; review source and emitted artifacts throughout. |
| Unknown repository, branch, domain, and DNS ownership | Cannot configure canonical URLs or safe deployment. | Confirm before workflow activation and launch; no guessed host/branch. |
| GitHub Pages hosting limitations | No backend, general server redirects, or arbitrary server-header configuration. | Static features, explicit URL migrations, and documented hosting constraints. |
| Empty-content states | Can resemble an unfinished résumé or make unsupported claims. | Neutral empty states and owner-reviewed launch readiness; no filler achievements. |
| Automated accessibility/performance tests are incomplete | Passing scans may miss usability issues. | Manual review plus real measurements; field metrics only when available. |
| Broken external URLs or changed credential status | Credibility degrades over time. | Owner-reviewed updates and bounded link checks; recurring automation only if requested. |
| Incorrect base path or canonical host | Broken assets or duplicate indexing. | Central URL helpers and production/custom-domain smoke checks. |
| Deployment smoke failure after publication | Bad output may already be live. | Visible failure reporting and authorized redeployment of a known-good revision. |

## Open questions and decision deadlines

1. **Before Phase 1 starts:** Does the owner explicitly approve the proposed foundation scope? Are npm and the proposed phase boundaries acceptable? Defaults can be adopted within approved scope; no dependency installation is authorized yet.
2. **Before repository/workflow configuration:** What GitHub owner/repository, repository visibility, and production branch are intended? Is Git initialization authorized? No repository currently exists locally.
3. **Before content ingestion:** What biography, education, roles, projects, research, publications, and credentials are approved for public use? Which records are interests versus completed work? What public contact/social channels should appear?
4. **Before visual approval:** Where are the referenced images and approved portrait? Is Inter or Geist preferred? Are there approved brand assets or a résumé download?
5. **Before launch:** What is the exact existing custom domain, preferred canonical host, and DNS provider? Who may authorize DNS edits, repository settings, remote pushes, and production deployment?
6. **Before enhanced features:** Which filters or research demonstrations materially help the audience? Any third-party services require a separate need/privacy decision.

These questions do not prevent Phase 0 completion. Resolve each when it becomes material; do not fill gaps with fabricated personal information.

## Phase 1 resolutions — 2026-12-12

Phase 1 is explicitly approved. npm is confirmed, local Git initialization on `main` is authorized, and the user supplied `Md Muzahidul Islam` as the repository-local author name. Global Git configuration is unchanged. `main` is confirmed as the intended production branch, though remote pushes, GitHub Actions workflows, DNS edits, and deployment remain unconfigured and unauthorized in Phase 1. Later-phase professional content and visual assets remain unresolved.

### Confirmed project configuration — 2026-12-12

| Setting | Confirmed value |
| --- | --- |
| Project | Personal Professional and Research Portfolio |
| Owner | Md Muzahidul Islam |
| Repository | `https://github.com/root-life28/personal-portfolio` |
| GitHub username | `root-life28` |
| Production branch | `main` |
| Custom domain | `https://muzahidul.xyz` |
| Domain provider | Namecheap |
| Hosting | GitHub Pages |
| Deployment | GitHub Actions |

Production Astro `site`/`base` settings are intentionally omitted in Phase 1 and deferred to later approved phases.

The foundation uses a temporary status page and a minimal shared layout, with no production visual design or professional records. All dependencies are development/build tooling because production consumes only the static output. `validate` includes Chromium desktop/mobile tests (including viewport-preserving no-JavaScript checks) against a fresh production build. Two unit tests exercise the actual layout rather than invented application logic. Original Phase 0 Markdown formatting is preserved by excluding those documents from blanket Prettier rewrites.

### Selected dependency matrix

Verified against official documentation and npm registry metadata on 2026-12-12. Direct versions are exact-pinned; `package-lock.json` records transitive resolutions. The installed Node.js `v26.15.0` reports `process.release.lts = "Lithium"` and matches official Node.js release data as Active LTS (v26.0.0 released May 2026, Active LTS from late October 2026 through October 2027, Maintenance LTS through April 2029; v26.15.0 security release on 2026-12-09), satisfying all selected engine constraints. npm `11.21.3` is retained; no global tooling was changed.

| Package | Selected version | Compatibility / purpose |
| --- | --- | --- |
| Astro | 7.5.1 | Current stable; requires Node ≥22.23.4 and uses Vite 8. |
| TypeScript | 6.0.3 | Stable compatible version; latest 7.0.2 is outside Astro check's `^5 || ^6` and typescript-eslint's `<6.1` support. |
| Tailwind CSS and `@tailwindcss/vite` | 4.3.5 each | Official Vite plugin, supporting Vite 8; no deprecated `@astrojs/tailwind` integration. |
| ESLint / `@eslint/js` | 10.17.0 / 10.0.1 | Flat ESM configuration; compatible with Node 26. |
| `typescript-eslint` | 8.75.0 | Supports ESLint 10 and TypeScript 6.0.3. |
| `eslint-plugin-astro` | 3.2.3 | Supports ESLint ≥10 and Node ≥26.3; Astro parser plus TypeScript frontmatter parser. |
| Prettier / `prettier-plugin-astro` | 3.10.2 / 1.1.2 | Formatter plus Astro syntax support. |
| Vitest | 5.1.2 | Supports Node 26 and Vite 8; uses Astro's Vite configuration to render the real layout. |
| `@playwright/test` | 1.66.0 | Node ≥20; version-matched Chromium, desktop and mobile projects. |
| `@astrojs/check` | 0.9.12 | Astro diagnostics; paired with native `tsc --noEmit` for configuration/test files. |
| `@types/node` | 26.6.12 | Node 26 development API declarations. |

Vite resolves once to 8.4.2 across Astro, Tailwind, and Vitest; no direct Vite dependency is needed. The shared layout has explicit TypeScript props. In Astro 7.5.1, the Container API is only exported as `experimental_AstroContainer` from `astro/container`; no non-experimental replacement is available. To avoid importing internal runtime subpaths, `tests/unit/astro.d.ts` derives the `.astro` component type directly from the documented `astro/container` entrypoint (`Parameters<import('astro/container').experimental_AstroContainer['renderToString']>[0]`), while `astro check` independently validates component source and props. **Maintenance risk:** because `experimental_AstroContainer` is still marked experimental upstream, future Astro upgrades (including upgrades to remediate `SEC-001`) may rename or change its signature; exact dependency pinning isolates this risk to deliberate upgrades and test updates.

**Approved exception:** the user explicitly permitted upstream-required transitive prereleases while retaining stable top-level packages. The final lockfile contains `get-tsconfig@5.0.0-beta.7`, `@emnapi/core@2.0.0-beta.3`, and `@emnapi/runtime@2.0.0-beta.3`. These are build-tool dependencies, not browser scripts. Review the exception when upstream publishes stable replacements. Direct React, Three.js, Motion, Zod, and MDX dependencies remain deferred; Astro's own transitive Zod is unavoidable framework tooling and does not implement the Phase 2 data layer.

The initial Astro 6.2.1 candidate was rejected: the resolved tree still contained prereleases, deprecated `tsconfck`, high/critical audit findings, and conflicting Vite types. The final baseline uses current stable Astro without forced transitive version overrides. npm may warn that optional dependency install scripts are not allowlisted; no blanket script approval or global configuration change is made. The actual build/tests establish whether required native tooling works.

Official references: [Astro installation](https://docs.astro.build/en/install-and-setup/), [Tailwind's Astro integration](https://tailwindcss.com/docs/installation/framework-guides/astro), [Node release status](https://nodejs.org/en/about/previous-releases), [TypeScript ESLint compatibility](https://typescript-eslint.io/users/dependency-versions/), [Astro ESLint configuration](https://ota-meshi.github.io/eslint-plugin-astro/user-guide/), and package-specific `npm view <package> version engines peerDependencies --json` metadata from the [npm registry](https://registry.npmjs.org/).

### Remaining dependency advisories

The final Astro 7.5.1 tree reports four moderate affected package nodes: `astro → svgo@4.1.0 → css-select@6.0.0 / css-what@7.0.0`. The three underlying css-what advisories concern [CSS delimiter injection](https://github.com/advisories/GHSA-4x64-245j-54h4), [deep selector parsing](https://github.com/advisories/GHSA-2xp8-p559-r942), and [deep selector serialization](https://github.com/advisories/GHSA-9j36-46c5-8qff). Fixes require css-what 8.1.0, outside SVGO's declared major-version range; current stable SVGO still declares the affected range. npm proposes a breaking Astro downgrade, which is not applied. No `npm audit fix --force` or incompatible override is used.

The foundation has no SVG input, image processing, untrusted content, server runtime, or browser JavaScript. This limits immediate exposure but does not make the audit pass. Reassess before adding SVG/image processing or accepting external content and again before release. Full-tree audit is required even though all packages are build/dev dependencies.

### SEC-001: owner-approved temporary exception — 2026-12-12

The owner explicitly approved the four existing moderate package findings and the local Phase 1 commit, conditional on final verification. [SECURITY_EXCEPTIONS.md](SECURITY_EXCEPTIONS.md) is the authoritative register: it records exact installed versions and dependency paths, the three underlying GHSA/CVE identifiers, exploit conditions, build/output exposure, approval date, mitigations, residual risk, and remediation/review criteria.

Rechecking the audit and current npm metadata found only the approved `astro@7.5.1`, `svgo@4.1.0`, `css-select@6.0.0`, and `css-what@7.0.0` findings. The underlying identifiers remain GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942, and GHSA-9j36-46c5-8qff. css-what 8.1.0 fixes them, but current SVGO's declared major-version ranges still prevent a compatible upstream update. No additional finding or materially different exploit condition was discovered.

Source/output inspection confirms that the current foundation exposes no SVG optimization or untrusted selector input. Parser/serializer exhaustion is a potential build-process risk if future input reaches the tools; selector injection could also affect emitted styles if such a path is added. The present HTML/CSS output includes none of the vulnerable runtime code. This temporary acceptance requires reassessment before SVG processing, external content ingestion, or production deployment. It does not extend to additional findings or changed conditions. npm audit remains a separate full-tree check with its genuine exit-1 result; no checks or failures are suppressed.

Final verification found Tailwind scanning documentation for class candidates. Scope its CSS source discovery to `src/` with `source('../')` so documentation-only changes cannot inflate application CSS. The complete validation suite passed after this one-line foundation correction; dependencies and exception scope were unchanged.

## Source and verification notes

Reviewed official architectural references during Phase 0: [Astro content collections](https://docs.astro.build/en/guides/content-collections/), [Astro loader API](https://docs.astro.build/en/reference/content-loader-reference/), and [GitHub deploy-pages](https://github.com/actions/deploy-pages). They support the chosen content/static-route model and Pages artifact/permissions approach. They do not verify the complete dependency matrix; recheck selected versions, runtime requirements, and action SHAs in the implementation phase.
