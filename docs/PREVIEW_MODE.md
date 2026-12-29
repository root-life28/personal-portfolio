# Public design-preview mode

> **Current state (2026-12-29):** disabled, with no datasets listed. Projects, Experience, certifications, and memberships contain real records, so listing any of them fails the build. Awards are empty and simply hidden.

Lets the owner review the populated Projects, Experience, and Credentials page designs on the live site before real records exist, without presenting fictional records as real.

## Control

`src/data/preview-mode.json` (Zod contract: `src/schemas/preview-mode.ts`):

| Field      | Meaning                                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| `enabled`  | Master switch. Defaults to `false`; a missing file also means disabled.                                                   |
| `label`    | Per-record and page label, currently `Sample Data — Design Preview`.                                                      |
| `notice`   | Page-level explanation shown above the hero of every preview page.                                                        |
| `datasets` | Any of `projects`, `experience`, `certifications`, `awards`, `memberships`; each is replaced by its `*.demo.json` sample. |

To return to normal production, set `enabled` to `false` (or delete the file) and rebuild. A build with preview disabled was verified byte-identical to the `v0.2.0-preview` (6bb9825) output.

## What changes when enabled

- `/projects/`, `/experience/`, `/credentials/` render from a separate sample portfolio (`getPagePreview()` in `src/lib/preview-mode.ts`). Sample project case studies (`/projects/demo-*/`) are generated from `src/content/projects-demo/`.
- Every sample record, the experience stats sidebar, and the credential summary counts carry the label; each page shows the notice.
- These pages use `robots: noindex, follow` and are omitted from `sitemap.xml`. Sample case-study pages use a generic sample title and the notice as their meta/OG description.

## What never changes

- `getPortfolio()` stays the real dataset, so the homepage, About, Research, Publications, Contact, sitemap, and SEO metadata never include sample records.
- The contact demo overlay (`contact.demo.json`) is not part of preview mode; email remains hidden.
- If a previewed dataset gains real public records, the build fails until that dataset is removed from `datasets`, so real and fictional records are never mixed.

## Known limitation

Sample credential, membership, award, and project evidence links point to RFC 2606 reserved domains (`example.invalid`, `example.test`). They are kept so the layouts match local development exactly; they never resolve, and every card containing one is labelled as sample data.

## Enforcement

- `npm run validate:content` validates the config and the sample portfolio.
- `scripts/check-build.ts` allows demonstration markers only on the preview pages and requires noindex, the notice, and one label per sample record there; all other files keep the strict production rules.
- `tests/unit/preview-mode.test.ts` and `tests/e2e/preview-isolation.spec.ts`, plus the Projects/Experience/Credentials specs, assert whichever mode the committed config selects. Both modes were run locally before release.
