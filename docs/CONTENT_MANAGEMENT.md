# Central Content Management Guide

**Current preview policy:** LinkedIn is the primary contact via `contact-overview.primaryProfileId`; email actions are disabled and production `profile.publicEmail` is rejected. Store raster paths relative to `src/assets/`, CV PDF paths relative to `public/`. Profile subtitle, About heading, focus areas, and pillars are JSON-editable. `site.socialImage` feeds social metadata; sitemap includes only public canonical routes. Publication #9 is draft pending authorship confirmation. Earlier email instructions below are historical and superseded.

**Last updated:** 2026-12-13
**Audience:** Portfolio Owner (`Md Muzahidul Islam`) and future maintainers.
**Authoritative source of truth:** `src/schemas/common.ts`, `src/schemas/entities.ts`, `src/schemas/narratives.ts`, `src/lib/validation.ts`, and `src/lib/selectors.ts`.

This document is the single central owner reference for managing every editable dataset, narrative, image, and document across all eight portfolio pages without editing Astro UI components.

---

## 1. Architecture Overview & Global Rules

> **Design-preview mode:** `src/data/preview-mode.json` is disabled; it can show labelled, noindexed sample records only for datasets that have no real records. See [PREVIEW_MODE.md](PREVIEW_MODE.md).

The portfolio is 100% static (Astro static build, zero backend or external CMS). All structured data lives in **18 validated JSON files** under `src/data/` (**8 singletons** + **10 array collections**), plus **3 optional Markdown narrative collections** under `src/content/`.

### Universal Publishing & Visibility Gate (All 10 Array Collections)

Every array record includes the standard envelope (`createRecordEnvelopeShape`):

| Field          | Required                    | Accepted Values / Rules                                                                                                                                                                                  |
| -------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | Yes                         | Immutable lowercase namespaced kebab-case `<namespace>:<key>` (globally unique across all 18 files). Never rename after creation.                                                                        |
| `slug`         | Yes                         | URL-safe lowercase ASCII kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`). Unique per collection; reserved segments (`index`, `404`, `new`, `edit`, `admin`, `api`, `_astro`, `assets`, `public`) are rejected. |
| `status`       | Yes                         | `"draft"` \| `"published"` \| `"archived"`                                                                                                                                                               |
| `visibility`   | Yes                         | `"public"` \| `"unlisted"`                                                                                                                                                                               |
| `featured`     | No (default `false`)        | `boolean` — prioritizes display in Featured sections and Homepage cards.                                                                                                                                 |
| `order`        | No                          | Integer (`1`, `2`, `3`, ...). Lower numbers sort first; ties break by applicable date descending, then `id` ascending.                                                                                   |
| `verification` | Required for public records | `{ "state": "pending" \| "confirmed", "confirmedAt"?: "YYYY[-MM[-DD]]", "sources"?: ["https://..."] }`                                                                                                   |

**When does a record appear on the website?** Only when **all three** hold:

1. `status === "published"`
2. `visibility === "public"`
3. `verification.state === "confirmed"`

- **To hide without deleting:** Change `"status"` to `"draft"` or `"archived"`, or change `"visibility"` to `"unlisted"`. Hidden records are stripped from HTML, counts, filters, related selectors, and Homepage cards.
- **To delete permanently:** Remove the JSON object from its array file (and remove any orphaned references in other JSON files or Markdown narratives referencing its `id`).
- **Privacy warning:** GitHub repositories expose all tracked files regardless of `status` or `visibility`. **Never** commit personal Gmail addresses, home addresses, private phone numbers, confidential employer artifacts, immigration documents, or unconsented credential IDs to `src/data/` or `src/content/`.

### Universal Value Formats

- **Partial dates:** `"YYYY"`, `"YYYY-MM"`, or `"YYYY-MM-DD"` (calendar-validated, `1900–2100`). Chronological constraints (`endDate >= startDate`, `expirationDate >= issueDate`, `updatedDate >= startDate`) and `current: true` (prohibits `endDate`) are strictly enforced.
- **URLs:** Absolute `https://` URLs only. `http:`, `javascript:`, `data:`, and `#` placeholders fail build validation.
- **Emails (`publicEmail`):** Plain email address (`name@domain.tld`) with **no** `mailto:` prefix and no `:` characters.
- **Local asset paths (`src`):** Relative path without leading `/` or `..` traversal (e.g., `"projects/my-thumb.png"`, `"credentials/aws-logo.png"`). Validated for file existence at build time. **Zero `.svg` files** are permitted while `SEC-001` remains active — use PNG, JPG, or WebP only.

