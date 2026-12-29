# Phase 7A: Production Readiness Report

Audit date: 2026-12-29. Audited state: uncommitted working tree on `main` at base commit `3d58ae0`. Nothing was committed, pushed, tagged, or deployed.

## 1. Executive summary

**Conclusion: NOT READY FOR DEPLOYMENT.**

The site itself passes every check in this audit after the fixes below. Two matters outside the code block release, and both need the owner:

1. Four of the six linked project repositories are still empty, so their repository and evidence links lead to nothing.
2. `npm audit` reports five build-tool vulnerabilities, and security exception SEC-001 is not approved for this release. A tested fix is ready but needs approval.

The audit found one P1 defect in the site (the header overflowed on every page at 1024px) and seven smaller ones. All eight are fixed.

## 2. Overall readiness assessment

| Area                                   | Result                                                     |
| -------------------------------------- | ---------------------------------------------------------- |
| Build, types, lint, format, content    | Pass                                                       |
| Unit and browser tests                 | Pass                                                       |
| Responsive layout                      | Pass at 14 viewport sizes in both themes                   |
| Accessibility (automated and scripted) | No violations detected; manual screen-reader test not done |
| Lab performance                        | All targets met; no field data exists yet                  |
| Deployed site's runtime security       | No known vulnerability; static files only                  |
| Build-tool security                    | **Blocked:** 5 advisories, SEC-001 not approved            |
| External project evidence              | **Blocked:** 4 of 6 repositories empty                     |

## 3. Issues by severity

P0 = site unusable or data exposed. P1 = must be resolved before release. P2 = should be fixed. P3 = minor.

### P0

None found.

### P1

**P1-1. Header wider than the page from 1024px to about 1068px. Fixed.**

- Location: every page, `src/components/layout/Header.astro:50`
- Reproduction: open any page 1024px wide. The page was 1069px wide, and the theme button was pushed off-screen.
- Root cause: desktop navigation starts at 1024px, but its links and gaps needed about 1069px. Existing width tests skipped 1024px.
- Correction: smaller gaps and 15px link text below 1120px. The header is unchanged from 1120px upward.
- Verification: no overflow in 420 layout checks; new regression test at 1024, 1068, 1119 and 1120px.

**P1-2. Four linked repositories are empty. Not fixed; owner action.**

- Location: `src/data/projects.json`, shown on Projects and the project detail pages
- Reproduction: `git ls-remote https://github.com/root-life28/<name>` returns nothing for `malmem-family-holdout`, `csf-malware-triage`, `alarm-budget` and `awv-ecc`.
- Root cause: the source code has not been pushed.
- Correction: push each repository's `main` branch, then check that every evidence link opens the intended file.
- Verification: rechecked on 2026-12-29; still empty. GitHub returns HTTP 200 for these pages, so a status check alone does not reveal the problem.

**P1-3. Vulnerable build dependencies without an approved exception. Not fixed; owner approval needed.**

- Location: `package-lock.json`, reached through `astro` → `svgo`
- Reproduction: `npm audit`
- Root cause: `svgo` depends on affected `css-select`, `css-what` and `domutils` versions. At audit time, newer `astro` and `svgo` releases did not resolve it.
- Correction: see section 11.
- Verification: the fix was tested in a separate copy only.

### P2 (all fixed)

**P2-1. Homepage animation blocked slower phones.**

- Location: `src/scripts/hero-wave.ts:144`
- Reproduction: mobile Lighthouse on the homepage gave Performance 81 and 730 ms Total Blocking Time.
- Root cause: each frame issued up to about 6,500 separate canvas fills.
- Correction: dots of near-identical colour and opacity are drawn together. Very small dots are drawn as equal-area squares.
- Verification: Performance 99 and 0 ms blocking time; appearance checked in screenshots; regression test caps the number of fills.

**P2-2. Body text crossed a bright background pattern on small screens.**

- Location: `src/components/about/AboutHero.astro:48`, `src/components/research/ResearchHero.astro:28`, `src/components/publications/PublicationsHero.astro:26`
- Reproduction: at 390px wide, contrast at the worst sampled points was 2.18:1 (About), 2.41:1 (Publications) and 2.85:1 (Research).
- Root cause: these heroes used desktop opacity at every width. The other page heroes already reduced it on small screens.
- Correction: lower opacity below 1024px. Desktop is unchanged.
- Verification: no text below the WCAG AA contrast thresholds in 6,004 samples. There is no dedicated regression test.

