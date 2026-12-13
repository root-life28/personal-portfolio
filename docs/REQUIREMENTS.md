# Requirements

Status: proposed implementation contract; Phase 0 does not implement these requirements.

## Functional requirements

| ID | Requirement | Acceptance evidence |
| --- | --- | --- |
| F01 | Home introduces the owner, shows a supplied portrait, interests, selected verified work, and contact/navigation actions. | Reviewed content and working destinations; no invented metrics. |
| F02 | About presents approved biography, education, and skills. | Content derives from validated records. |
| F03 | Research lists interests and actual research separately, with optional topic filters. | An interest cannot appear as a completed research result. |
| F04 | Publications shows only supplied bibliographic records, authors in order, publication status, and verified links. | No fabricated publications, citation totals, or publication status. |
| F05 | Projects lists verified work and links to an approved repository, demonstration, or published case study when available. | Unavailable links are absent, not dummy anchors. |
| F06 | Experience presents supplied roles, organizations, dates, and approved descriptions. | Correct chronology and date precision. |
| F07 | Credentials groups education links, certifications, awards, and memberships without implying unverified accreditation. | Expiration and membership dates remain accurate. Education metadata has one owner. |
| F08 | Contact provides approved email/social channels. | Working links; no form implying server-side delivery. |
| F09 | Shared header/footer expose all eight pages, active navigation, and a skip link; 404 offers recovery links. | Direct navigation, keyboard, mobile, and unknown-route checks. |
| F10 | Published, public entries with approved narratives can generate detail pages. | Adding metadata and narrative needs no presentation edits; missing bodies never produce broken detail links. |
| F11 | Content supports visibility, publishing status, featuring, sorting, and relationships. | Build-time validation and meaningful fixture tests. |
| F12 | Empty sections state the lack of published content neutrally or omit optional blocks. | No fabricated records or misleading calls to action. |
| F13 | Titles, descriptions, canonical URLs, social metadata, sitemap, robots rules, and accurate structured data derive from content/configuration. | Built output inspected; unpublished content excluded. |
| F14 | Future blog and demonstrations fit the same static route/content model. | Architecture accommodates them; implementation requires later approval. |

## Non-functional requirements

| ID | Requirement | Planned verification |
| --- | --- | --- |
| N01 | Static HTML/CSS/assets only; no server or external database. | Inspect production artifact and dependencies. |
| N02 | Strict TypeScript; valid JSON and schema-conforming records; referential integrity. | Required validation and type checks on every proposed change. |
| N03 | WCAG 2.2 AA target, semantic landmarks, visible focus, correct labels, accessible contrast, and reduced-motion behavior. | Automated accessibility checks plus manual keyboard, zoom, and screen-reader sampling. Automated scans alone do not certify conformance. |
| N04 | Responsive layouts from 320 CSS px upward, including narrow screens, tablet, and desktop. | Browser checks at 320, 375, 768, 1280, and 1440 px; no horizontal overflow at 200% zoom and reflow review at 400%. |
| N05 | Progressive enhancement: essential text, links, and page navigation work without JavaScript. | Browser run with scripts disabled. |
| N06 | Fast initial rendering and stable layout. | Targets: LCP ≤2.5 s, CLS ≤0.1, INP ≤200 ms at the 75th percentile when field data exists. Prelaunch lab checks are proxies, not field guarantees. |
| N07 | Controlled client weight. | Proposed gzip budgets: ≤50 KB initial JS for ordinary pages; ≤200 KB total deferred visualization JS on Home, including its dependencies. Record actual sizes; seek an explicit budget decision if over target. |
| N08 | Maintainability and truthfulness. | No professional data embedded in UI; reusable components; schemas own data contracts; owner reviews professional claims. |
| N09 | Secure and reproducible delivery. | Committed lockfile, supported runtime, least-privilege workflows, no secrets, and protected production deployment. |
| N10 | No silent failures or broken internal destinations. | Build fails with file/record/field context; built-site links, fragments, and local assets validated. |

Performance budgets are design targets until measured in Phase 1/4. They are not claimed results. Prefer a simpler visualization if the requested effect cannot meet the budget. Use system fallbacks while self-hosted fonts load; reserve image/canvas dimensions.

## Test and release contract

CI must perform lockfile installation, JSON parsing and Zod schema validation, cross-reference validation, Astro/TypeScript checking, ESLint, Prettier checking, Vitest, static production build, built-output internal link/asset validation, Playwright browser tests, and accessibility scans. Here “JSON schema validation” means validating JSON data against the authoritative Zod schemas, not maintaining a second hand-written JSON Schema contract.

Vitest focuses on publication eligibility, duplicate IDs/slugs, invalid references, sorting ties, date handling, and URL construction. Browser tests cover navigation, generated routes, filters, mobile menu, 404, no-JavaScript behavior, reduced motion, and visualization fallback. Use Chromium, Firefox, and WebKit for the supported core flows; accessibility scans cover representative templates and interactive states.

Before release: review every public claim and asset, validate every generated route, review keyboard/focus and screen-reader behavior, measure performance, confirm production canonical/base-path configuration, pass the complete CI gate for the exact commit, and perform deployment smoke checks. External links receive a bounded best-effort check and manual review; rate limits are reported separately from internal link failures.

## Security and privacy

No secrets, private documents, sensitive credential identifiers, unnecessary personal information, or confidential employer material may enter the repository or output. Draft/unlisted flags are editorial controls, not access control. Sanitize external URL schemes and constrain local paths. Treat Markdown/MDX as trusted, reviewed source; MDX can execute build-time code and is not an upload format for untrusted visitors.

Do not add analytics, third-party embeds, contact services, or trackers by default. Review new dependencies and licenses before adoption. GitHub Pages does not provide an application backend or arbitrary per-response header control; document hosting limits rather than assuming server-level protections are configurable.