---

## 2. Complete Reference of All 18 Production JSON Datasets (`src/data/`)

### Part A — Configuration & Overview Singletons (8 Files)

---

#### 2.1 `src/data/profile.json`

- **Purpose:** Authoritative owner identity, biography, stated interests, portrait, public contact fields, and CV document metadata.
- **Affected website pages:** All 8 pages (Header brand name, Footer brand/CV/email), Homepage (`/`), About (`/about/`), Contact (`/contact/`).
- **Required fields:** `id` (`"profile:<key>"`), `name`, `verification`.
- **Optional fields:** `headline`, `bioSummary`, `bioParagraphs` (`string[]`, min 1), `location` (general city/region only), `publicEmail`, `publicPhone`, `portrait` (`{ src, alt, caption?, width?, height? }`), `interestSkillIds` (`"skill:<key>"[]` — must reference `category: "interest"` skills only), `resumeAsset` (relative path to public PDF), `resumeMetadata` (`{ label?, version?, updatedAt? }`).
- **Validation requirements:** If any public profile claim (`headline`, `bioSummary`, `location`, `publicEmail`, `portrait`, `resumeAsset`, `interestSkillIds`) is populated, `verification.state` must be `"confirmed"`. Referenced `portrait.src` must exist under `src/assets/`; `resumeAsset` must exist under `public/` or `src/assets/`.
- **Example (non-production excerpt):**
  ```json
  {
    "id": "profile:md-muzahidul-islam",
    "name": "Md Muzahidul Islam",
    "headline": "Software Engineer · Independent Researcher",
    "bioSummary": "Concise verified summary.",
    "location": "Beaumont, Texas, USA",
    "publicEmail": "contact@example.org",
    "portrait": {
      "src": "images/portrait.jpg",
      "alt": "Portrait of Md Muzahidul Islam",
      "caption": "Shown under the name on the About page"
    },
    "resumeAsset": "documents/md-muzahidul-islam-cv.pdf",
    "resumeMetadata": {
      "label": "Download CV",
      "version": "1.0",
      "updatedAt": "2026-12"
    },
    "verification": { "state": "confirmed", "confirmedAt": "2026-12-13" }
  }
  ```
- **Editing workflow:** Edit values in place (singleton — never delete this file). Remove any optional key to hide that element automatically.

---

#### 2.2 `src/data/site.json`

- **Purpose:** Site-wide metadata, canonical origin, base path, title template, and global contact display switches.
- **Affected website pages:** All 8 pages + `404.html` (HTML `<title>`, `<meta name="description">`, `<link rel="canonical">`, Footer/Contact email & social visibility).
- **Required fields:** `id` (`"site:<key>"`), `siteName`, `locale` (BCP-47 e.g. `"en-US"`), `canonicalOrigin` (HTTPS origin without trailing slash, e.g. `"https://muzahidul.xyz"`), `basePath` (starts and ends with `/`, e.g. `"/"`), `titleTemplate` (must contain `"%s"`), `defaultDescription`.
- **Optional fields:** `socialImage` (`mediaAsset`), `contactPreferences` (`{ showEmail: boolean, showSocial: boolean }`).
- **Validation requirements:** Strict HTTPS origin, valid `basePath`, `%s` placeholder required in `titleTemplate`, `socialImage.src` checked under `src/assets/` if set.
- **Editing workflow:** Update `contactPreferences.showEmail` to `true` only once a verified `publicEmail` is added in `profile.json`.

---

#### 2.3 `src/data/research-overview.json`