**P2-3. Invalid description-list structure.**

- Location: `src/components/publications/PublicationMetrics.astro:17`, `src/components/experience/ExperienceSidebar.astro:44`, `src/components/credentials/CertificationCard.astro:139`
- Reproduction: axe reported serious `definition-list` and `dlitem` violations.
- Root cause: terms and values were nested one level too deep.
- Correction: valid grouping with the same visual layout.
- Verification: no axe violations; regression test added.

**P2-4. Links too short to tap reliably.**

- Location: `src/components/projects/FeaturedProjectSection.astro:251`, `src/pages/projects/[slug].astro:333`, `src/components/ui/TextLink.astro:35`
- Reproduction: evidence links were 16px tall; "Back to Projects" and the homepage card links were 20–21px.
- Root cause: no minimum height.
- Correction: 24px minimum height.
- Verification: no axe `target-size` violations; regression test added.

### P3 (fixed)

**P3-1. Low contrast on the active project filter count in the light theme.**

- Location: `src/styles/tokens.css:368`
- Reproduction: select a filter in the light theme; the count measured 3.8:1.
- Root cause: the count's background tint was too light.
- Correction: tint reduced from 22% to 12%.
- Verification: calculated contrast 4.67:1; no longer flagged by the sampler.

**P3-2. Raw dates on the homepage.**

- Location: `src/components/home/InfoCardGrid.astro:194` and `:338`
- Reproduction: the homepage showed `2023-07`; the Experience page showed "Jul 2023".
- Root cause: the homepage did not use the shared date formatters.
- Correction: it now does. The underlying dates are unchanged.
- Verification: checked in the built HTML.

**P3-3. Labels on containers without a role.**

- Location: `Header.astro:85`, `ProfessionalPillars.astro:10`, `HeroWaveVisualization.astro:24`, `PublicationFilters.astro:16`
- Reproduction: axe listed 42 uncertain `aria-prohibited-attr` results.
- Root cause: `aria-label` on a plain `div` may be ignored by screen readers.
- Correction: added `role="group"`.
- Verification: axe no longer reports them.

**P3-4. README described outdated content.** `README.md` said projects, employment and credentials were empty. The status text is corrected.

### P3 (not fixed)

See section 5.

## 4. Issues fixed

P1-1, P2-1 to P2-4, and P3-1 to P3-4: nine items, of which eight are site defects and one is documentation.

New regression tests are in `tests/e2e/production-readiness.spec.ts`. They cover header fit, description lists, link height and canvas fill count.

## 5. Remaining unresolved issues

**Need the owner**

- P1-2: push the four empty repositories.
- P1-3: decide on the dependency fix or a new SEC-001 exception.
- Google Scholar shows 11 publications, while the page lists 10 because one record is a draft. The page already labels the number as an owner-provided snapshot.
- The homepage title is "Home — Md Muzahidul Islam", and its description is generic. More specific wording could help search results; the text is the owner's choice.

**Accepted P3 items**

| Item                                                                         | Location                                         | Why it was left                                                      |
| ---------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------- |
| Escape does not close the mobile menu                                        | `src/components/layout/Header.astro`             | The native control opens and closes with Enter or Space              |
| Some diagram labels are 10px                                                 | Projects and Research diagrams                   | Contrast passes; larger text would change the completed design       |
| About 1 MB of unused source images in `dist`                                 | `src/components/projects/ProjectThumbnail.astro` | Visitors never download them; some are fallbacks for future projects |
| Animation does not restart if reduced motion is turned off without reloading | `src/scripts/hero-wave.ts`                       | The static image remains; a reload restores the animation            |
| No structured data (JSON-LD)                                                 | `src/components/layout/SeoMetadata.astro`        | Would be a new feature; not required                                 |

## 6. Code quality findings

- Type checking, ESLint (zero warnings allowed) and Prettier all pass.
- Data, validation, selection logic and presentation are cleanly separated. Invalid content fails the build.
- No refactoring was done beyond the fixes above.
- No dependencies were added or changed.

