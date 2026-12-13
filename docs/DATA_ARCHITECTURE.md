# Data architecture

## Ownership and contracts

JSON is the authoritative structured metadata store. Markdown/MDX holds long-form narrative only. A schema module defines each record using Zod; derive TypeScript data types from those schemas to prevent drift. Define explicit TypeScript interfaces for component props and service boundaries where appropriate. Do not maintain a second independent interface describing the same persisted record.

Use singleton objects for `profile.json` and `site.json`; use arrays for the other files. Unknown schema fields should fail validation to catch misspellings. Missing optional values are omitted, not represented by invented values, empty links, or ambiguous empty strings. Empty arrays are valid when there are no verified records.

## Common record envelope

Every array record has an immutable `id`, stable URL-safe `slug`, `status` (`draft`, `published`, or `archived`), `visibility` (`public` or `unlisted`), `featured` (default false), and optional integer `order`. Use namespaced IDs such as `project:<stable-key>` and lowercase ASCII kebab-case slugs. IDs must be unique across the dataset; slugs must be unique within each collection/route namespace. Reserve `index` and other route-reserved segments.

An optional `verification` object records confirmation state (`pending` or `confirmed`), non-sensitive source URLs, and confirmation date. Records asserting professional facts must be confirmed before public publication; owner confirmation is sufficient for facts without public evidence. Do not commit private evidence documents or sensitive review notes. The profile needs the same review before publication.

`status` is editorial status, not research lifecycle, employment status, or publication review status. Publicly rendered eligibility is `status = published` and `visibility = public`. Only eligible records appear in listings, detail routes, metadata, sitemap, client filter data, and related links. `unlisted`, `draft`, and `archived` records are excluded from all generated output in the initial model. Unlisted does not create a secret public URL. No confidential record belongs in Git regardless of flags.

`featured` affects placement only after eligibility filtering. Sort by explicit `order` first, then descending applicable date with missing dates last, then stable `id` as tie-breaker. Do not derive an achievement date from a filename or file modification time.

## File contracts

Fields listed as required below are required when the record exists; public professional records additionally require confirmation. Shared envelope fields apply to all array records.

| File | Required domain fields | Optional fields and references |
| --- | --- | --- |
| `profile.json` | `id`, `name`, `verification` | Approved headline, biography summary, `bioParagraphs` (optional multi-paragraph biography), location, public email, portrait asset/alt text, interest skill IDs, résumé asset. Name is known; other facts require owner input. |
| `education.json` | institution, qualification | Start date (optional when unconfirmed), end date, location, completion status, field of study, public institution URL, approved distinction text. |
| `skills.json` | label, category | Description; `category: "interest"` strictly distinguishes stated professional interests from demonstrated skills/expertise. No invented numeric proficiency scores. |
| `research.json` | title, summary, research stage | Optional `directionRole`, optional display `tags`, topic skill IDs, related publication IDs, evidence links, dates, narrative join. Stage distinguishes interest, proposal, ongoing, and completed work. |
| `research-overview.json` | `id`, `hero`, `interestsSection`, `methodology`, `directionsSection`, `architecture` | Validated singleton (Phase 5C) storing structured Research hero copy, 4 interest area cards, 5-stage proposed methodology workflow, and conceptual architecture layers. |
| `publications.json` | title, ordered authors, publication state | Publication type, venue, year/date, volume, issue, pages, DOI, verified external URL, verified citation count, research topics, concise summary, abstract, decorative thumbnail category, relevance rank, narrative join. Published state requires a date/year and venue or a clearly identified publication outlet. Preprints and accepted papers remain labeled as such. |
| `publication-metrics.json` | `id`, `hero`, `source`, `snapshotDate`, `publicationCount`, `citationCount`, `hIndex`, `i10Index` | Optional `profileUrl` and `publicationCountNote` (Phase 5D). Stores dated academic metrics separately from individual publication records so profile metrics are never derived from incomplete lists. |
| `projects.json` | title, summary, project stage | Skill IDs, research IDs, repository/demo URLs, media, dates, narrative join. |
| `experience.json` | organization, role, start date | End date, current flag, location, role type, approved summary/bullets, optional `projectIds`, optional `skillIds` (Phase 2 approved extension). |
| `certifications.json` | title, issuer, issue date | Expiration, public verification URL; `credentialId` allowed only when `credentialIdPublicConsent` is explicitly `true`. |
| `awards.json` | title, awarding organization, date | Description, public evidence URL. |
| `memberships.json` | organization, membership type, start date | End date, public URL. Do not imply ongoing status without confirmation. |
| `social.json` | platform, label, HTTPS URL | Display ordering only through common envelope. |
| `site.json` | site name, locale, canonical origin, base path, title template, default description | Approved social image, contact display preferences. Deployment branch and CI settings belong in repository configuration, not public content. |

Use explicit author objects with display name and optional verified ORCID/URL; the portfolio owner's author entry may reference the profile ID to avoid repeating authoritative identity information. Do not guess coauthor order. DOI normalization must preserve the identifier and reject malformed values.

## Dates and URLs

Allow deliberate date precision: `YYYY`, `YYYY-MM`, or `YYYY-MM-DD` where appropriate. Validate calendar ranges, retain precision for display, and define deterministic comparison without browser timezone conversion. `current = true` prohibits an end date; otherwise an omitted end date means unknown, not automatically “Present.” End dates cannot precede start dates; reject impossible certification validity intervals. Publication date and editorial confirmation date are different fields.