- **Purpose:** Configures the Research page hero, four Research Interests cards, five-stage Proposed Research Methodology, Directions header, and Conceptual Research Architecture diagram.
- **Affected website pages:** Research (`/research/`).
- **Required fields:** `id` (`"overview:research"`), `hero` (`eyebrow`, `headline`, `description`, `overviewCtaLabel`, `publicationsCtaLabel`), `interestsSection` (`title`, `areas[]` with `id: "area:<key>"`, `title`, `description`, `icon`), `methodology` (`title`, `framingLabel`, `stages[]` with `stageNumber`, `title`, `icon`, `points[]`), `directionsSection` (`title`, `framingLabel`), `architecture` (`title`, `framingLabel`, `inputLayerTitle`, `inputs[]`, `pipelineTitle`, `pipelineSteps[]`, `outputLayerTitle`, `outputs[]`).
- **Accepted icon values (`RESEARCH_ICON_MARKERS`):** `"shield"`, `"cloud"`, `"layers"`, `"bars"`, `"database"`, `"cog"`, `"flask"`, `"chart"`, `"cube"`, `"nodes"`, `"doc"`, `"pulse"`, `"network"`, `"chip"`, `"bell"`, `"search"`.
- **Editing workflow:** Edit text, add/remove/reorder `areas`, `stages`, or `architecture` nodes directly in JSON.

---

#### 2.4 `src/data/publication-metrics.json`

- **Purpose:** Stores the dated Google Scholar academic metrics snapshot and Publications hero copy.
- **Affected website pages:** Publications (`/publications/`).
- **Required fields:** `id` (`"metrics:publications"`), `hero` (`eyebrow`, `heading`, `description`), `source`, `snapshotDate` (partial date), `publicationCount`, `citationCount`, `hIndex`, `i10Index` (all non-negative integers).
- **Optional fields:** `profileUrl` (`https://` fallback if not in `social.json`), `publicationCountNote`.
- **Editing workflow:** Whenever Google Scholar counts change, update the integers and `snapshotDate` in this single file.

---

#### 2.5 `src/data/projects-overview.json`

- **Purpose:** Configures the Engineering Projects hero, section headings, and authoritative filter categories.
- **Affected website pages:** Engineering Projects (`/projects/`).
- **Required fields:** `id` (`"overview:projects"`), `hero` (`eyebrow`, `heading`, `description`), `categories[]` (min 1; each `{ id: slug, label, icon }`).
- **Optional fields:** `featuredSectionHeading`, `moreSectionHeading`.
- **Accepted icon values (`PROJECT_ICON_MARKERS`):** `"nodes"`, `"shield"`, `"cloud"`, `"chart"`, `"chip"`, `"layers"`, `"lock"`, `"database"`, `"pulse"`, `"bell"`, `"cog"`, `"cube"`.
- **Validation requirements:** Category `id: "all"` is reserved (automatically generated); duplicate category IDs fail validation; every category ID referenced in `projects.json` must exist here.

---

#### 2.6 `src/data/experience-overview.json`

- **Purpose:** Configures Work Experience hero, sidebar headings, and empty-state copy.
- **Affected website pages:** Work Experience (`/experience/`).
- **Required fields:** `id` (`"overview:experience"`), `hero` (`eyebrow`, `heading`, `description`).
- **Optional fields:** `sidebarHeading`, `coreAreasHeading`, `coreAreas` (curated string list; derived from technologies if omitted), `emptyState` (`{ heading, description }`).

---

#### 2.7 `src/data/credentials-overview.json`

- **Purpose:** Configures Credentials & Recognition hero, overview summary labels, section headings, and empty-state copy.
- **Affected website pages:** Credentials (`/credentials/`).
- **Required fields:** `id` (`"overview:credentials"`), `hero` (`eyebrow`, `heading`, `description`).
- **Optional fields:** `overviewLabels` (`{ certifications, awards, memberships }`), `sections` (`{ certificationsHeading, awardsHeading, membershipsHeading }`), `emptyState` (`{ heading, description }`).

---