## 7. Responsive testing results

Fourteen sizes were tested in both themes on 15 routes, 420 combinations in total: 320×568, 360×800, 375×812, 390×844, 430×932, 768×1024, 820×1180, 1024×768, 1280×800, 1440×900, 1920×1080, 2560×1440, and landscape 568×320 and 844×390.

Final result: no horizontal overflow, clipped text, distorted images, console errors or failed requests. Screenshots of the About portrait, Experience timeline, Projects grid, Credentials cards and mobile footer were reviewed by eye.

These were emulated viewports. No physical phone or tablet was used.

## 8. Accessibility results

| Check                                                | Before                                  | After                     |
| ---------------------------------------------------- | --------------------------------------- | ------------------------- |
| axe, 60 runs (15 routes, 2 themes, 2 widths)         | Serious list and target-size violations | 0 violations              |
| Text contrast against rendered pixels, 6,004 samples | 12 items flagged                        | 0 items flagged           |
| Lighthouse Accessibility                             | 91–100                                  | 100 on all 9 pages tested |

Scripted checks also cover keyboard navigation, visible focus, headings, image text alternatives, reduced motion and use without JavaScript.

**Limits:** axe could not decide 3,810 contrast cases on layered backgrounds, which is why rendered pixels were sampled separately. No screen reader was used, and there was no testing with disabled users. This report does not claim full WCAG 2.2 AA compliance.

## 9. Performance measurements

These are **lab** results: Lighthouse with Chrome on a local compressed server, one run per page and mode. Results on GitHub Pages will differ.

| Page               | Mobile score | Mobile LCP | Mobile CLS | Desktop score |
| ------------------ | -----------: | ---------: | ---------: | ------------: |
| Home               |           99 |      2.2 s |      0.000 |           100 |
| About              |           99 |      2.3 s |      0.029 |           100 |
| Research           |           99 |      2.1 s |      0.000 |           100 |
| Publications       |           98 |      2.3 s |      0.000 |           100 |
| Projects           |           98 |      2.5 s |      0.000 |           100 |
| Project detail (1) |          100 |      1.6 s |      0.000 |           100 |
| Experience         |           98 |      2.3 s |      0.000 |           100 |
| Credentials        |           99 |      2.2 s |      0.000 |           100 |
| Contact            |           99 |      2.3 s |      0.000 |           100 |

- Accessibility, Best Practices and SEO were 100 in all 18 runs. Total Blocking Time was 0 ms.
- Projects is at the 2.5 s LCP limit, so it has no margin.
- The project detail page tested was `malmem-family-holdout`.
- INP needs real visitors. No field data exists before deployment.

## 10. Browser compatibility results

| Browser                                      | Status                                                          |
| -------------------------------------------- | --------------------------------------------------------------- |
| Chromium 160                                 | Tested: 165 functional checks passed, none failed               |
| WebKit 27.2 (the engine used by Safari)      | Tested: 164 passed, 1 failed                                    |
| Google Chrome                                | Used for Lighthouse only                                        |
| Firefox                                      | **Not tested:** the test build would not start on this computer |
| Microsoft Edge, Safari app, real iOS/Android | **Not tested**                                                  |

The WebKit failure is Tab not moving into menu links. This matches Safari's default setting, which skips links when pressing Tab. It is not treated as a site defect.

## 11. Security audit results

`npm audit` on 2026-12-29:

| Package      | Severity |
| ------------ | -------- |
| `css-select` | High     |
| `domutils`   | High     |
| `css-what`   | Moderate |
| `svgo`       | Moderate |
| `astro`      | Moderate |

- Total: 2 high, 3 moderate, 0 critical. `npm audit --omit=dev` reports 0, but every package in this project is a development dependency, so that figure alone is not reassurance.
- The affected code runs only while building. It is not part of the published files. The project contains no SVG files, which avoids the affected processing path.
- **SEC-001 is not approved for this release.** This audit did not approve, extend or suppress anything.

**Proposed fix, requires owner approval:** add this to `package.json` and refresh the lockfile:

```json
"overrides": {
  "svgo": { "css-select": "7.0.0", "css-what": "8.1.0" }
}
```

