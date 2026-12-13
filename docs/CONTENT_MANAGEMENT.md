# Content Management Guide

This guide explains how structured metadata and Markdown narratives are stored, validated, queried, and safely published in this static portfolio.

## 1. JSON Database Responsibilities (`src/data/`)

All structured metadata lives in twelve JSON files under `src/data/`. UI components never import raw JSON directly; they consume validated selectors from `src/lib/`.

| File                  | Shape     | Responsibility                                                                                                                                                                                    |
| --------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profile.json`        | Singleton | Owner identity (`id`, `name`, `verification`), optional headline, biography summary, location, public email, portrait asset, `interestSkillIds`, and résumé asset.                                |
| `site.json`           | Singleton | Site name, BCP-47 locale, HTTPS `canonicalOrigin`, `basePath`, `titleTemplate`, default description, optional social image, and contact visibility preferences.                                   |
| `skills.json`         | Array     | Controlled vocabulary of skills and professional interests (`category: "interest"` is strictly separated from demonstrated skills). No numeric proficiency scores.                                |
| `education.json`      | Array     | Academic degrees and educational history (`institution`, `qualification`, `startDate`, optional `endDate`, `location`, `fieldOfStudy`, `institutionUrl`, `distinction`).                          |
| `experience.json`     | Array     | Employment and professional roles (`organization`, `role`, `startDate`, optional `endDate`, `current`, `location`, `roleType`, `summary`, `bullets`, optional `projectIds`, optional `skillIds`). |
| `research.json`       | Array     | Research records with explicit `stage` (`interest`, `proposal`, `ongoing`, `completed`), optional `topicSkillIds`, `publicationIds`, `evidenceLinks`, and dates.                                  |
| `publications.json`   | Array     | Bibliographic records with ordered `authors`, `publicationState`, `venue`, `date`, normalized `doi`, `externalUrl`, and `abstract`. Published works require both `date` and `venue`.              |
| `projects.json`       | Array     | Engineering and research projects with `stage`, optional `skillIds`, `researchIds`, `repositoryUrl`, `demoUrl`, `media`, and dates.                                                               |
| `certifications.json` | Array     | Certifications with `title`, `issuer`, `issueDate`, optional `expirationDate`, `verificationUrl`, and `credentialId` (permitted only when `credentialIdPublicConsent: true`).                     |
| `awards.json`         | Array     | Verified honors and awards (`title`, `awardingOrganization`, `date`, optional `description`, `evidenceUrl`).                                                                                      |
| `memberships.json`    | Array     | Professional society or organization memberships (`organization`, `membershipType`, `startDate`, optional `endDate`, optional `current`, `url`).                                                  |
| `social.json`         | Array     | Public social/profile destinations (`platform`, `label`, HTTPS `url`).                                                                                                                            |

## 2. Schema Contracts and Derived Types

- **Authoritative schemas:** `src/schemas/common.ts`, `src/schemas/entities.ts`, and `src/schemas/narratives.ts` define all contracts using Zod (`zod@4.6.7`).
- **Strict objects:** Every schema uses `.strict()` so misspelled or unsupported fields fail validation immediately.
- **Derived types:** `src/types/content.ts` derives all persisted TypeScript types via `z.infer<>` (no duplicated persisted interfaces).
- **Validated invariants:**
  - Global ID uniqueness (`<namespace>:<kebab-key>`) across all 12 files.
  - Per-collection slug uniqueness and rejection of route-reserved slugs (`index`, `404`, `new`, `edit`, `admin`, `api`, `_astro`, `assets`, `public`).
  - Partial calendar dates (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`) validated against real calendar bounds and chronological order (`endDate >= startDate`; `current: true` prohibits `endDate`).
  - Absolute `https://` URLs only (no `http:`, `javascript:`, `data:`, or `#` placeholders); `mailto:` links are generated solely via `mailtoUrl()` in `src/lib/urls.ts`.
  - Safe local asset paths (no `..` traversal) checked for existence under `src/assets/` when referenced.
  - Synthetic fixture markers (`SYNTHETIC_FIXTURE`, `fixture:`) are rejected in production datasets.

## 3. Entity Relationships

All stored references use immutable record IDs (never display titles or slugs) and form a one-directional acyclic graph:

```text
profile.interestSkillIds ──► skills (category: "interest" only)
experience.projectIds    ──► projects
experience.skillIds      ──► skills (direct skills)
projects.skillIds        ──► skills
projects.researchIds     ──► research
research.topicSkillIds   ──► skills
research.publicationIds  ──► publications
publications.authors[].profileId ──► profile.id
```

- **Reverse relationships** (e.g., `getProjectsForSkill`, `getResearchForPublication`, `getExperienceForProject`) are computed centrally in `src/lib/selectors.ts` rather than duplicated in JSON.
- **Experience-to-skills:** `getSkillsForExperience(portfolio, experienceId)` returns `{ direct, projectDerived, all }`, combining `experience.skillIds` and `experience.projectIds → public projects → public skills`, deduplicating by immutable ID, enforcing public visibility on every hop, and working cleanly for roles with zero public projects.
- **Interests vs. demonstrated skills:** `getPublicInterests()` returns `category: "interest"` entries; `getPublicDemonstratedSkills()` strictly excludes `category: "interest"` entries so stated interests are never presented as demonstrated expertise.