#### 2.8 `src/data/contact-overview.json`

- **Purpose:** Configures Contact hero, section headings, availability status, contact visibility toggles, collaboration categories, and closing CTA.
- **Affected website pages:** Contact (`/contact/`).
- **Required fields:** `id` (`"overview:contact"`), `hero` (`eyebrow`, `heading`, `description`), `collaborations[]` (min 1; each `{ id: slug, title, description, icon, topics?, order?, visible }`).
- **Optional fields:** `sections` (`{ contactInfoHeading, profilesHeading, collaborationHeading, cvHeading? }`), `availability` (`{ statusLabel, summary, responseExpectation?, visible }`), `preferences` (`{ showEmail, showLocation, showPhone, showSocial, showCv }`), `cta` (`{ eyebrow?, heading, description, primaryLabel?, secondaryLabel?, visible }`).
- **Accepted icon values (`CONTACT_ICON_MARKERS`):** `"briefcase"`, `"flask"`, `"code"`, `"message"`, `"mail"`, `"pin"`, `"phone"`, `"download"`, `"globe"`, `"clock"`.
- **Editing workflow:** Add/edit/delete entries in `collaborations`, adjust `order`, or set `"visible": false` to hide a category without deleting it. Duplicate collaboration `id` values fail validation.

---

### Part B — Entity Array Collections (10 Files)

---

#### 2.9 `src/data/education.json`

- **Purpose:** Academic degrees and educational history.
- **Affected website pages:** About (`/about/` Education timeline), Homepage (`/` Credentials summary card).
- **Required fields:** Envelope (`id: "education:<key>"`, `slug`, `status`, `visibility`) + `institution`, `qualification`.
- **Optional fields:** `startDate`, `endDate`, `location`, `completionStatus` (e.g. `"Completed"`), `fieldOfStudy`, `institutionUrl` (`https://`), `distinction`.
- **Validation requirements:** `endDate >= startDate` when both provided.
- **Example (non-production):**
  ```json
  {
    "id": "education:example-ms",
    "slug": "example-ms-university",
    "institution": "Example University",
    "qualification": "Master of Science in Computer Science",
    "location": "City, State, Country",
    "completionStatus": "Completed",
    "order": 1,
    "status": "published",
    "visibility": "public",
    "featured": false,
    "verification": { "state": "confirmed", "confirmedAt": "2026-12-13" }
  }
  ```

---

#### 2.10 `src/data/skills.json`

- **Purpose:** Single controlled vocabulary for both demonstrated technical skills and ongoing professional/research interests (no fabricated proficiency percentages).
- **Affected website pages:** Homepage (`/` Research Interests card), Footer (highlighted interests), About (`/about/` Technical Expertise & Research Interests), plus resolved cross-links in Research, Projects, Experience, and Certifications.
- **Required fields:** Envelope (`id: "skill:<key>"`, `slug`, `status`, `visibility`) + `label`, `category`.
- **Optional fields:** `description`.
- **Accepted `category` values:**
  - `"interest"` → Rendered **only** as research/professional interests (excluded from `getPublicDemonstratedSkills()`).
  - Demonstrated skill groups on `/about/`: `"language"` (Programming Languages), `"framework"` (Software Engineering), `"domain"` (Artificial Intelligence), `"security"` (Cybersecurity), `"infrastructure"` (Cloud & Infrastructure), `"database"` (Database Technologies), `"tooling"` (Tooling), `"methodology"` (Methodologies).
- **Validation requirements:** Any skill referenced by `profile.interestSkillIds` must have `category: "interest"`. Deleting a skill referenced by `profile`, `research`, `projects`, `experience`, or `certifications` fails referential validation until the reference is removed.

---

#### 2.11 `src/data/research.json`

