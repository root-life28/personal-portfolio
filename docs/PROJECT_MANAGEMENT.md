# Engineering Projects Management Guide

This guide explains how to add, update, feature, hide, reorder, and delete engineering projects using **JSON and Markdown files only**. Routine project management requires **no Astro component edits** — every change automatically updates `/projects/`, dynamic category counts, featured showcases, project detail pages (`/projects/<slug>/`), and the Homepage Engineering Projects summary card.

> **Important Content Rules**
>
> - Never add secrets, private credentials, confidential employer material, or unverified claims to tracked files.
> - Quantitative performance metrics (`results`) **must** include at least one verified `evidence` source URL and `verifiedAt` date. Project confirmation alone does not verify individual metrics.
> - All examples below are **illustrative templates only**, not production records.

---

## 1. Authoritative Files

| File / Directory                  | Purpose                                                                      |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `src/data/projects.json`          | Authoritative list of all engineering project records                        |
| `src/data/projects-overview.json` | Hero copy, section headings, and configurable category filters               |
| `src/assets/projects/`            | Optional custom project thumbnails (`.png`, `.webp`, `.jpg` — **no `.svg`**) |
| `src/content/projects/`           | Optional long-form Markdown case studies joined by `recordId`                |

---

## 2. Project JSON Field Reference (`src/data/projects.json`)

### Required Fields

| Field        | Type & Constraints                                                                                                                                  | Example                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `id`         | Immutable namespaced kebab-case string (`project:<key>`)                                                                                            | `"project:cloud-anomaly-monitor"`                            |
| `slug`       | Unique lowercase URL-safe kebab-case (no reserved route words)                                                                                      | `"cloud-anomaly-monitor"`                                    |
| `title`      | Non-empty string                                                                                                                                    | `"Cloud Security Anomaly Monitor"`                           |
| `summary`    | Concise 1–2 sentence description for cards & Homepage                                                                                               | `"Detects suspicious runtime behavior in cloud services..."` |
| `stage`      | One of: `"concept"`, `"in-progress"`, `"active"`, `"completed"`, `"maintained"`, `"research-prototype"`, `"reference-implementation"`, `"archived"` | `"active"`                                                   |
| `status`     | Publishing state: `"draft"`, `"published"`, `"archived"`                                                                                            | `"published"`                                                |
| `visibility` | `"public"` or `"unlisted"`                                                                                                                          | `"public"`                                                   |
| `featured`   | Boolean (`true` displays in Featured section; multiple allowed)                                                                                     | `false`                                                      |

> **Publishing Gate:** A project renders publicly **only** when `status === "published"`, `visibility === "public"`, AND `verification.state === "confirmed"`. Draft, unlisted, archived, or pending entries are excluded everywhere (HTML, Homepage, counts, detail routes).

### Optional Fields

| Field                                   | Type & Constraints                                                                                                                               | Notes                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `order`                                 | Integer (`1`, `2`, `3`...)                                                                                                                       | Lower numbers display first. Deterministic tie-break: date desc → `id` asc.                                             |
| `verification`                          | `{ "state": "confirmed" \| "pending", "confirmedAt"?: "YYYY-MM-DD", "sources"?: ["https://..."] }`                                               | Required with `"confirmed"` for public display.                                                                         |
| `detailedDescription`                   | Non-empty string                                                                                                                                 | Expanded overview shown in the Featured showcase and Case Study header.                                                 |
| `categories`                            | Array of category IDs from `projects-overview.json`                                                                                              | Supports multiple categories per project (e.g. `["ai-ml", "cybersecurity"]`); never double-counted in **All Projects**. |
| `topics`                                | Array of concise domain labels                                                                                                                   | Displayed as the cyan subtitle on project cards.                                                                        |
| `technologies`                          | Array of tech-stack labels                                                                                                                       | Merged with public `skillIds` cleanly without duplicates.                                                               |
| `skillIds`                              | Array of existing `skill:<key>` IDs from `skills.json`                                                                                           | Validated at build time.                                                                                                |
| `researchIds`                           | Array of existing `research:<key>` IDs from `research.json`                                                                                      | Links related research on case-study pages.                                                                             |
| `statusNote`                            | Non-empty string                                                                                                                                 | Short qualifier beside the status badge on the project page (version, review status).                                   |
| `relatedProjects`                       | Array of `{ "projectId": "project:<key>", "relation": "..." }`                                                                                   | Related Projects list on the project page. IDs must exist; self-references and duplicates fail the build.               |
| `relatedPublications`                   | Array of `{ "publicationId": "publication:<key>", "url": "https://...", "note"?: "..." }`                                                        | Associated Publication panel. Title and venue come from `publications.json`.                                            |
| `repositoryUrl`                         | Valid `https://` URL                                                                                                                             | Displays **GitHub Repository** button when set; omitted cleanly when unset.                                             |
| `demoUrl`                               | Valid `https://` URL                                                                                                                             | Displays **Demo** / **Live Demo** button when set; omitted when unset.                                                  |
| `documentationUrl`                      | Valid `https://` URL                                                                                                                             | Displays **Docs** link when set.                                                                                        |
| `thumbnail`                             | `{ "src": "projects/<file>.png", "alt": "Description" }`                                                                                         | Local file under `src/assets/` (verified to exist at build time). If omitted, uses category artwork automatically.      |
| `media`                                 | Array of `{ "src": "projects/<file>.png", "alt": "..." }`                                                                                        | Optional gallery images validated to exist on disk.                                                                     |
| `startDate` / `endDate` / `updatedDate` | `"YYYY"`, `"YYYY-MM"`, or `"YYYY-MM-DD"`                                                                                                         | `endDate` and `updatedDate` cannot precede `startDate`.                                                                 |
| `architecture`                          | `{ title?, framingLabel?, pipeline: [...], supportNodes?: [...], connections?: [...] }`                                                          | Renders the HTML/CSS System Architecture diagram on Featured & Case Study views.                                        |
| `results`                               | `{ title?, metrics: [{ value, label, sourceUrl? }], verifiedAt, evidence: [{ label, url }], note?, chartLabel?, chartSeries?, highlightIndex? }` | Renders the Verified Results panel. **Must include `verifiedAt` and at least one `evidence` link.**                     |