## 4. Publishing, Visibility, and Privacy Rules

- **Public eligibility gate:** A record is rendered publicly only when all three hold:
  1. `status === "published"`
  2. `visibility === "public"`
  3. `verification.state === "confirmed"`
- **Strict exclusion:** `draft`, `archived`, `unlisted`, and unconfirmed records never appear in public listings, ID/slug lookups, featured selections, related links, navigation, SEO metadata, detail routes, or static artifacts.
- **Public repository warning:** GitHub repositories expose tracked source files regardless of `status` or `visibility`. **Never** commit secrets, private documents, immigration case materials, confidential employer data, private personal contact details, or unconsented credential IDs to `src/data/` or `src/content/`.

## 5. Markdown Narrative Integration

Long-form narratives live in Astro native Markdown collections:

- `src/content/research/*.md` (frontmatter `recordId: research:<key>`)
- `src/content/publications/*.md` (frontmatter `recordId: publication:<key>`)
- `src/content/projects/*.md` (frontmatter `recordId: project:<key>`)

Frontmatter accepts **only** `recordId`. Duplicating `title`, `slug`, `dates`, `status`, `authors`, or `tags` in Markdown frontmatter fails validation. Records without a Markdown file remain valid listing-only entries with no detail page. Renaming a Markdown filename never changes its URL because detail routes derive from the JSON record's `slug`.

## 6. Examples (Non-Production — Do Not Commit As Real Data)

> **EXAMPLE ONLY — NOT PRODUCTION CONTENT.** Replace all placeholder values with verified, owner-confirmed facts before adding records to `src/data/` or `src/content/`.

### Adding a New Project (`src/data/projects.json`)

```json
{
  "id": "project:example-static-analyzer",
  "slug": "example-static-analyzer",
  "title": "Example Static Analyzer",
  "summary": "Brief owner-verified description of the project scope and engineering outcome.",
  "stage": "active",
  "skillIds": ["skill:system-design"],
  "researchIds": [],
  "repositoryUrl": "https://github.com/root-life28/example-repo",
  "startDate": "2026-01",
  "status": "draft",
  "visibility": "unlisted",
  "featured": false,
  "verification": {
    "state": "pending"
  }
}
```

### Adding a Publication (`src/data/publications.json`)

```json
{
  "id": "publication:example-2026-security",
  "slug": "example-2026-security",
  "title": "Example Paper Title",
  "authors": [
    {
      "name": "Md Muzahidul Islam",
      "profileId": "profile:md-muzahidul-islam"
    },
    {
      "name": "Example Coauthor"
    }
  ],
  "publicationState": "published",
  "venue": "Example Security Conference",
  "date": "2026-06",
  "doi": "10.1234/example.2026.001",
  "externalUrl": "https://example.org/paper",
  "status": "published",
  "visibility": "public",
  "featured": false,
  "verification": {
    "state": "confirmed",
    "confirmedAt": "2026-12-13"
  }
}
```

### Adding a Certification (`src/data/certifications.json`)

```json
{
  "id": "certification:example-cloud-architect",
  "slug": "example-cloud-architect",
  "title": "Example Cloud Certification",
  "issuer": "Example Certifying Body",
  "issueDate": "2025-05-01",
  "expirationDate": "2028-05-01",
  "verificationUrl": "https://example.org/verify/example",
  "credentialId": "EXAMPLE-ID-123",
  "credentialIdPublicConsent": true,
  "status": "published",
  "visibility": "public",
  "featured": false,
  "verification": {
    "state": "confirmed",
    "confirmedAt": "2026-12-13"
  }
}
```

### Adding Employment History (`src/data/experience.json`)

```json
{
  "id": "experience:example-engineering-role",
  "slug": "example-engineering-role",
  "organization": "Example Organization",
  "role": "Software Engineer",
  "startDate": "2024-01",
  "current": true,
  "location": "Remote",
  "roleType": "full-time",
  "summary": "Owner-verified role summary.",
  "bullets": ["Owner-verified engineering contribution."],
  "skillIds": ["skill:distributed-systems"],
  "projectIds": [],
  "status": "published",
  "visibility": "public",
  "featured": false,
  "verification": {
    "state": "confirmed",
    "confirmedAt": "2026-12-13"
  }
}
```

### Adding a Research Narrative (`src/content/research/example-topic.md`)

First ensure the matching record (e.g., `research:example-topic`) exists in `src/data/research.json`, then create the Markdown file with minimal frontmatter:

```markdown
---
recordId: research:example-topic
---

Long-form research overview, methodology, and owner-verified discussion.
```

## 7. Validation Commands and Dependency Policy

Run validation after any content edit:

```sh
npm run validate:content   # Validate all 12 JSON files, schemas, references, assets, and narrative joins
npm run test:unit          # Run Vitest schema, selector, URL, and production-integrity tests
npm run validate           # Full gate: content validation, Astro/TS checks, ESLint, Prettier, Vitest, build, Playwright
```

- **Dependencies:** `zod@4.6.7` (exact-pinned `devDependency`, deduplicated with Astro `7.5.1`) and Astro native Markdown collections power this layer. MDX (`@astrojs/mdx`) remains deferred until a concrete interactive-explanation requirement arises.
