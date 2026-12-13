# Phase 6A — Centralized Content Management Audit Report

**Audit Date:** 2026-12-13
**Audit Type:** Read-only architecture and content-integrity review across all eight main pages, 18 JSON datasets, 3 Markdown collections, Zod schemas, selectors, validation pipeline, and local assets.
**Scope Compliance:** Zero code, schema, JSON, dependency, Git, or DNS modifications performed.

---

## 1. Executive Assessment

The portfolio's static JSON database and Zod validation architecture is **fundamentally sound, well-separated, and production-safe**:

- **All 18 production JSON datasets** pass strict `.strict()` Zod validation (`npm run validate:content`), global ID uniqueness, per-collection slug uniqueness, calendar/chronological date checks, HTTPS-only URL validation, referential integrity, acyclicity checks, local asset existence verification, and synthetic/demo marker guards.
- **Full JSON CRUD capability verified:** Adding, updating, deleting, reordering, featuring, hiding (`draft` / `archived` / `unlisted`), and publishing records works purely via JSON across `education`, `skills`, `research`, `publications`, `projects`, `experience`, `certifications`, `awards`, `memberships`, `social`, and `contact-overview.json` collaboration categories without touching Astro components.
- **Demo data isolation verified:** Every dev-only demo file (`projects.demo.json`, `projects-demo/*.md`, `experience.demo.json`, `{certifications,awards,memberships}.demo.json`, `contact.demo.json`, and `/design-system/`) is triple-guarded against production builds and verified excluded from `dist/` by both unit (`91/91`) and Playwright E2E (`64 passed`) suites.
- **Zero `.svg` assets** exist anywhere in `src/` or `dist/` (`SEC-001` intact).

However, this deep code-level audit uncovered **1 critical bug affecting future portrait upload**, **1 incomplete SEO metadata wiring**, **7 small hardcoded copy blocks in earlier page components**, and **3 minor duplication/optimization opportunities** that should be resolved cleanly before or during real-content integration.

---

## 2. Architecture Issues & Findings

### Finding 1 (High Priority — Bug Before Real Portrait Integration): Portrait Asset Path Mismatch in `AboutHero.astro`

- **Location:** `src/components/about/AboutHero.astro` (lines 18–35).
- **Root Cause:** Stage 7 validation (`src/lib/validation.ts:831–840`) validates `profile.portrait.src` relative to `src/assets/` — meaning a real portrait stored at `src/assets/images/portrait.jpg` must be configured as `"src": "images/portrait.jpg"`. However, `AboutHero.astro` globs `/src/assets/images/*.{png,jpg,jpeg,webp,avif}` and tests only:
  - `` `/src/assets/images/${normalized}` `` → `/src/assets/images/images/portrait.jpg` (miss)
  - `` `/src/${normalized}` `` → `/src/images/portrait.jpg` (miss)
  - `` `/${normalized}` `` → `/images/portrait.jpg` (miss)
- **Impact:** Uploading a real portrait at `src/assets/images/portrait.jpg` with `"src": "images/portrait.jpg"` would pass `validate:content` but fail Astro image bundling and fall back to an unbundled `/images/portrait.jpg` URL (broken image unless duplicated in `public/`).
- **Recommended Fix (Phase 6B):** Add `` `/src/assets/${normalized}` `` as the primary lookup candidate and broaden the glob to `/src/assets/**/*.{png,jpg,jpeg,webp,avif}` (matching `ProjectCard.astro` and `CertificationCard.astro`), plus add a unit test rendering `AboutHero.astro` with a real `images/...` portrait path.

### Finding 2 (Medium Priority — SEO / Social Sharing): `site.socialImage` & Open Graph / Favicon Tags Not Yet Emitted

- **Location:** `src/layouts/PortfolioLayout.astro` (lines 49–57) and `public/`.
- **Root Cause:** `siteSchema` validates optional `socialImage`, and `PortfolioLayout.astro` emits `<title>`, `<meta name="description">`, `<meta name="robots">`, and `<link rel="canonical">`, but does not yet emit `<meta property="og:*">`, `<meta name="twitter:*">`, or `<link rel="icon">` (and `public/` currently contains only `CNAME`).
- **Recommended Fix (Phase 6B/6C):** Wire Open Graph & Twitter Card meta tags (consuming `site.socialImage` when present) and add a crisp local PNG/ICO favicon, `robots.txt`, and static `sitemap.xml` before final launch.

### Finding 3 (Low Priority — Hardcoded Page Copy in Earlier Components)

Audit of every `.astro` file under `src/components/` and `src/pages/` confirmed **zero hardcoded private personal information** (no personal email, phone, address, or fabricated records), and found **7 non-sensitive hardcoded page copy / branding locations** from earlier phases:

| #   | File & Line                                                  | Hardcoded Content                                                                                 | Recommendation                                                                                              |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1   | `src/components/home/HeroSection.astro:46`                   | Subtitle `"AI, Cybersecurity & Cloud Computing"`                                                  | Optional: read from `profile.json` or a small `home-overview.json` if owner wants JSON control.             |
| 2   | `src/components/home/FocusAreasStrip.astro:10–31`            | 4 focus area cards (`AI for Security`, `Cloud Computing`, `Explainable AI`, `System Performance`) | Optional: source from `home-overview.json` or align with `research-overview.json` `interestsSection.areas`. |
| 3   | `src/components/about/AboutHero.astro:104–105`               | H1 `"A Software Engineer and Independent Researcher"` & placeholder monogram `"MI"` (line 163)    | Acceptable for current owner; optionally move hero headline to `profile.json` if desired.                   |
| 4   | `src/components/about/ProfessionalPillars.astro:8–24`        | 3 pillar cards (`Engineering`, `Research`, `Impact`)                                              | Acceptable static framing; optional JSON extraction only if frequent edits are expected.                    |
| 5   | `src/components/research/ResearchArchitecture.astro:117–121` | Conceptual architecture `<figcaption>` disclaimer                                                 | Optional: add optional `caption` field to `researchOverviewSchema.architecture`.                            |
| 6   | `src/pages/404.astro:14`                                     | Hardcoded title `"Page Not Found — Md Muzahidul Islam"`                                           | Quick Phase 6B fix: use `site.titleTemplate.replace('%s', 'Page Not Found')`.                               |
| 7   | `src/components/layout/Header.astro:40`                      | Brand monogram `"MI"`                                                                             | Intentional visual brand mark; no change required.                                                          |