- **Purpose:** Research directions and ongoing/completed research records.
- **Affected website pages:** Research (`/research/` Directions cards) and `/research/[slug]/` (automatically generated when a matching Markdown narrative exists in `src/content/research/`).
- **Required fields:** Envelope (`id: "research:<key>"`, `slug`, `status`, `visibility`) + `title`, `summary`, `stage`.
- **Accepted `stage` values:** `"interest"` \| `"proposal"` \| `"ongoing"` \| `"completed"`.
- **Optional fields:** `directionRole` (e.g. `"Primary Direction"`), `tags` (`string[]`), `topicSkillIds` (`"skill:<key>"[]`), `publicationIds` (`"publication:<key>"[]`), `evidenceLinks` (`{ label, url }[]`), `startDate`, `endDate`.
- **Validation requirements:** `endDate >= startDate`; all `topicSkillIds` and `publicationIds` must exist and contain no duplicates.

---

#### 2.12 `src/data/publications.json`

- **Purpose:** Verified bibliographic records powering the searchable/filterable Publications list, BibTeX export, and Homepage Selected Publications card.
- **Affected website pages:** Publications (`/publications/`), `/publications/[slug]/` (when a Markdown narrative exists), Homepage (`/` Selected Publications card), Research detail pages (via `research.publicationIds`).
- **Required fields:** Envelope (`id: "publication:<key>"`, `slug`, `status`, `visibility`) + `title`, `authors` (`[{ name, profileId?, orcid?, url? }]`, min 1, order preserved), `publicationState`.
- **Accepted `publicationState` values:** `"preprint"` \| `"submitted"` \| `"under-review"` \| `"accepted"` \| `"published"`.
- **Accepted `publicationType` values:** `"journal-article"` \| `"conference-paper"` \| `"preprint"`.
- **Accepted `thumbnailCategory` values:** `"malware"`, `"explainable-ai"`, `"cybersecurity"`, `"cloud-computing"`, `"software-performance"`, `"predictive-analytics"`, `"healthcare-ai"`, `"cloud-systems"`, `"educational-ml"`.
- **Optional fields:** `publicationType`, `venue`, `date`, `volume`, `issue`, `pages`, `doi` (normalized `10.<registrant>/<suffix>`), `externalUrl` (`https://`), `citationCount` (non-negative int), `topics` (`string[]`), `summary`, `abstract`, `thumbnailCategory`, `relevanceRank` (positive int for default Relevance sort).
- **Validation requirements:** `publicationState: "published"` requires both `date` and `venue`. `authors[].profileId` must match `profile.json`'s `id`. Missing optional DOIs/links hide publisher/BibTeX actions automatically.

---

#### 2.13 `src/data/projects.json`

- **Purpose:** Authoritative engineering projects database driving `/projects/`, dynamic category filters, featured architecture/results showcase, case study routes, and Homepage Engineering Projects card.
- **Affected website pages:** Projects (`/projects/`), `/projects/[slug]/` (when a Markdown narrative exists), Homepage (`/` Engineering Projects card), Experience sidebar (only projects a role links through `projectIds`).
- **Required fields:** Envelope (`id: "project:<key>"`, `slug`, `status`, `visibility`) + `title`, `summary`, `stage`.
- **Accepted `stage` values:** `"concept"` \| `"in-progress"` \| `"active"` \| `"completed"` \| `"maintained"` \| `"archived"`.
- **Optional fields:** `detailedDescription`, `categories` (must match `projects-overview.json` category IDs), `topics`, `technologies`, `skillIds`, `researchIds`, `statusNote`, `relatedProjects`, `relatedPublications`, `repositoryUrl`, `demoUrl`, `documentationUrl`, `thumbnail` (`mediaAsset`), `media` (`mediaAsset[]`), `architecture` (`{ title?, framingLabel?, pipeline[], supportNodes?, connections? }`), `results` (`{ title?, framingLabel?, metrics[], verifiedAt, evidence[], note?, chartLabel?, chartSeries?, highlightIndex? }`), `startDate`, `endDate`, `updatedDate`.
- **Validation requirements:** Every `categories[]` ID must exist in `projects-overview.json`; `results` requires `verifiedAt` and at least 1 `evidence[]` link; `thumbnail.src` and `media[].src` must exist under `src/assets/`; `endDate >= startDate` and `updatedDate >= startDate`; demo IDs (`project:demo-`) are rejected in production.
- **Detailed guide:** See also [PROJECT_MANAGEMENT.md](PROJECT_MANAGEMENT.md).