Allowed `icon` values for categories and architecture nodes:
`nodes`, `shield`, `cloud`, `chart`, `chip`, `layers`, `lock`, `database`, `pulse`, `bell`, `cog`, `cube`.

---

## 3. Copy-Ready JSON Project Templates

### Minimal Public Project Card Template (Illustrative Example)

```json
{
  "id": "project:example-security-tool",
  "slug": "example-security-tool",
  "title": "Example Security Telemetry Tool",
  "summary": "Lightweight log collector and anomaly classifier for containerized web services.",
  "stage": "active",
  "categories": ["cybersecurity", "cloud-systems"],
  "topics": ["Cloud Security", "Telemetry"],
  "technologies": ["Python", "Docker", "AWS"],
  "repositoryUrl": "https://github.com/root-life28/example-repo",
  "startDate": "2026-03",
  "status": "published",
  "visibility": "public",
  "featured": false,
  "order": 2,
  "verification": {
    "state": "confirmed",
    "confirmedAt": "2026-12-13"
  }
}
```

### Featured Project Template with Architecture & Verified Results (Illustrative Example)

```json
{
  "id": "project:example-featured-system",
  "slug": "example-featured-system",
  "title": "Example Explainable Cloud Detector",
  "summary": "Interpretable anomaly detection pipeline for cloud-hosted applications.",
  "detailedDescription": "Combines streaming telemetry preprocessing, anomaly detection models, and feature-level explanations for cloud operators.",
  "stage": "in-progress",
  "categories": ["ai-ml", "cybersecurity", "cloud-systems"],
  "topics": ["Explainable AI", "Cloud Security"],
  "technologies": ["Python", "PyTorch", "FastAPI", "Docker", "AWS"],
  "repositoryUrl": "https://github.com/root-life28/example-featured",
  "architecture": {
    "title": "System Architecture",
    "framingLabel": "Prototype Architecture",
    "pipeline": [
      {
        "id": "app",
        "label": "Cloud App",
        "sublabel": "Testbed",
        "icon": "cloud"
      },
      { "id": "pipeline", "label": "Data Pipeline", "icon": "layers" },
      { "id": "detector", "label": "ML Detection", "icon": "chip" },
      { "id": "xai", "label": "XAI Layer", "icon": "chart" }
    ],
    "supportNodes": [
      { "id": "monitoring", "label": "Monitoring", "icon": "pulse" },
      { "id": "alerts", "label": "Alerts", "icon": "bell" },
      { "id": "dashboard", "label": "Dashboard", "icon": "cube" }
    ]
  },
  "results": {
    "title": "Verified Benchmark Results",
    "metrics": [
      { "value": "0.91", "label": "Macro F1 (Test Split)" },
      { "value": "18 ms", "label": "Median Inference" }
    ],
    "verifiedAt": "2026-12-13",
    "evidence": [
      {
        "label": "Reproducible Evaluation Notebook",
        "url": "https://github.com/root-life28/example-featured"
      }
    ]
  },
  "startDate": "2026-01",
  "status": "published",
  "visibility": "public",
  "featured": true,
  "order": 1,
  "verification": {
    "state": "confirmed",
    "confirmedAt": "2026-12-13"
  }
}
```

