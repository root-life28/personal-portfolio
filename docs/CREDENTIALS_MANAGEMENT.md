# Credentials & Recognition Management Guide

Status: implemented in Phase 5G (2026-12-13); seven real learning credentials and three affiliations added in Phase 6D (2026-12-29). Awards are still empty.

All certifications, awards, professional memberships, counts, status labels, and verification links on `/credentials/` (and synchronized Homepage summary highlights) are managed exclusively through validated JSON files under `src/data/` — no Astro component edits are required.

---

## 1. Authoritative Files

| File                                                     | Purpose                                                                                              | Production Scope                              |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `src/data/credentials-overview.json`                     | Page hero eyebrow, heading, description, summary card labels, section headings, and empty-state copy | Included in production                        |
| `src/data/certifications.json`                           | Authoritative production certifications database                                                     | Included in production (7 records)            |
| `src/data/awards.json`                                   | Authoritative production awards & recognitions database                                              | Included in production (`[]` until confirmed) |
| `src/data/memberships.json`                              | Authoritative production professional memberships database                                           | Included in production (3 records)            |
| `src/data/{certifications,awards,memberships}.demo.json` | Local `astro dev` demonstration records (`6` certs, `3` awards, `3` memberships)                     | **Strictly excluded from `dist/`**            |

The demo records are off everywhere: `DEV_CREDENTIALS_DEMO_CONFIG.enabled` is `false` and `preview-mode.json` is disabled.

Their sample images stay in `src/assets/credentials/` for development, but `src/config/sample-credential-assets.ts` leaves them out of production builds unless their dataset is listed in an enabled `preview-mode.json`.

---

## 2. Adding, Updating, Reordering, Hiding, and Deleting Records

### Learning credentials (`src/data/certifications.json`)

Set `credentialType` on every learning credential. It decides the page section and the statistics:

| `credentialType`           | Section                     | Use for                                     |
| -------------------------- | --------------------------- | ------------------------------------------- |
| `professional-certificate` | Professional Certificates   | Multi-course certificate programs           |
| `specialization`           | Specializations             | Multi-course specializations                |
| `course-certificate`       | Course Certificates         | One completed course                        |
| `certification-exam`       | Professional Certifications | Industry examinations; also used if omitted |

```json
{
  "id": "certification:example-program",
  "slug": "example-program",
  "title": "Exact title from the certificate",
  "credentialType": "professional-certificate",
  "issuer": "Full Issuer Name",
  "issuerShortName": "Optional short name",
  "platform": "Coursera",
  "issueDate": "2026-12-29",
  "credentialStatus": "completed",
  "description": "Factual description.",
  "skills": ["Editorial tag"],
  "courseCount": 2,
  "courses": ["First course", "Second course"],
  "verificationUrl": "https://coursera.org/verify/professional-cert/ID",
  "featured": false,
  "order": 8,
  "status": "published",
  "visibility": "public",
  "verification": { "state": "confirmed", "confirmedAt": "2026-12-29" }
}
```

- `courseCount` must equal the number of `courses`; the build fails otherwise. A `course-certificate` counts as one listed course.
- `"featured": true` moves the full card to Featured Credentials and leaves a short link in its own section.
- Statistics are calculated from the records. "Listed course completions" are not separately issued certificates.
- `skills` are editorial tags, not assessed proficiency. Do not add grades, hours, scores, or expiration dates that the certificate does not state.
- Use the issuer's own public page as `verificationUrl`. Open it in a private browser window after adding it and once in a while afterwards; if it stops working, correct it or remove the field, which hides the button.
- Without a `logo`, the card shows the issuer name as text. Google and IBM require permission to use their logos, so text labels are the default.

### Industry certification exams (`src/data/certifications.json`)

```json
{
  "id": "certification:aws-security-specialty",
  "slug": "aws-security-specialty",
  "title": "AWS Certified Security — Specialty",
  "issuer": "Amazon Web Services",
  "issueDate": "2026-04",
  "expirationDate": "2029-04",
  "category": "Cloud Security",
  "description": "Concise factual description of scope.",
  "logo": {
    "src": "credentials/aws-logo.png",
    "alt": "Amazon Web Services badge"
  },
  "thumbnail": {
    "src": "credentials/aws-certificate-thumb.png",
    "alt": "Certificate preview"
  },
  "skills": ["AWS", "Cloud Security", "IAM"],
  "skillIds": ["skill:aws"],
  "credentialUrl": "https://www.credly.com/badges/example",
  "verificationUrl": "https://aws.amazon.com/verification",
  "credentialId": "PUBLIC-BADGE-ID",
  "credentialIdPublicConsent": true,
  "featured": true,
  "order": 1,
  "status": "published",
  "visibility": "public",
  "verification": {
    "state": "confirmed",
    "confirmedAt": "2026-12-13"
  }
}
```