---

#### 2.14 `src/data/experience.json`

- **Purpose:** Authoritative employment history driving the Work Experience vertical timeline, dynamic At a Glance sidebar (non-overlapping duration, organizations count, major projects count, core areas), and Homepage Experience card.
- **Affected website pages:** Work Experience (`/experience/`), Homepage (`/` Professional Experience card).
- **Required fields:** Envelope (`id: "experience:<key>"`, `slug`, `status`, `visibility`) + `organization`, `role`, `startDate`.
- **Accepted `roleType` values:** `"full-time"` \| `"part-time"` \| `"contract"` \| `"internship"` \| `"research"` \| `"advisory"` \| `"volunteer"`.
- **Optional fields:** `endDate`, `current` (`boolean`), `displayPeriod`, `location`, `roleType`, `summary`, `bullets`, `responsibilities` (`string[]`), `achievements` (`string[]`), `technologies` (`string[]`), `projectIds` (`"project:<key>"[]`), `skillIds` (`"skill:<key>"[]`).
- **Validation requirements:** `current: true` prohibits `endDate`; `endDate >= startDate`; all `projectIds` and `skillIds` must exist without duplicates; demo IDs (`experience:demo-`) are rejected in production.
- **Detailed guide:** See also [EXPERIENCE_MANAGEMENT.md](EXPERIENCE_MANAGEMENT.md).

---

#### 2.15 `src/data/certifications.json`

- **Purpose:** Authoritative learning credentials and certifications driving `/credentials/` certifications grid, dynamic summary counts, automatic expiration calculation, and Homepage Credentials highlights.
- **Affected website pages:** Credentials (`/credentials/`), Homepage (`/` Credentials summary card).
- **Required fields:** Envelope (`id: "certification:<key>"`, `slug`, `status`, `visibility`) + `title`, `issuer`, `issueDate`.
- **Optional fields:** `credentialType` (`"professional-certificate"` \| `"specialization"` \| `"course-certificate"` \| `"certification-exam"`), `issuerShortName`, `platform`, `courseCount`, `courses`, `expirationDate`, `credentialStatus` (`"completed"` \| `"active"` \| `"in-progress"` \| `"expired"` \| `"no-expiration"`), `category`, `description`, `logo` (`mediaAsset`), `thumbnail` (`mediaAsset`), `skills` (`string[]`), `skillIds` (`"skill:<key>"[]`), `credentialUrl` (drives **View Credential**), `verificationUrl` (drives **Verify Credential**), `credentialId`, `credentialIdPublicConsent` (`boolean`).
- **Validation requirements:** `expirationDate >= issueDate`; `credentialId` fails validation unless `credentialIdPublicConsent: true`; `logo.src` / `thumbnail.src` checked under `src/assets/`; `skillIds` validated against `skills.json`; demo IDs (`certification:demo-`) rejected in production.

---

#### 2.16 `src/data/awards.json`

- **Purpose:** Verified academic and technical recognitions.
- **Affected website pages:** Credentials (`/credentials/`), Homepage (`/` Credentials summary card).
- **Required fields:** Envelope (`id: "award:<key>"`, `slug`, `status`, `visibility`) + `title`, `awardingOrganization`, `date`.
- **Optional fields:** `category`, `description`, `selectionCriteria`, `image` (`mediaAsset`), `evidenceUrl` (`https://`).
- **Validation requirements:** `image.src` checked under `src/assets/`; demo IDs (`award:demo-`) rejected in production. Never fabricate acceptance rates or competitive statistics.

---

#### 2.17 `src/data/memberships.json`