Require HTTPS for ordinary external URLs; explicitly allow `mailto:` only for a validated public email link generated by the contact layer. Reject executable schemes, dummy `#` links, path traversal, and unresolved local assets. Optional absent URLs produce plain text or omitted actions. Exact domain configuration is a release blocker, not a value to fabricate.

## Metadata and narrative joins

Narratives live under `src/content/{research,publications,projects}/`. Minimal frontmatter contains `recordId`; title, summary, slug, dates, publication controls, authors, and tags remain in JSON. A narrative joins by immutable record ID, so renaming a body file does not change a route.

Each metadata record can have zero or one narrative. Every narrative must reference exactly one existing record of the matching collection. Orphaned bodies, multiple bodies for one record, or mismatched collection references fail validation. A public metadata entry without a body is a valid listing-only item, with no internal detail link. A joined body generates a route only when its metadata is eligible. References from public records to unpublished records must not leak their names or URLs; optional related links are filtered, and explicit narrative links to omitted routes fail link checking.

Use Markdown by default. MDX is an opt-in for reviewed interactive explanations and a small allowlist of components, not arbitrary third-party executable content.

## Relationships and duplicate avoidance

Store `experience → projectIds`, `experience → skillIds`, `project → researchIds`, `project → skillIds`, `research → topicSkillIds`, `research → publicationIds`, and `profile → interestSkillIds` in one direction; compute reverse relationships centrally in `src/lib/selectors.ts` rather than maintaining bidirectional links in JSON. Skills and social links each have a single source. Biography summary stays in the profile; long-form prose can expand it without duplicating structured dates or credentials. Navigation labels are presentation/configuration, never invented professional facts.

### Phase 2 contract extensions — 2026-12-13

- **Experience-to-skills (Decision 2):** `experience.json` supports optional `skillIds` directly alongside `projectIds`. The selector `getSkillsForExperience()` computes both direct skills (`experience.skillIds → skills`) and project-derived skills (`experience.projectIds → public projects → public skills`), preserves their distinction (`{ direct, projectDerived, all }`), enforces public publishing/visibility rules across every hop, deduplicates `all` by immutable ID, sorts deterministically, and supports employment records with no associated public projects.
- **Professional interests vs. demonstrated skills (Decision 3):** Eight owner-stated interests are seeded in `src/data/skills.json` with `category: "interest"` and referenced via `profile.json`'s `interestSkillIds`. Selectors strictly separate them: `getPublicInterests()` returns interest records, while `getPublicDemonstratedSkills()` excludes `category: "interest"` so stated interests are never represented as verified expertise or completed work.

### Phase 5B contract extensions — 2026-12-13

- **Education optional fields:** `educationSchema` (`src/schemas/entities.ts`) supports optional `location`, optional `startDate` (so degrees with unconfirmed start/graduation dates never require invented dates), and optional `completionStatus` alongside `endDate`, `fieldOfStudy`, `institutionUrl`, and `distinction`. When both `startDate` and `endDate` are present, chronological consistency (`endDate >= startDate`) remains strictly enforced.
- **Multi-paragraph biography & database skill category:** Added optional `bioParagraphs` on `profileSchema` (keeping `bioSummary` concise for Homepage cards while rendering structured multi-paragraph About prose) and added `'database'` to `SKILL_CATEGORIES` for clean categorization of database technologies.

### Phase 5C contract extensions — 2026-12-13

- **Research overview singleton (`research-overview.json`):** Added a strict Zod-validated singleton (`researchOverviewSchema`, `getResearchOverview()`) holding Research hero metadata, 4 Research Interest cards, 5 proposed Research Methodology stages, and Conceptual Research Architecture layers.
- **Research directions fields:** Added optional `directionRole` and `tags` to `researchSchema` so research direction cards display prioritized positioning (`Primary Direction`, `Complementary Area`, `Exploratory Direction`) and concise topic tags alongside immutable `topicSkillIds` references without altering curated demonstrated skills in `skills.json`.

### Phase 5D contract extensions — 2026-12-13

- **Publication metrics singleton (`publication-metrics.json`):** Added strict Zod-validated `publicationMetricsSchema` (`getPublicationMetrics()`) storing dated Google Scholar snapshot metrics and source attribution outside UI components.
- **Additive publication metadata:** Extended `publicationSchema` with optional `publicationType`, `topics`, `citationCount`, `volume`, `issue`, `pages`, `summary`, `thumbnailCategory`, and `relevanceRank`, paired with `getPublicPublicationsByRelevance()` and `buildBibTeX()` (emits BibTeX only when verified published metadata and DOI are present).

## Build-time validation stages

1. Parse all expected JSON files; report syntax errors with file context.
2. Validate shapes, enums, URLs, date values, and singleton requirements with Zod.
3. Enforce ID and slug uniqueness, reserved paths, and asset existence.
4. Validate references, collection kinds, narrative joins, chronology, and public verification rules.
5. Select eligible content, build routes, and validate generated route uniqueness.
6. Inspect emitted HTML, sitemap, link targets/fragments, and assets; check that excluded fixture markers never reach output.

Every failure must identify the file, record, field/path, and useful correction. The same validation must run before local production builds and in CI; no bypass silently emits partial content. Keep the JSON loader build-only so source datasets, especially drafts, are not bundled into client islands.

## Adding content later

Add a verified metadata record with stable ID and slug, reference existing shared records, add an optional narrative with `recordId`, run validation/build/tests, review the resulting page, and publish through the approved Git workflow. Presentation changes are unnecessary for records conforming to an existing content type. Schema changes require deliberate migration and corresponding documentation updates.