- **Dynamic status calculation (`src/lib/credentials.ts`):**
  - If `credentialStatus: "in-progress"`, renders **In Progress**.
  - Else if `expirationDate` is set and in the past, automatically renders **Expired**; if in the future, renders **Active**.
  - Else renders **No Expiration** (or **Active** when `credentialStatus: "active"`).
- **Privacy safeguard for Credential IDs:** `credentialId` fails build-time Zod validation unless `credentialIdPublicConsent: true` is explicitly set. Never store private exam registration numbers or confidential identifiers.
- **Conditional actions:** `View Credential` renders only when `credentialUrl` is a valid `https://` URL; `Verify Credential` renders only when `verificationUrl` is a valid `https://` URL. Unavailable actions are omitted automatically.

### Awards & Recognition (`src/data/awards.json`)

```json
{
  "id": "award:best-paper-2026",
  "slug": "best-paper-2026",
  "title": "Exact Verified Award Title",
  "awardingOrganization": "Issuing Organization",
  "date": "2026-05",
  "category": "Academic Research",
  "description": "Factual description of the recognition.",
  "selectionCriteria": "Optional factual selection criteria from issuer.",
  "image": {
    "src": "credentials/award-emblem.png",
    "alt": "Issuing organization emblem"
  },
  "evidenceUrl": "https://issuer.example.org/awards/2026",
  "featured": true,
  "order": 1,
  "status": "published",
  "visibility": "public",
  "verification": {
    "state": "confirmed",
    "confirmedAt": "2026-12-13"
  }
}
```

- The awards section and statistic stay hidden while `awards.json` is `[]` and appear with the first published record. No component change is needed.
- Never invent acceptance rates, rankings, or competitive percentages.

### Professional Memberships (`src/data/memberships.json`)

```json
{
  "id": "membership:example-society",
  "slug": "example-society",
  "organization": "EXS",
  "fullName": "Example Society",
  "membershipType": "Member",
  "section": "Optional local section",
  "startDate": "2026",
  "endDate": "2027-12-31",
  "standing": "good-standing",
  "description": "Factual description.",
  "websiteUrl": "https://example.org/",
  "featured": false,
  "order": 4,
  "status": "published",
  "visibility": "public",
  "verification": { "state": "confirmed", "confirmedAt": "2026-12-29" }
}
```

- **Dates:** give at least one of `startDate`, `endDate`, or `certificateYear`, and only those the documents state. The card then reads "Member since", "Valid through", or "Certificate year".
- **Grade changes:** edit `membershipType` (for example ACM `Student Member`) only after the organization confirms the new grade.
- **Renewals:** update `endDate` or `certificateYear`. After `endDate` passes, the next build shows **Past Member**. After `certificateYear` ends, the standing badge disappears.
- **Standing:** `good-standing` shows **In Good Standing**. `unconfirmed` shows no status badge; ACM uses this until its renewal is confirmed.
- **Communities inside an organization:** set `parentOrganization` (IEEE Young Professionals uses `IEEE`). They count as an affiliation but not as an independent organization.
- **Links:** `websiteUrl` renders **Official Organization**. Use `url` only for a page that verifies your individual membership; it renders **Verify Membership**. `membershipInfoUrl` is kept for reference and is not displayed.
- `current: true` prohibits `endDate`.

### Privacy

- Never add membership numbers, member cards, certificate files, private emails, or account links. Unknown fields such as a member number fail validation.
- `credentialId` is never shown on the cards. It is kept in JSON and needs `credentialIdPublicConsent: true`. Use it only for IDs that already appear in the public verification URL.
- Hidden records are still visible in the public repository history.

---

## 3. Uploading Organization Logos & Certificate Images

1. Place verified, non-confidential local **PNG, JPG, or WebP** assets inside `src/assets/credentials/` (do **not** add `.svg` files while `SEC-001` is active).
2. Reference the asset relative to `src/assets/` (for example: `"src": "credentials/my-issuer-logo.png"`).
3. Astro automatically discovers, optimizes (`WebP`), and validates existence of every referenced image at build time via `import.meta.glob` and Stage 7 content validation. Missing files fail the build immediately with actionable context.

---

## 4. Publishing, Hiding, Reordering, and Deleting

- **Publish:** Set `"status": "published"`, `"visibility": "public"`, and `"verification": { "state": "confirmed" }`.
- **Hide without deleting:** Change `"status"` to `"draft"` or `"archived"`, or set `"visibility": "unlisted"`. Hidden entries are excluded from counts, cards, HTML, and Homepage highlights.
- **Reorder:** Adjust integer `"order"` ascending (`1`, `2`, `3`, ...); ties break by date descending then immutable `id`.
- **Feature:** Set `"featured": true` to highlight the card and prioritize it in Homepage credential highlights.
- **Delete:** Remove the JSON object from its file and run `npm run validate:content && npm run build`.
