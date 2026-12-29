# Phase 6: Real project portfolio integration

Date: 2026-12-29. Status: implemented locally, awaiting owner review. Not committed, pushed, or deployed.

## Implemented records

| Project                                                    | Local route                        | Status shown             |
| ---------------------------------------------------------- | ---------------------------------- | ------------------------ |
| Malware Detection Across Unseen Families (featured)        | `/projects/malmem-family-holdout/` | Research Prototype       |
| Explainable HTTP Request Anomaly Detection                 | `/projects/web-request-anomaly/`   | Research Prototype       |
| NIST-Aligned Malware Incident Triage                       | `/projects/csf-malware-triage/`    | Research Prototype       |
| Explainable Malware Alert Reporting                        | `/projects/alert-explain/`         | Research Prototype       |
| False-Alarm Budget and Model Calibration                   | `/projects/alarm-budget/`          | Research Prototype       |
| Adaptive Weighted Voting with Error Correlation Correction | `/projects/awv-ecc/`               | Reference Implementation |

## Source verification

| Repository            | Public on GitHub (2026-12-29) | Checked against                                        |
| --------------------- | ----------------------------- | ------------------------------------------------------ |
| web-request-anomaly   | Yes                           | Public README, code, `results/results.json`            |
| alert-explain         | Yes                           | Public README, code, `examples/summary.json`, glossary |
| malmem-family-holdout | **Empty**                     | Owner's local clone                                    |
| csf-malware-triage    | **Empty**                     | Owner's local clone                                    |
| alarm-budget          | **Empty**                     | Owner's local clone                                    |
| awv-ecc               | **Empty**                     | Owner's local clone                                    |

The supplied figures match the READMEs and result files. No project code was run, so the reported results were not independently reproduced.

The owner will push the four empty repositories. Until then their pages show no code and their evidence links lead to an empty repository. GitHub answers HTTP 200 for any path in an empty repository, so a status check alone cannot confirm these links; recheck them after the push. The links assume the `main` branch and the file paths in the local clones.

The IEEE DOI returned 202 to an automated request and should be opened once in a browser.

## Discrepancies and clarifications

- **alarm-budget:** the seven reported tests are six test functions, one of which runs with two parameters.
- **csf-malware-triage:** the 17 reported tests are ten test functions, one of which runs with eight parameter combinations.
- **web-request-anomaly:** the repository is tagged v1.0.0, while the supplied status is "Research prototype". The supplied status is shown.
- **awv-ecc:** Random Forest and XGBoost also reached 100% in the reproduction. The page says so alongside the uniform voting result.
- **awv-ecc:** the repository counts 28,796 malware samples after deduplication; its README gives 28,831 for the paper.
- **ICCIT 2025 paper:** resolved 2026-12-29. Crossref metadata deposited by IEEE confirmed the title, seven authors, venue, pages and DOI, so the publication record is now `published` and matches the project links.
- **Dates:** none were supplied, so none are shown. Newest and Oldest sorting therefore keeps the featured order.
- **Search:** the Projects page has category filters and sorting but never had a text search, so none was added.

## Schema changes

- `stage` accepts `research-prototype` and `reference-implementation`.
- Optional `statusNote`, `relatedProjects`, and `relatedPublications`, all validated at build time.

## Behavior changes

- Projects were removed from preview mode, and demo projects are off in development.
- Configured categories without projects are hidden from the filters.
- The Experience "Major Projects" stat counts only projects linked to a role, so it stays hidden.
- The homepage card links to the featured project and shows the calculated project count.

## Generated assets

Twelve 600×400 PNG thumbnails (dark and light for each project) from `scripts/generate-project-thumbnails.ts`. They are conceptual drawings, not measured data. No SVG files.

## Validation

- Content validation, type check, ESLint, Prettier, production build, and build/link integrity: passed.
- Unit tests: 106 passed.
- Playwright: 93 passed, 9 skipped (desktop-only checks not repeated on mobile).
- Covered: six records and routes, filters by keyboard, sorting, both themes, 320 to 1920px reflow, console errors, sitemap, canonical URLs, homepage sync, and absence of sample projects.

## Remaining limitations

- SEC-001 now covers fewer findings than the audit reports. See [SECURITY_EXCEPTIONS.md](SECURITY_EXCEPTIONS.md); an owner decision is needed before deployment.
- Accessibility was checked with keyboard, accessible-name, focus, and heading tests. No automated axe scan is installed.

## Local preview

```bash
npm run build
npm run preview
```
