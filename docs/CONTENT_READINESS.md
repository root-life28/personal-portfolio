# Portfolio Content Readiness Inventory

Current preview update: portrait/CV/empty professional collections are acceptable. Contact is LinkedIn-first with no email actions or response-time promise. Raster favicon, social metadata, robots, and sitemap are implemented. Paper #9 is draft pending confirmed authorship, leaving 10 public listing records; the owner-supplied Scholar snapshot is separate. The inventory below records the earlier Phase 6A audit.

**Audit Date:** 2026-12-13
**Scope:** All 18 production JSON files, 3 production Markdown narrative directories, 7 dev-only demo files, and media/document assets across all eight portfolio pages.

---

## 1. Executive Readiness Matrix

| Page / Area                     | Primary Dataset(s)                                                                                                                | Production Status                | Dev Demo Status                                        | Readiness Summary                                                                                                                                                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Global Shell & SEO              | `site.json`, `profile.json`, `social.json`, `public/`                                                                             | **Mostly Ready**                 | Real data                                              | Core brand, canonical origin (`https://muzahidul.xyz`), `CNAME`, and 3 social profiles ready; missing favicon, OG `socialImage`, `robots.txt`, sitemap, public email, and CV PDF.                                                                  |
| Homepage (`/`)                  | `profile.json`, `skills.json`, `publications.json`, `education.json`, `social.json` + empty `projects`/`experience`/`credentials` | **Partially Populated**          | Demo syncs Projects, Experience, Credentials           | Hero, Focus Areas, Profile, Research Interests, Selected Publications, and Degrees render real content; Projects and Experience cards show empty states in `dist/` until real records are supplied.                                                |
| About (`/about/`)               | `profile.json`, `education.json`, `skills.json`                                                                                   | **Mostly Ready**                 | Real data                                              | 3-paragraph biography, 2 degrees, 27 demonstrated skills across 6 categories, and 6 prioritized research interests are live; awaiting real owner portrait photograph (and optional B.Sc. date if desired).                                         |
| Research (`/research/`)         | `research-overview.json`, `research.json`, `src/content/research/`                                                                | **Ready (Listing)**              | Real data                                              | Hero, 4 interest cards, 5-stage proposed methodology, 3 research directions (`stage: "interest"`), and conceptual architecture diagram are populated; 0 optional detail narratives yet.                                                            |
| Publications (`/publications/`) | `publication-metrics.json`, `publications.json`, `src/content/publications/`                                                      | **Mostly Ready (7/11 Full DOI)** | Real data                                              | Google Scholar metrics snapshot (`11` pubs, `180` citations, `h-index 5`, `i10-index 5`, dated `2026-12-13`) and all 11 records live; 4 IEEE conference papers still `accepted` pending IEEE Xplore DOIs/dates (and 7th author check on paper #9). |
| Projects (`/projects/`)         | `projects-overview.json`, `projects.json`, `src/content/projects/`                                                                | **Empty (`[]`)**                 | 6 demo projects + 3 demo case studies                  | Production renders clean `Engineering Projects — Coming Soon` empty state; awaiting real owner projects, verified repo/demo links, thumbnails, and optional case studies.                                                                          |
| Experience (`/experience/`)     | `experience-overview.json`, `experience.json`                                                                                     | **Empty (`[]`)**                 | 4 demo roles                                           | Production renders clean `Work Experience — Coming Soon` empty state; awaiting confirmed employment timeline, responsibilities, achievements, and skills.                                                                                          |
| Credentials (`/credentials/`)   | `credentials-overview.json`, `certifications.json`, `awards.json`, `memberships.json`                                             | **Empty (`[]`)**                 | 6 demo certs, 3 demo awards, 3 demo memberships        | Production renders clean `Credentials & Recognition — Coming Soon` empty state; awaiting verified certifications, awards, memberships, and issuer logos/verification links.                                                                        |
| Contact (`/contact/`)           | `contact-overview.json`, `profile.json`, `site.json`, `social.json`                                                               | **Partially Populated**          | Demo email (`contact.demo@example.invalid`) & location | Hero, availability statement, GitHub/LinkedIn/Google Scholar profiles, 4 collaboration areas, and LinkedIn CTA render cleanly in `dist/`; awaiting dedicated public professional email, general location, and optional public CV PDF.              |

---

## 2. Publication-Ready Production Content (Verified & Live in `dist/`)

1. **Identity & Biography (`src/data/profile.json`):**
   - `name`: `Md Muzahidul Islam`
   - `headline`: `Software Engineer · Independent Researcher`
   - `bioSummary` and 3-paragraph `bioParagraphs` (verified `2026-12-13`).
   - `interestSkillIds`: 6 prioritized cybersecurity/XAI/cloud research interests.
2. **Site & Domain Config (`src/data/site.json`, `public/CNAME`):**
   - `canonicalOrigin`: `https://muzahidul.xyz`, `basePath`: `/`, `CNAME`: `muzahidul.xyz`.
3. **Verified Social & Academic Profiles (`src/data/social.json` — 3 records):**
   - GitHub: `https://github.com/root-life28`
   - LinkedIn: `https://www.linkedin.com/in/muzahidul28/`
   - Google Scholar: `https://scholar.google.com/citations?user=tl-6nl0AAAAJ&hl=en`
4. **Education (`src/data/education.json` — 2 records):**
   - M.S. in Management Information Systems — Lamar University, Beaumont, Texas, USA (`Completed`; graduation date intentionally omitted per owner instruction).
   - B.Sc. in Computing Science and Technology — Jiangxi Normal University, Nanchang, China (`Completed`).
5. **Skills & Research Interests (`src/data/skills.json` — 33 records total):**
   - 6 prioritized `category: "interest"` records.
   - 27 demonstrated technical skills across 6 categories (`6` Programming Languages, `5` Software Engineering, `4` AI/ML, `4` Cybersecurity, `6` Cloud & Infrastructure, `2` Databases).
6. **Research Overview & Directions (`src/data/research-overview.json`, `src/data/research.json`):**
   - Complete proposed methodology, conceptual architecture, 4 interest areas, and 3 prioritized `stage: "interest"` directions.
7. **Publications (`src/data/publication-metrics.json`, `src/data/publications.json` — 7 fully verified DOIs):**
   - Papers #1 (`10.63125/6zt59y89`), #2 (`10.63125/5etfhh77`), #3 (`10.63125/q75tbj05`), #4 (`10.63125/f07n4p12`), #5 (`10.63125/z7q4cy92`), #7 (`10.1109/BECITHCON69222.2025.11504237`), and #8 (`10.1109/BECITHCON69222.2025.11504300`).
8. **Page Configuration Singletons:**
   - `projects-overview.json`, `experience-overview.json`, `credentials-overview.json`, and `contact-overview.json` (including all 4 collaboration categories and availability text) are complete and schema-validated.

---

## 3. Partially Verified / Pending Metadata Updates

| Item                                                                  | File                                | Current State                                                              | Owner Action Needed                                                                                                     |
| --------------------------------------------------------------------- | ----------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Publication #6 (`ICCIT 2025` — Malware Detection in Memory Forensics) | `src/data/publications.json`        | `accepted`, DOI unset, citations `2`                                       | Supply exact IEEE Xplore `10.1109/...` DOI, formal date, and pages to upgrade to `published` and enable BibTeX.         |
| Publication #9 (`IEEE SPICSCON 2025` — Student Performance XAI)       | `src/data/publications.json`        | `accepted`, DOI unset, 7th author unconfirmed                              | Confirm whether 7th author (`Md Monirul Islam Molla`) appears on IEEE Xplore; supply verified DOI, date, and citations. |
| Publication #10 (`IEEE SPICSCON 2025` — ADASYN Breast Cancer)         | `src/data/publications.json`        | `accepted`, candidate DOI `10.1109/SPICSCON69221.2025.11504261` unverified | Confirm exact IEEE Xplore DOI, formal date, and citation count.                                                         |
| Publication #11 (`IEEE COMPAS 2025` — RXK-VEM Student Dropout)        | `src/data/publications.json`        | `accepted`, DOI unset                                                      | Supply exact IEEE Xplore DOI, formal date, and citation count.                                                          |
| Publications #1, #7, #8 optional pagination                           | `src/data/publications.json`        | `published` (verified DOIs)                                                | Optional: add volume/issue/page numbers if desired.                                                                     |
| B.Sc. Graduation Date (optional)                                      | `src/data/education.json`           | Date unset (`Completed`)                                                   | Optional: supply graduation year/month if desired.                                                                      |
| Google Scholar Metrics Refresh                                        | `src/data/publication-metrics.json` | Snapshot `2026-12-13` (`11` / `180` / `5` / `5`)                           | Refresh counts and `snapshotDate` whenever inventory or citations update.                                               |

---

## 4. Missing / Empty Production Datasets (Awaiting Real Content)

| Dataset / Field                         | File                                                                                     | Impact When Supplied                                                                                                                      |
| --------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Owner portrait photograph               | `src/assets/images/` + `profile.json` (`portrait`)                                       | Replaces `MI` monogram placeholder on `/about/` (note: fix `AboutHero.astro` path lookup in Phase 6B first!).                             |
| Public professional email               | `profile.json` (`publicEmail`) + `site.json` (`showEmail: true`)                         | Enables `Compose Email`, `Copy Email`, Contact CTA `mailto:`, and Footer `Email` link.                                                    |
| General geographic location             | `profile.json` (`location`)                                                              | Displays general region card on `/contact/` (never street address).                                                                       |
| Public CV / Résumé PDF                  | `public/documents/` + `profile.json` (`resumeAsset`, `resumeMetadata`)                   | Enables `Download CV` consistently across Contact, Footer, and Homepage.                                                                  |
| Real Engineering Projects               | `src/data/projects.json` + `src/assets/projects/` + optional `src/content/projects/*.md` | Replaces `/projects/` Coming Soon state, populates Homepage Engineering Projects card, and updates Experience Major Projects count.       |
| Real Work Experience                    | `src/data/experience.json`                                                               | Replaces `/experience/` Coming Soon state, computes real At a Glance duration/stats, and populates Homepage Professional Experience card. |
| Real Certifications                     | `src/data/certifications.json` + optional `src/assets/credentials/`                      | Populates `/credentials/` Certifications grid, dynamic counts/expiration badges, and Homepage Credentials card.                           |
| Real Awards & Recognition               | `src/data/awards.json` + optional `src/assets/credentials/`                              | Populates `/credentials/` Awards grid and Homepage Credentials card.                                                                      |
| Real Professional Memberships           | `src/data/memberships.json` + optional `src/assets/credentials/`                         | Populates `/credentials/` Memberships grid and Homepage Credentials card.                                                                 |
| Additional Academic Profiles (optional) | `src/data/social.json`                                                                   | Optional verified `ORCID` or other public profiles render automatically on `/contact/`.                                                   |
| Brand Favicon & Open Graph Social Image | `public/` + `site.json` (`socialImage`)                                                  | Required for polished browser tab icon and social-sharing cards (Phase 6B/6C).                                                            |

---

## 5. Local Development Demo / Placeholder Inventory (Strictly Excluded from `dist/`)

These files exist solely for local `astro dev` visual verification (`http://localhost:4321`) and are **never included in production builds**:

| Demo File(s)                                                                                                               | Fictional Contents                                                                                                                             | Disable Locally Via              |
| -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `src/data/projects.demo.json` + `src/content/projects-demo/*.md` (3 files)                                                 | 6 fictional engineering projects, illustrative benchmark metrics, and 3 sample Markdown case studies                                           | `DISABLE_PROJECTS_DEMO=true`     |
| `src/data/experience.demo.json`                                                                                            | 4 fictional software engineering roles (_Northstar Cloud Systems_, _Veritas Cyber Labs_, _Helios Data Platforms_, _Meridian Web Technologies_) | `DISABLE_EXPERIENCE_DEMO=true`   |
| `src/data/certifications.demo.json`, `awards.demo.json`, `memberships.demo.json` + 12 emblems in `src/assets/credentials/` | 6 fictional certifications, 3 fictional awards, 3 fictional memberships with fictional issuers and `example.invalid` URLs                      | `DISABLE_CREDENTIALS_DEMO=true`  |
| `src/data/contact.demo.json`                                                                                               | Non-routable RFC 2606 demo email (`contact.demo@example.invalid`) and demo location                                                            | `DISABLE_CONTACT_DEMO=true`      |
| `src/pages/design-system/[...view].astro`                                                                                  | Development-only UI showcase and synthetic projects preview (`getStaticPaths()` returns `[]` in `PROD`)                                        | Excluded automatically in `PROD` |
