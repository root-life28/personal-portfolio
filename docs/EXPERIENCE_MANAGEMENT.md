# Experience Management Guide

Manage every role on `/experience/` (and the Homepage Professional Experience card) entirely through JSON files — no Astro component edits are required.

---

## 1. File Overview

| File                                | Role                                                    |  Included in Production Build?   |
| ----------------------------------- | ------------------------------------------------------- | :------------------------------: |
| `src/data/experience.json`          | Authoritative production employment database            |             **Yes**              |
| `src/data/experience-overview.json` | Page hero copy, sidebar headings, and empty-state copy  |             **Yes**              |
| `src/data/experience.demo.json`     | Local visual-testing dummy roles (`astro dev` only)     |            **Never**             |
| `src/config/dev-demo.ts`            | Explicit development-only toggle for local demo preview | Dev-only guard (`false` in prod) |

> [!IMPORTANT]
> Production builds (`npm run build`) **always** read `src/data/experience.json` and hard-fail if any `experience:demo-` record or fictional demo employer ever enters production data.

---

## 2. Replacing Dummy Records with Your Real Employment History

1. Open `src/data/experience.json` and add your verified employment records (see templates below).
2. Open `src/config/dev-demo.ts` and set `DEV_EXPERIENCE_DEMO_CONFIG.enabled = false` (or delete `src/data/experience.demo.json`) so local `astro dev` previews your real `src/data/experience.json` records directly.
3. Run `npm run validate:content && npm run test:unit && npm run build && npm run check:links` to validate every field, date range, and cross-reference before committing or deploying.

---

## 3. Complete JSON Field Reference (`src/data/experience.json`)

Every record in `src/data/experience.json` is strictly validated by `experienceSchema` (`src/schemas/entities.ts`). Unknown keys are rejected at build time.

### Required Fields

| Field          | Type     | Format / Constraints                                                                                                                                             |
| -------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | `string` | Unique immutable ID starting with `experience:` (e.g., `"experience:acme-swe-2024"`). Never use `experience:demo-` in production.                                |
| `slug`         | `string` | Unique URL-safe kebab-case slug (e.g., `"acme-swe-2024"`).                                                                                                       |
| `organization` | `string` | Employer or organization name.                                                                                                                                   |
| `role`         | `string` | Job title / role name.                                                                                                                                           |
| `startDate`    | `string` | Partial date: `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`.                                                                                                                |
| `status`       | `enum`   | `"published"`, `"draft"`, or `"archived"`. Only `"published"` renders publicly.                                                                                  |
| `visibility`   | `enum`   | `"public"`, `"unlisted"`, or `"private"`. Only `"public"` renders publicly.                                                                                      |
| `verification` | `object` | `{ "state": "confirmed", "confirmedAt": "YYYY-MM-DD" }` (required for public records; `"pending"` or `"unverified"` records are rejected if published publicly). |

### Optional Fields

