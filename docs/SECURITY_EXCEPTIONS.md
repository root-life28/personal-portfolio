# Security exception register

## SEC-001 — Astro SVG optimizer dependency chain

**Status:** temporarily accepted for the Phase 1 foundation and its local commit; not a production-release approval.

- **Approver:** project owner, explicit “Phase 1 — Security Exception and Final Approval” instruction.
- **Approval and verification date:** 2026-12-12 (America/Chicago).
- **Owner:** project maintainer; future implementation sessions must recheck the conditions below.
- **Scope:** exactly four moderate npm audit package findings at the installed versions listed below, deriving from exactly three advisories. This is not approval for four independent advisories, additional findings, changed versions, increased severity, or materially different exploit conditions.
- **Review deadline:** before SVG processing, external content ingestion, or production deployment; also reassess on dependency changes or new audit information. Approval does not automatically renew.

### Approved package findings and paths

Paths begin at the root project. A1–A3 refer to the advisory table below. Parent-package findings inherit those advisories; they do not have separate GHSA identifiers in this audit.

| Finding      | Installed version | Severity | Dependency path                                                                        | Advisory attribution                                                                                                             |
| ------------ | ----------------- | -------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `astro`      | 7.5.1             | Moderate | project → astro                                                                        | A1–A3 inherited through SVGO                                                                                                     |
| `svgo`       | 4.1.0             | Moderate | project → astro → svgo                                                                 | A1–A3 inherited through css-what directly and through css-select                                                                 |
| `css-select` | 6.0.0             | Moderate | project → astro → svgo → css-select                                                    | A1–A3 inherited through css-what; npm's attribution does not establish every vulnerable function is reachable through css-select |
| `css-what`   | 7.0.0             | Moderate | project → astro → svgo → css-what; also project → astro → svgo → css-select → css-what | A1–A3 direct advisories; one deduplicated installed copy                                                                         |

### Advisory details and exploit prerequisites

All three advisories affect the installed `css-what@7.0.0`, are rated moderate / CVSS 5.3, and identify 8.1.0 as patched.

| Ref | Advisory identifier                                                                       | Affected range   | Exploit conditions                                                                                                                            | Exposure assessment                                                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4), CVE-2026-141401 | `>=3.0.0 <8.1.0` | Attacker-controlled selectors are parsed/serialized and inserted into a stylesheet; structural delimiters can escape the intended rule scope. | Potentially both build transformation and resulting output integrity if such input is processed and emitted. No such input or output path exists in this foundation.                     |
| A2  | [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942), CVE-2026-141400 | `>=2.0.0 <8.1.0` | Deeply nested untrusted selectors reach `parse()`, exhausting recursion; an uncaught error can abort the operation/process.                   | Potential build/development-process denial of service if SVG selectors reach this parser. The parser is not shipped in current static output, so no current production runtime exposure. |
| A3  | [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff), CVE-2026-141399 | `>=3.0.0 <8.1.0` | An attacker-influenced deeply nested selector AST reaches `stringify()`; serialization can overflow even if parsing succeeded.                | Potential build/development-process denial of service. No current production runtime exposure because this code is not emitted to the browser.                                           |

### Current implementation evidence

Source review covers `src/pages/index.astro`, `src/layouts/BaseLayout.astro`, `src/styles/global.css`, and `astro.config.mjs`. They contain a local development message, a fixed page title, a shared layout, Tailwind styles, and static build configuration. There are no SVG assets/imports, remote fetches, external content loaders, uploads, user-controlled selectors, runtime request handlers, or server adapters. The test-only hostile title string verifies HTML escaping and is not sent to css-what.

Installed source inspection locates Astro's SVG optimization hook at `astro/dist/assets/svg/svgo.js`, where SVGO is dynamically imported for optimization, and css-what usage in `svgo/lib/style.js`. The current application does not invoke that SVG feature. This assessment is based on the present source and emitted files, not an assertion that a vulnerable dependency can never become reachable.

The verified artifact contains only `index.html` and one CSS file, with no SVG, client JavaScript, server bundle, or vulnerable parser code. Therefore no vulnerable functionality is currently exposed to untrusted input in either the build's application inputs or the generated website. Future malicious repository contributions or added asset-processing features could change that conclusion.

### Fix availability checked at approval

Official npm registry metadata and `npm ls astro svgo css-select css-what` were rechecked on the approval date:

- Current stable Astro is 7.5.1 and requires `svgo ^4.1.0`.
- Current stable SVGO is 4.1.0 and requires `css-what ^7.0.0` and `css-select ^6.0.0`.
- Current stable css-select is 7.0.0 and accepts `css-what ^8.0.0`, but that css-select major is outside SVGO's declared range.
- Current stable css-what is the patched 8.1.0, outside SVGO's direct css-what range.

A component-level fix exists, but no compatible upstream dependency-chain upgrade is currently available within the selected packages' declared ranges. The audit's proposed Astro 5.15.9 downgrade is a breaking change and is not accepted as remediation. No forced upgrade, incompatible override, or audit suppression is applied.

Recheck with `npm view astro version dependencies.svgo --json`, `npm view svgo version dependencies.css-what dependencies.css-select --json`, `npm view css-select version dependencies.css-what --json`, and `npm view css-what version --json`. Registry sources: [Astro](https://registry.npmjs.org/astro/latest), [SVGO](https://registry.npmjs.org/svgo/latest), [css-select](https://registry.npmjs.org/css-select/latest), and [css-what](https://registry.npmjs.org/css-what/latest). These endpoints are live; the recorded versions are the approval-time snapshot.

### Mitigations and residual risk

Keep the current feature boundary: no SVG processing or external content ingestion until reassessment, no untrusted selector input, and no production deployment under this approval. Retain the lockfile and review dependency changes. All affected packages are build/development dependencies, but that classification alone does not eliminate build-time risk.

Residual risk is the continued presence of vulnerable tooling: future untrusted SVG/CSS could interrupt builds, and selector injection could alter emitted styles if an affected transformation is introduced. This exception accepts the current constrained exposure; it does not repair the packages or certify future assets safe.

`npm audit` remains enabled and exits 1 for these findings. Run the full-tree audit without excluding development dependencies or increasing severity thresholds to conceal the findings. The existing functional `validate` command and separate audit retain their exit behavior. No new findings are automatically accepted.

### Remediation and revocation criteria

1. Reassess before SVG processing, external content ingestion, or production deployment and whenever dependencies/advisories change.
2. Upgrade through a supported upstream chain once it resolves css-what to a patched version without incompatible overrides; regenerate the lockfile intentionally and run clean installation, full validation, artifact inspection, and audit.
3. Close this exception only when these advisories are absent from the resolved chain and verification passes; record the replacement versions and closure date.
4. If any additional finding, severity escalation, changed affected version, or materially different exploit condition appears, stop the affected work and request explicit owner approval. Do not extend SEC-001 by inference.

### Verification record

The approval-time audit returned exactly `astro`, `svgo`, `css-select`, and `css-what`, all moderate, and exactly A1–A3; no other findings. Audit exit 1 is recorded as an approved exception, not a passing security check. Final installation, functional verification, staged-file review, and commit closeout are recorded in [PHASE_1_REPORT.md](PHASE_1_REPORT.md).