---

## 4. Routine Management Operations

### Adding a Project

1. Append a new project object inside the array in `src/data/projects.json` using a unique `id` and `slug`.
2. Run `npm run validate:content` to confirm schema, category IDs, URLs, and dates pass.

### Updating a Project

- Edit any field (`title`, `summary`, `stage`, `technologies`, `repositoryUrl`, `demoUrl`, `architecture`, `results`, etc.) in `src/data/projects.json`.
- **Keep `id` unchanged** so Markdown case studies and `experience.projectIds` references never break.

### Hiding and Restoring a Project

- **Hide temporarily:** Set `"status": "draft"` (or `"visibility": "unlisted"`). The project disappears from `/projects/`, category counts, featured showcases, detail routes, and Homepage automatically.
- **Restore:** Set `"status": "published"`, `"visibility": "public"`, and `"verification": { "state": "confirmed" }`.

### Featuring, Unfeaturing, and Reordering

- **Feature:** Set `"featured": true`. Multiple featured projects are supported and ordered deterministically by `order` ascending → date descending → `id` ascending.
- **Unfeature:** Set `"featured": false`. The project moves cleanly into the **More Projects** grid.
- **Reorder:** Adjust the integer `order` values (`1`, `2`, `3`...). The highest-ranked featured public project (or top public project if none are featured) automatically synchronizes to the Homepage Engineering Projects card.

### Deleting a Project

1. Remove the project object from `src/data/projects.json`.
2. Remove its ID from any `experience.json` `projectIds` arrays that referenced it.
3. Delete its matching Markdown file under `src/content/projects/` (if one exists).
4. Run `npm run validate:content` — the validator will immediately catch any dangling reference or orphaned case study.

---

## 5. Managing Categories (`src/data/projects-overview.json`)

To add or rename a filter category, edit `categories` in `src/data/projects-overview.json`:

```json
{
  "id": "distributed-systems",
  "label": "Distributed Systems",
  "icon": "database"
}
```

- Filter pills and live counts on `/projects/` update automatically. Categories with no public projects are not shown.
- Category ID `"all"` is reserved for the automatic **All Projects** filter.
- Before deleting a category from `projects-overview.json`, remove that ID from any projects referencing it in `projects.json`.

---

## 6. Managing Thumbnails

- Save a landscape `3:2` image (recommended `600×400` or `900×600`, `.png`, `.webp`, or `.jpg` — **never `.svg`**) inside `src/assets/projects/`.
- Reference it in `src/data/projects.json`:
  ```json
  "thumbnail": {
    "src": "projects/my-project-cover.png",
    "alt": "Architecture diagram of the cloud anomaly detector"
  }
  ```
- Astro automatically discovers, validates file existence, optimizes to WebP, and displays the image without editing any `.astro` component.
- Add an optional sibling named `<file>-light.png` to show a separate image in the light theme. It is detected automatically.
- The six current project thumbnails are drawn by `node scripts/generate-project-thumbnails.ts`.
- If `thumbnail` is omitted, a clean category-matched technical thumbnail renders automatically.

---

## 7. Creating a Project Case Study (`/projects/<slug>/`)

1. Create a Markdown file in `src/content/projects/<slug>.md` with **only** `recordId` in frontmatter (never duplicate title/dates/URLs from JSON):

```markdown
---
recordId: project:example-featured-system
---

## Problem Statement

Describe the concrete engineering or security problem being solved.

## Objectives

- Clear, measurable engineering objective one.
- Clear, measurable engineering objective two.

## System Architecture

Explain component boundaries, data flow, and security controls.

## Technology Decisions

Document why key frameworks, storage choices, and tradeoffs were selected.

## Implementation

Summarize core modules, algorithms, or infrastructure automation.

## Testing and Evaluation

Describe datasets, test suites, reproducibility setup, and failure modes.

## Results

Summarize verified findings backed by links in `projects.json` `results.evidence`.

## Limitations

State known scope boundaries and constraints honestly.

## Future Improvements

Outline next engineering milestones.
```

2. Adding this file automatically generates `/projects/<slug>/` and activates the **View Project** links on `/projects/`.

---

## 8. Validation & Publishing Through GitHub Actions

Before committing any project update locally, run:

```bash
npm run validate:content
npm run validate
```

Once checks pass:

1. Commit your JSON/Markdown/asset updates on `main` (using your GitHub noreply email).
2. Push to `origin/main` — GitHub Actions (`CI` and `Deploy to GitHub Pages`) will automatically validate, build, test, and publish the updated static site to `https://muzahidul.xyz`.
