# Permanent engineering instructions

## Purpose and phase boundaries

Build a production-quality professional/research portfolio for Md Muzahidul Islam using the architecture documented in `docs/`. Read the relevant planning documents before making changes. The latest explicit user instructions take precedence over this file.

Phase 0 is documentation only and is complete when its deliverables are verified. Do not start Phase 1 or any subsequent phase without explicit user approval. Track approval from the current conversation; completion of one phase does not approve the next. Do not initialize Astro, install packages, implement pages/components, configure DNS, deploy, or push remotely under Phase 0 authorization.

## Workspace and change discipline

- Inspect the workspace, applicable instructions, and Git status before changing files. Report existing files before modifying them. If there is no repository, say so; do not assume a branch or remote.
- Preserve user changes. Make no unrelated edits. Never use destructive commands without explicit authorization.
- Do not initialize Git, create/change remotes, push, change live DNS, or deploy unless the user's approved scope authorizes that action.
- Keep changes incremental and reviewable. Avoid speculative abstractions and duplicate components. Document material architectural changes and tradeoffs.
- Do not infer that delegation or extra infrastructure is necessary; follow the user's approved task scope.

## Stack and architecture

- Use Astro static output, strict TypeScript, Tailwind, JSON metadata, Markdown/MDX narrative, and Zod validation. No backend, external database, or server runtime dependency.
- Prefer Astro components. Use React only for components needing client-side state; simple browser scripts and CSS are acceptable for small interactions.
- Keep Three.js lightweight and lazy, with static fallback and pause/reduced-motion behavior. Use Motion only when justified.
- Verify current stable versions, Node support, and peer/integration compatibility from official sources before installing or upgrading. Record the selected matrix and retain one lockfile. Do not install unused integrations.
- Separate content, schemas/selectors, presentation, and configuration. Use shared base-aware URL construction; support GitHub Pages custom-domain and project-path behavior correctly.
- Do not add analytics, external services, or a contact backend without an approved need.

## Content integrity

- Never invent publications, citations, credentials, employment, achievements, research findings, or personal contact information.
- Treat stated interests as interests, not completed work or proof of expertise. Use only supplied or owner-confirmed professional content.
- Keep professional metadata out of UI components. Zod schemas own persisted contracts; derive TypeScript types and use interfaces where helpful without duplicating schemas.
- Validate required/optional fields, IDs, slugs, dates, URL schemes, references, asset existence, and narrative joins at build time. Fail visibly with actionable context.
- Render only eligible public/published records. Draft, unlisted, and archived content must not leak into HTML, client bundles, sitemap, metadata, or related links.
- Missing optional links mean omitted actions, never `#` placeholders presented as working links. Metadata-only records must not link to nonexistent detail pages.
- Never commit secrets, private documents, confidential employer data, or sensitive personal records. Editorial flags do not provide access control, including in repository history.
- Review MDX as executable source. Keep synthetic test fixtures clearly labeled and outside production content.

## Design and quality

- Follow the restrained dark design system. Request missing reference assets when needed; never claim to have reviewed unseen images or create a substitute likeness without authorization.
- Preserve semantic HTML, keyboard access, focus visibility, contrast, responsive reflow, and reduced-motion support. Core content/navigation must work without JavaScript.
- Reserve media dimensions, optimize assets/fonts, and measure client weight. Do not silently exceed documented performance budgets.
- Use Vitest for meaningful data/logic coverage and Playwright for browser behavior. Avoid tests that only mirror implementation. Include accessibility scans and manual review appropriate to the phase.
- For code changes, run the relevant content validation, type/lint/format checks, tests, build, and link checks required by the phase. Report failures and checks not run honestly. Documentation-only work does not require installing a test framework.

## CI/CD and delivery

- Plan separate CI and deployment workflows. CI includes lockfile install, JSON/Zod validation, type checks, lint, unit tests, static build, internal link validation, browser tests, and accessibility checks.
- Production deployment must pass the full gate for the exact deployed commit and upload the tested build. Deploy only from the explicitly approved production branch.
- Keep workflow permissions least-privilege; Pages write/OIDC permissions belong only to the deployment job. Do not run untrusted PR code with privileged credentials.
- Verify HTTPS, canonical host, representative routes/assets, and custom 404 after an authorized deployment. Report smoke failures; do not imply automatic rollback.
- At every phase boundary, report files changed, results, relevant limitations, outstanding inputs, and next proposed scope. Stop until the next phase is explicitly approved.
