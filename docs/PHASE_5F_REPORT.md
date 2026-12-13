# Phase 5F — Work Experience Implementation Report

## 1. Summary

Implemented the JSON-driven **Work Experience** page (`/experience/`) following the approved two-column reference design (left **At a Glance** statistics + **Core Areas** sidebar and right-side glowing cyan vertical **Career Timeline** with separate date labels, side-by-side **Key Responsibilities** and **Key Achievements**, and bottom **Technical Highlights**) while preserving **Option A** (empty production `src/data/experience.json`) alongside a strictly development-only local demo dataset (`src/data/experience.demo.json`) populated with four realistic fictional roles for visual testing at `http://localhost:4321/experience/`.

## 2. Architecture & Data Model Changes

- **Validated Singleton (`src/data/experience-overview.json` + `experienceOverviewSchema`):** Stores hero copy (`PROFESSIONAL EXPERIENCE`, `Work Experience`, description), sidebar headings (`At a Glance`, `Core Areas`), and empty-state copy.
- **Additive `experienceSchema` Extensions (`src/schemas/entities.ts`):** Added optional `responsibilities`, `achievements`, `technologies`, and `displayPeriod` while keeping existing `bullets`, `skillIds`, and `projectIds` fully backward-compatible.
- **Overlap-Free Duration & Dynamic Sidebar Helpers (`src/lib/experience.ts`):**
  - `calculateExperienceMonths()` merges overlapping or concurrent `[startDate, endDate]` month intervals so overlapping roles are never double-counted.
  - `formatExperienceDuration()` formats merged months honestly without exaggerating (`6+ yrs`, `2 yrs`, `9 mos`).
  - `formatExperiencePeriod()` formats `startDate` / `endDate` / `current` or respects explicit `displayPeriod`.
  - `getExperienceTechnologies()` deduplicates explicit `technologies` with direct (`skillIds`) and project-derived (`projectIds -> skillIds`) public skills.
  - `getExperienceStats()` dynamically derives duration, distinct organizations, public/linked projects (omitted when `0`), and frequency-ranked Core Areas from eligible public JSON records.
- **Development-Only Local Demo Mode (`src/config/dev-demo.ts`, `src/lib/content.ts`):**
  - `DEV_EXPERIENCE_DEMO_CONFIG` loads `src/data/experience.demo.json` strictly inside `astro dev` (unconditionally `false` in production builds and unit tests unless explicitly opted in).
  - `src/lib/validation.ts` rejects `experience:demo-` IDs whenever `forbidFixtureMarkers` is enabled (the default for production), and `scripts/check-build.ts` verifies zero fictional demo records appear anywhere in `dist/`.
  - `src/data/experience.json` remains `[]` as the authoritative production database.
- **Cross-Page Synchronization:** Homepage (`src/pages/index.astro` → `InfoCardGrid.astro`) reads `getPublicExperience(portfolio)` directly so the Professional Experience card synchronizes automatically with the active dataset, while About page demonstrated skills remain unaffected.

## 3. Components, Assets & Documentation

- **Reusable Components (`src/components/experience/`):** `ExperienceIcon.astro`, `ExperienceHero.astro`, `ExperienceSidebar.astro`, `ExperienceCard.astro`, `ExperienceTimeline.astro`, `ExperienceEmptyState.astro`, `ExperiencePageContent.astro`.
- **Route:** `src/pages/experience.astro` (canonical `https://muzahidul.xyz/experience/`, zero client-side JavaScript, zero demo banner).
- **Crisp Raster Technical Icons (`scripts/generate-experience-icons.ts`):** Generated 9 zero-SVG 4×-supersampled `96×96` transparent PNG icons under `src/assets/icons/experience/`, rendered as optimized WebP via Astro `<Image>`.
- **Owner Guide:** Created `docs/EXPERIENCE_MANAGEMENT.md` covering full JSON schema fields, copy-ready templates, routine CRUD operations, overlap-free duration behavior, and step-by-step instructions for replacing `experience.demo.json` with verified employment records.

## 4. Verification Results

| Check                                 | Command                                 | Exit Code | Result                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------- | --------------------------------------- | :-------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content & schema validation           | `npm run validate:content`              |    `0`    | `16` JSON files, `0` narratives, `6` public interests                                                                                                                                                                                                                                                                                          |
| Type checking                         | `npm run check`                         |    `0`    | `122` files, `0` errors, `0` warnings, `0` hints                                                                                                                                                                                                                                                                                               |
| Lint                                  | `npm run lint`                          |    `0`    | `0` errors, `0` warnings                                                                                                                                                                                                                                                                                                                       |
| Formatting                            | `npm run format:check`                  |    `0`    | All matched files formatted                                                                                                                                                                                                                                                                                                                    |
| Unit tests                            | `npm run test:unit`                     |    `0`    | `12` files, `74/74` tests passed (overlap-free duration merging, JSON add/update/hide/restore/reorder/delete, reverse chronology, missing optional fields, legacy `bullets`, `displayPeriod`, Homepage & About sync, demo validation, and production isolation)                                                                                |
| Production build                      | `npm run build`                         |    `0`    | `9` static pages, `30` WebP images (`0` demo leaks in `dist/`)                                                                                                                                                                                                                                                                                 |
| Internal links & build integrity      | `npm run check:links`                   |    `0`    | `9` HTML files, `258` internal `href`s, `152` asset `src`s, `8` canonicals, `CNAME=muzahidul.xyz`, `404.html`, `0` SVGs                                                                                                                                                                                                                        |
| Browser & no-JS E2E                   | `PLAYWRIGHT_PORT=4333 npm run test:e2e` |    `0`    | `45` passed, `5` skipped (the 5 `320px–1920px` responsive sweeps in `about`, `experience`, `projects`, `publications`, and `research` intentionally skip on `chromium-mobile` because they already sweep every mobile/tablet/desktop width once on `chromium-desktop`)                                                                         |
| 6-viewport live demo & empty captures | `capture-phase5f-experience.mjs`        |    `0`    | `1920px`, `1440px`, `1280px`, `768px`, `390px`, `320px` populated (`0` overflow, `0` broken images, `0` SVGs, `0` console errors, `headerBottom === heroTop === 73px`, `expNavActive: true`, `hasBanner: false`) + `1440px`/`390px` empty production (`sidebarCount: 0`, `hasComingSoon: true`, `hasDemoLeak: false`) + Homepage sync verified |
| Security audit                        | `npm audit --json`                      |    `1`    | Unresolved — exact `SEC-001` set (4 moderate nodes, 3 advisories)                                                                                                                                                                                                                                                                              |

## 5. Security & Boundary Status

- **`SEC-001`:** Extended strictly for Phase 5F local development in `docs/SECURITY_EXCEPTIONS.md`. Zero new dependencies added; `0` `.svg` files in `src/` or `dist/`.
- **Boundaries Respected:** All Phase 5E changes preserved, no unrelated pages modified, no commits (`HEAD` unchanged at `45b7d67`), no pushes, no deployment, and Phase 5G has not started.

## 6. Next Steps

- Awaiting owner visual review and approval of `/experience/` before committing or beginning **Phase 5G — Credentials**.