### Finding 4 (Low Priority — Minor Data Duplication & Asset Ergonomics)

1. **Google Scholar URL stored in two JSON files:** Present in both `src/data/social.json` (`social:google-scholar`) and `src/data/publication-metrics.json` (`profileUrl`). Because `PublicationMetrics.astro` already prioritizes `scholarUrl` from `social.json` (`scholarUrl ?? metrics.profileUrl`), `profileUrl` can simply be omitted from `publication-metrics.json` in Phase 6B so `social.json` is the sole authoritative URL.
2. **Publication thumbnails use fixed category presets only:** `publications.json` maps `thumbnailCategory` to 7 local category rasters under `src/assets/publications/`. This keeps cards visually consistent, though adding an optional `thumbnail?: mediaAssetSchema` override in the future is trivial if paper-specific figures are ever desired.
3. **Hero light-wave lazy loading consistency:** `CredentialsHero.astro`, `ContactHero.astro`, and `HeroWaveVisualization.astro` apply `loading="lazy"` to `.theme-only-light` wave images so dark-mode visitors skip downloading the light raster, whereas `AboutHero.astro`, `ResearchHero.astro`, `PublicationsHero.astro`, `ProjectsHero.astro`, and `ExperienceHero.astro` still use `loading="eager"` on `.theme-only-light`. Switching those 5 tags to `loading="lazy"` in Phase 6B will save ~80–130 KB on initial dark-mode loads.

---

## 3. Cross-Page Synchronization Verification

Verified all shared data flows across the codebase:

- **Profile & Interests (`profile.json` + `skills.json`):** Single source of truth feeding Header, Footer, Homepage, About, and Contact with strict separation between `category: "interest"` and demonstrated skills (`getPublicDemonstratedSkills()`).
- **Social Links (`social.json`):** Single source of truth feeding Header, Footer, Homepage GitHub button, Publications Google Scholar link, and Contact (which also automatically renders any future verified `ORCID`, `ResearchGate`, or other profile).
- **Authoritative CV (`profile.resumeAsset` + `resumeMetadata`):** Single helper `getAuthoritativeCvConfig()` shared identically across Contact, Footer, and Homepage Profile card.
- **Projects & Experience (`projects.json` + `experience.json`):** Synchronized cleanly across `/projects/`, `/experience/` (including dynamic Major Projects count and direct + project-derived `getSkillsForExperience()`), and Homepage cards.
- **Credentials (`education.json`, `certifications.json`, `awards.json`, `memberships.json`):** Synchronized cleanly across `/about/`, `/credentials/`, and Homepage Credentials card via `getHomepageCredentialHighlights()`.

---

## 4. Recommended Real-Content Integration Sequence (Phase 6B → 6D)

To replace placeholders smoothly without regressions, integrate real content in this ordered sequence:

1. **Phase 6B — Pre-Content Quick Fixes (Code Hardening, ~1 small PR):**
   - Fix `AboutHero.astro` portrait glob/path resolution (`src/assets/${normalized}`).
   - Switch `404.astro` title to `site.titleTemplate`.
   - Switch inactive `.theme-only-light` hero wave images in `About/Research/Publications/Projects/Experience` heroes to `loading="lazy"`.
   - Wire Open Graph / Twitter Card meta tags (`site.socialImage`) and brand favicon in `PortfolioLayout.astro`.
   - Remove redundant `profileUrl` from `publication-metrics.json` (falling back strictly to `social.json`).
2. **Phase 6C — Owner Core Identity, Media & Publications Completion:**
   - Upload verified portrait photograph (`src/assets/images/`) and set `profile.portrait`.
   - Configure dedicated public professional email (`profile.publicEmail` + `site.contactPreferences.showEmail: true`), general location (`profile.location`), and sanitized public CV PDF (`public/documents/` + `profile.resumeAsset` / `resumeMetadata`).
   - Supply pending IEEE Xplore DOIs, formal dates, and paper #9 author confirmation for the 4 `accepted` IEEE conference papers in `src/data/publications.json`.
   - Add brand favicon and Open Graph image (`site.socialImage`).
3. **Phase 6D — Populating Real Projects, Work Experience, and Credentials:**
   - Replace empty `src/data/experience.json` with verified employment records and disable `experience.demo.json` (`DEV_EXPERIENCE_DEMO_CONFIG.enabled = false`).
   - Replace empty `src/data/projects.json` with verified engineering projects, real thumbnails (`src/assets/projects/`), verified repository/demo links, and optional Markdown case studies (`src/content/projects/*.md`), then disable `projects.demo.json`.
   - Populate `src/data/certifications.json`, `awards.json`, and `memberships.json` with verified records and issuer logos (`src/assets/credentials/`), then disable credentials demo files (and `contact.demo.json` once real email/location are set).
   - Run full `npm run validate`, inspect production `dist/` preview in Dark and Light modes, and proceed to authorized production release.