- **Purpose:** Verified professional and academic organization affiliations.
- **Affected website pages:** Credentials (`/credentials/`), Homepage (`/` Credentials summary card).
- **Required fields:** Envelope (`id: "membership:<key>"`, `slug`, `status`, `visibility`) + `organization`, `membershipType` (grade), and at least one of `startDate`, `endDate`, `certificateYear`.
- **Optional fields:** `endDate`, `current` (`boolean`), `description`, `logo` (`mediaAsset`), `url` (`https://` public verification URL).
- **Additional optional fields:** `fullName`, `parentOrganization`, `section`, `standing` (`"good-standing"` \| `"unconfirmed"`), `websiteUrl` (drives **Official Organization**), `membershipInfoUrl`.
- **Validation requirements:** `current: true` prohibits `endDate`; `endDate >= startDate`; `logo.src` checked under `src/assets/`; no membership ID field exists (strictly rejected by `.strict()`); demo IDs (`membership:demo-`) rejected in production.
- **Detailed guide:** See also [CREDENTIALS_MANAGEMENT.md](CREDENTIALS_MANAGEMENT.md).

---

#### 2.18 `src/data/social.json`

- **Purpose:** Authoritative public social and academic profile links.
- **Affected website pages:** Header (`GitHub`, `LinkedIn`, `Google Scholar`), Footer (`GitHub`, `LinkedIn`, `Google Scholar`), Homepage (`GitHub` CTA), Publications (`Google Scholar` profile button), Contact (all verified public profiles, including optional `ORCID`, `ResearchGate`, or others).
- **Required fields:** Envelope (`id: "social:<key>"`, `slug`, `status`, `visibility`) + `platform`, `label`, `url` (`https://`).
- **Validation requirements:** Strict `https://` URLs only; adding/updating a verified link propagates automatically across every linked page.

---

## 3. Markdown Narrative Collections (`src/content/`)

Long-form narratives are optional and joined solely via immutable `recordId`:

| Directory                       | Joined JSON File             | Generated Route         | Frontmatter Contract               |
| ------------------------------- | ---------------------------- | ----------------------- | ---------------------------------- |
| `src/content/research/*.md`     | `src/data/research.json`     | `/research/<slug>/`     | `recordId: research:<key>` only    |
| `src/content/publications/*.md` | `src/data/publications.json` | `/publications/<slug>/` | `recordId: publication:<key>` only |
| `src/content/projects/*.md`     | `src/data/projects.json`     | `/projects/<slug>/`     | `recordId: project:<key>` only     |

- Frontmatter accepts **only** `recordId` (strict schema). Never duplicate `title`, `slug`, `date`, or `tags` in Markdown frontmatter.
- Orphaned Markdown files (missing JSON parent), duplicate narratives for one `recordId`, or empty Markdown bodies fail build validation.
- Records without a Markdown file render cleanly as listing-only cards with no broken detail links.

---

## 4. Image, Media & Document Management

| Asset Type                                 | Recommended Storage Location                                             | JSON Reference Format                                                                 | Automatic Optimization                       | Validation                            |
| ------------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------- |
| Owner portrait                             | `src/assets/images/` (remove EXIF/GPS metadata first)                    | `profile.json` → `portrait.src`                                                       | Astro `<Image>` → WebP                       | Checked under `src/assets/`           |
| Project thumbnails & gallery               | `src/assets/projects/`                                                   | `projects.json` → `thumbnail.src` / `media[].src`                                     | Astro `import.meta.glob` → WebP              | Checked under `src/assets/`           |
| Publication thumbnails                     | `src/assets/publications/` (7 category presets)                          | `publications.json` → `thumbnailCategory` enum                                        | Astro `<Image>` → WebP                       | Enum-validated                        |
| Certification/award/org logos & thumbnails | `src/assets/credentials/`                                                | `certifications/awards/memberships.json` → `logo.src` / `thumbnail.src` / `image.src` | Astro `import.meta.glob` → WebP              | Checked under `src/assets/`           |
| Public CV / Résumé PDF                     | `public/documents/`                                                      | `profile.json` → `resumeAsset: "documents/<file>.pdf"`                                | Served statically at `/documents/<file>.pdf` | Checked in `public/` or `src/assets/` |
| Open Graph social image                    | `src/assets/images/` (or `public/images/` once OG tags wired in Phase 6) | `site.json` → `socialImage.src`                                                       | Planned in Phase 6                           | Checked under `src/assets/`           |

