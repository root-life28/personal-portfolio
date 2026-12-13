# Credentials & Recognition Management Guide

Status: Implemented in Phase 5G (2026-12-13).

All certifications, awards, professional memberships, counts, status labels, and verification links on `/credentials/` (and synchronized Homepage summary highlights) are managed exclusively through validated JSON files under `src/data/` — no Astro component edits are required.

---

## 1. Authoritative Files

| File                                                     | Purpose                                                                                              | Production Scope                              |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `src/data/credentials-overview.json`                     | Page hero eyebrow, heading, description, summary card labels, section headings, and empty-state copy | Included in production                        |
| `src/data/certifications.json`                           | Authoritative production certifications database                                                     | Included in production (`[]` until confirmed) |
| `src/data/awards.json`                                   | Authoritative production awards & recognitions database                                              | Included in production (`[]` until confirmed) |
| `src/data/memberships.json`                              | Authoritative production professional memberships database                                           | Included in production (`[]` until confirmed) |
| `src/data/{certifications,awards,memberships}.demo.json` | Local `astro dev` demonstration records (`6` certs, `3` awards, `3` memberships)                     | **Strictly excluded from `dist/`**            |

To preview the empty production state locally while running `astro dev`, set `DISABLE_CREDENTIALS_DEMO=true` or set `DEV_CREDENTIALS_DEMO_CONFIG.enabled = false` in `src/config/dev-demo.ts`.

---

## 2. Adding, Updating, Reordering, Hiding, and Deleting Records

### Certifications (`src/data/certifications.json`)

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

- Never invent acceptance rates, rankings, or competitive percentages.

### Professional Memberships (`src/data/memberships.json`)

```json
{
  "id": "membership:ieee-member",
  "slug": "ieee-member",
  "organization": "Organization Name",
  "membershipType": "Senior Member",
  "startDate": "2024-02",
  "current": true,
  "description": "Concise factual description of technical participation.",
  "logo": {
    "src": "credentials/org-logo.png",
    "alt": "Organization emblem"
  },
  "url": "https://organization.example.org/verify",
  "featured": false,
  "order": 1,
  "status": "published",
  "visibility": "public",
  "verification": {
    "state": "confirmed",
    "confirmedAt": "2026-12-13"
  }
}
```

- Never add confidential membership numbers or private account IDs (rejected by strict Zod schema).
- `current: true` prohibits specifying `endDate`; omitting `current` with a past `endDate` renders **Past Member**, while a future `endDate` renders **Active** with renewal date.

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