| Field              | Type       | Behavior                                                                                                                          |
| ------------------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `endDate`          | `string`   | Partial date (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`). Must not precede `startDate`, and cannot be set when `current: true`.             |
| `current`          | `boolean`  | Set `true` for an active role (displays `Start – Present` and sorts ahead of past roles unless overridden by `order`).            |
| `displayPeriod`    | `string`   | Optional timeline pill label override (e.g., `"Earlier"`). `startDate` is still used for sorting and duration calculations.       |
| `location`         | `string`   | City / region / country (e.g., `"Austin, Texas, USA"`). Omitted cleanly if absent.                                                |
| `roleType`         | `enum`     | `"full-time"`, `"part-time"`, `"contract"`, `"research"`, `"internship"`, or `"advisory"`.                                        |
| `summary`          | `string`   | Concise 1–3 sentence overview of your scope and impact.                                                                           |
| `responsibilities` | `string[]` | Populates the left **Key Responsibilities** column.                                                                               |
| `achievements`     | `string[]` | Populates the right **Key Achievements** column (side by side on desktop, stacked on mobile).                                     |
| `bullets`          | `string[]` | Backward-compatible fallback list rendered under **Key Responsibilities** if `responsibilities` is omitted.                       |
| `technologies`     | `string[]` | Populates **Technical Highlights** tags and sidebar **Core Areas** (deduplicated automatically with `skillIds` and `projectIds`). |
| `skillIds`         | `string[]` | Optional references to immutable `skill:*` IDs in `src/data/skills.json`.                                                         |
| `projectIds`       | `string[]` | Optional references to immutable `project:*` IDs in `src/data/projects.json`.                                                     |
| `featured`         | `boolean`  | Optional highlight flag.                                                                                                          |
| `order`            | `number`   | Optional explicit display rank (smaller numbers appear first; omit for automatic reverse-chronological ordering).                 |

---

## 4. Copy-Ready JSON Template

```json
[
  {
    "id": "experience:org-software-engineer-2024",
    "slug": "org-software-engineer-2024",
    "organization": "Organization Name",
    "role": "Software Engineer",
    "location": "City, Country",
    "startDate": "2023-07",
    "endDate": "2024-12",
    "roleType": "full-time",
    "summary": "Concise summary of the systems, platforms, and responsibilities owned in this role.",
    "responsibilities": [
      "Designed and maintained backend services and external system integrations.",
      "Built and operated cloud infrastructure on AWS with automated monitoring.",
      "Developed structured data processing pipelines and internal tooling.",
      "Collaborated across engineering teams on design reviews and releases."
    ],
    "achievements": [
      "Delivered production features that improved reliability and throughput.",
      "Automated key operational workflows, reducing manual processing overhead.",
      "Improved service latency and resource efficiency across core workloads."
    ],
    "technologies": ["Python", "TypeScript", "AWS", "PostgreSQL", "Docker"],
    "status": "published",
    "visibility": "public",
    "featured": true,
    "verification": {
      "state": "confirmed",
      "confirmedAt": "2026-12-13"
    }
  }
]
```

---

## 5. Routine Operations (JSON Only)

- **Add a role:** Append a new object to `src/data/experience.json` with a unique `id` (`experience:*`) and `slug`.
- **Update a role:** Edit any field (`summary`, `responsibilities`, `achievements`, `technologies`, `endDate`, etc.) in place.
- **Hide a role temporarily:** Change `"status": "draft"` or `"visibility": "private"` — it immediately disappears from `/experience/`, sidebar statistics, and the Homepage card.
- **Publish / restore a role:** Set `"status": "published"`, `"visibility": "public"`, and `"verification": { "state": "confirmed", "confirmedAt": "YYYY-MM-DD" }`.
- **Reorder roles:** Set integer `"order"` values (`1`, `2`, `3`, ...), or omit `"order"` to sort automatically in reverse chronological order (`current: true` first, then newest `endDate`/`startDate`).
- **Delete a role:** Remove the object from `src/data/experience.json`. If zero public roles remain, `/experience/` automatically switches to the clean Coming Soon empty state and hides the sidebar statistics panel.

---

## 6. Dynamic Sidebar Calculations

The **At a Glance** sidebar updates automatically from eligible public records:

- **Professional Experience Duration:** Merges overlapping or concurrent `[startDate, endDate]` month intervals so overlapping roles are **never double-counted**, formatting the result honestly (e.g., `4+ yrs`, `2 yrs`, `9 mos`).
- **Organizations:** Counts distinct normalized organization names across eligible public roles.
- **Major Projects:** Counts distinct public projects that a role links through `projectIds` (hidden automatically when `0`). Independent research repositories are not counted.
- **Core Areas:** Uses the curated `coreAreas` list in `src/data/experience-overview.json` when present. Otherwise aggregates and deduplicates technical tags across eligible roles (`technologies` + linked `skillIds` + project-derived skills), ordered by frequency.

---

## 7. Validation Commands

```bash
npm run validate:content
npm run check
npm run lint
npm run format:check
npm run test:unit
npm run build
npm run check:links
```