**Format policy:** Use **PNG, JPG, or WebP** for images and **PDF** for the public CV. **Never add `.svg` files** while `SEC-001` remains active.

---

## 5. Cross-Page Synchronization Matrix

| Authoritative Source                                                | Pages & Components Updated Automatically                                                                                                            |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profile.json` (`name`, `headline`, `bioSummary`, `bioParagraphs`)  | Header, Footer, Homepage (`/`), About (`/about/`), Contact (`/contact/`)                                                                            |
| `profile.json` (`publicEmail`) + `site.json` (`showEmail`)          | Footer (`Email` link) & Contact (`Compose Email`, `Copy Email`, CTA)                                                                                |
| `profile.json` (`resumeAsset`, `resumeMetadata`)                    | Footer (`Download CV`), Homepage (`Profile` card), Contact (`Curriculum Vitae`) via shared `getAuthoritativeCvConfig()`                             |
| `social.json` (`GitHub`, `LinkedIn`, `Google Scholar`, others)      | Header, Footer, Homepage (`GitHub` CTA), Publications (`Google Scholar`), Contact (all verified profiles)                                           |
| `skills.json` (`category: "interest"`) + `profile.interestSkillIds` | Homepage (`Research Interests`), About (`Research Interests`), Footer                                                                               |
| `skills.json` (demonstrated categories)                             | About (`Technical Expertise`), plus resolved tags in Research, Projects, Experience, Certifications                                                 |
| `education.json`                                                    | About (`Education` timeline), Homepage (`Credentials` card)                                                                                         |
| `publications.json`                                                 | Publications (`/publications/`), Homepage (`Selected Publications` card), Research detail pages                                                     |
| `projects.json`                                                     | Projects (`/projects/`), `/projects/[slug]/`, Homepage (`Engineering Projects` card), Experience (`Major Projects` stat, role-linked projects only) |
| `experience.json`                                                   | Work Experience (`/experience/`), Homepage (`Professional Experience` card)                                                                         |
| `certifications.json`, `awards.json`, `memberships.json`            | Credentials (`/credentials/`), Homepage (`Credentials` card)                                                                                        |

---

## 6. Local Development Demo Mode & Production Isolation

Local `astro dev` (`http://localhost:4321`) loads isolated demo datasets controlled by `src/config/dev-demo.ts`:

- `src/data/projects.demo.json` + `src/content/projects-demo/*.md` (disabled in `src/config/dev-demo.ts`; kept as a test fixture)
- `src/data/experience.demo.json` (toggle: `DISABLE_EXPERIENCE_DEMO=true`)
- `src/data/{certifications,awards,memberships}.demo.json` (toggle: `DISABLE_CREDENTIALS_DEMO=true`)
- `src/data/contact.demo.json` (toggle: `DISABLE_CONTACT_DEMO=true`)

**Triple production safeguard:**

1. All `is*DemoModeEnabled()` helpers unconditionally return `false` when `import.meta.env.PROD === true`, `NODE_ENV === 'production'`, or `VITEST === 'true'`.
2. `loadPortfolioFromDisk()` and `loadDevContactDemoOverlay()` throw immediately if forced in production.
3. Stage 9 validation (`SYNTHETIC_MARKER_PATTERN`) rejects `SYNTHETIC_FIXTURE`, `fixture:`, `project:demo-`, `experience:demo-`, `certification:demo-`, `award:demo-`, and `membership:demo-` in production datasets, and automated unit + Playwright E2E tests verify zero demo strings appear in `dist/`.

---

## 7. Validation Commands After Every Content Edit

```sh
npm run validate:content   # Validate all 18 JSON files, schemas, references, assets, and Markdown joins
npm run check              # Astro diagnostics + strict TypeScript check
npm run test:unit          # Vitest schema, selector, contrast, and production isolation suite
npm run build && npm run check:links   # Static build + internal href/asset/canonical/0-SVG verification
npm run validate           # Complete CI gate including ESLint, Prettier, and Playwright E2E
```