In a separate copy this gave 0 audit findings, a byte-identical site, and passing type, build, link and unit checks. Browser tests were not run there. It forces `svgo` to use newer major versions than it declares, so it should be removed once `svgo` updates.

Other checks:

- No secrets, private email addresses, local file paths or demo records were found in the build output. Credential IDs are hidden on cards but remain in verification URLs, as the owner requested.
- No location or camera metadata was found in the images.
- There are no third-party scripts, analytics or forms. External links that open a new tab use `noopener`.
- GitHub workflows use pinned actions and limited permissions.

## 12. SEO and metadata results

- Every page has a unique title and description, a canonical URL, social metadata and one main heading.
- The sitemap lists the 14 public URLs, and `robots.txt` is correct. The 404 page is excluded from indexing.
- `CNAME` is `muzahidul.xyz`. The link check covered 478 internal links and 763 image references without errors.

## 13. Content integrity results

- All JSON and Markdown content passes validation. Preview mode is off, and no sample records appear.
- No factual content was changed in this phase.
- The ICCIT 2025 DOI and page numbers match the publisher's Crossref record.
- `web-request-anomaly` and `alert-explain` are public, and their linked evidence files exist.
- Journal and NIST DOI links opened publisher pages. IEEE and LinkedIn block automated checks, so please open those links manually.
- Coursera links responded, but the certificate contents were **not** confirmed.

## 14. Unit and browser test results

| Check                    | Result                           |
| ------------------------ | -------------------------------- |
| Content validation       | Pass                             |
| Type check               | Pass, 0 errors                   |
| ESLint and Prettier      | Pass                             |
| Unit tests               | 111 passed                       |
| Browser tests            | 102 passed, 10 skipped, 0 failed |
| Production build         | Pass, 15 HTML files              |
| Link and build integrity | Pass, 0 SVG files                |
| `npm audit`              | **5 findings** (section 11)      |

The skipped tests do not apply to the emulated device or to the current preview setting. After the full browser run, only a type annotation in the new test file changed; that file was rerun and passed. Tests run in Chromium only, as in CI.

## 15. Modified files

Changed in this phase:

- `README.md`
- `src/components/about/AboutHero.astro`, `ProfessionalPillars.astro`
- `src/components/credentials/CertificationCard.astro`
- `src/components/experience/ExperienceSidebar.astro`
- `src/components/home/HeroWaveVisualization.astro`, `InfoCardGrid.astro`
- `src/components/layout/Header.astro`
- `src/components/projects/FeaturedProjectSection.astro`
- `src/components/publications/PublicationFilters.astro`, `PublicationMetrics.astro`, `PublicationsHero.astro`
- `src/components/research/ResearchHero.astro`
- `src/components/ui/TextLink.astro`
- `src/pages/projects/[slug].astro`
- `src/scripts/hero-wave.ts`
- `src/styles/tokens.css` (one value)
- New: `tests/e2e/production-readiness.spec.ts`, `docs/PRODUCTION_READINESS_REPORT.md`

The working tree also holds uncommitted work from earlier phases. The owner's own edits to the footer, header background colours and effects are preserved.

## 16. Representative screenshots

Before-and-after screenshots were taken at 1440px and 390px across both themes. They are temporary files kept outside the repository to avoid adding weight to it. To review the pages directly, run `npm run build` and `npm run preview`.

## 17. Release blockers

1. **Empty repositories:** push `malmem-family-holdout`, `csf-malware-triage`, `alarm-budget` and `awv-ecc`, then check their evidence links.
2. **Dependency security:** approve the override in section 11, or explicitly approve a new SEC-001 exception for this release.

Both CI and deployment start on a push to `main`. Pushing this work to `main` therefore starts a deployment, so resolve the blockers first.

## 18. Final deployment recommendation

**NOT READY FOR DEPLOYMENT**

After both blockers are resolved:

1. Rerun `npm run validate` and `npm audit`.
2. Open the IEEE, LinkedIn and Coursera links manually.
3. Check the site in Firefox and on one real phone.
4. Approve the deployment.
5. After release, check HTTPS, the main pages and the 404 page on `muzahidul.xyz`.

If those pass, the expected status is "READY WITH DOCUMENTED LIMITATIONS", because screen-reader and field-performance testing would still be outstanding.
