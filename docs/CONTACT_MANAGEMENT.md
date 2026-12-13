# Contact Page Management Guide

Status: Implemented in Phase 5H (2026-12-13).

The `/contact/` page is 100% JSON-driven and reuses authoritative identity, profile, social, and CV records across `profile.json`, `site.json`, `social.json`, and `contact-overview.json` without duplicating contact data or hardcoding personal details inside Astro components.

---

## 1. Authoritative Files

| File                             | Purpose                                                                                                                                    | Production Scope                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| `src/data/contact-overview.json` | Hero copy, section headings, availability note, visibility toggles, collaboration categories, and CTA copy                                 | Included in production             |
| `src/data/profile.json`          | Authoritative `publicEmail`, `location`, optional `publicPhone`, `resumeAsset`, and `resumeMetadata`                                       | Included in production             |
| `src/data/site.json`             | Global `contactPreferences.showEmail` and `contactPreferences.showSocial` switches                                                         | Included in production             |
| `src/data/social.json`           | Verified public professional & academic profile URLs (`GitHub`, `LinkedIn`, `Google Scholar`, plus optional `ORCID`, `ResearchGate`, etc.) | Included in production             |
| `src/data/contact.demo.json`     | Local `astro dev` overlay (`contact.demo@example.invalid`) when real email/location are not yet published                                  | **Strictly excluded from `dist/`** |

To preview the exact production Contact page locally while running `astro dev`, set `DISABLE_CONTACT_DEMO=true` or set `DEV_CONTACT_DEMO_CONFIG.enabled = false` in `src/config/dev-demo.ts`.

---

## 2. Updating Public Contact Information

### Primary Contact

Set `contact-overview.json.primaryProfileId` to a confirmed public record in `social.json` (currently LinkedIn). GitHub and academic profiles remain secondary links. Public email, mailto, Compose Email, and Copy Email are disabled, including in the Footer. Production validation rejects a populated `profile.publicEmail`. No response-time promise is published.

### Publishing General Geographic Location

- Add `"location": "City, State, Country"` (general region only — **never** a street or residential address) to `src/data/profile.json`.

### Optional Professional Phone

- Disabled by default (`preferences.showPhone: false`). Never publish a personal phone number. Only enable if a dedicated public professional line exists.

---

## 3. Managing Collaboration Categories (`src/data/contact-overview.json`)

Each entry under `"collaborations"` supports:

```json
{
  "id": "research-collaboration",
  "title": "Research Collaboration",
  "description": "Academic and applied research partnerships in explainable AI and cloud security.",
  "icon": "flask",
  "topics": ["Explainable AI", "Cybersecurity", "Peer Review"],
  "order": 2,
  "visible": true
}
```

- **Add / Edit:** Insert or update an object using any supported icon (`briefcase`, `flask`, `code`, `message`, `mail`, `pin`, `phone`, `download`, `globe`, `clock`).
- **Reorder:** Update `"order"` ascending (`1`, `2`, `3`, ...).
- **Hide without deleting:** Set `"visible": false`.
- **Delete:** Remove the object from `"collaborations"` (at least one entry must remain).

---

## 4. Managing Professional & Academic Profiles (`src/data/social.json`)

- Add verified `https://` records with `"status": "published"`, `"visibility": "public"`, and `"verification": { "state": "confirmed" }`.
- `GitHub`, `LinkedIn`, and `Google Scholar` render with official local brand icons across Header, Footer, and Contact.
- Additional verified profiles (`ORCID`, `ResearchGate`, or others) automatically render on `/contact/` with a clean globe icon while preserving Header/Footer's compact 3-icon layout.

---

## 5. Authoritative CV / Résumé Integration

Contact, Footer, and Homepage all consume the single shared helper `getAuthoritativeCvConfig(profile, basePath)`:

1. Place a sanitized, public-safe PDF file under `public/documents/` (for example: `public/documents/md-muzahidul-islam-cv.pdf`).
2. Add to `src/data/profile.json`:
   ```json
   "resumeAsset": "documents/md-muzahidul-islam-cv.pdf",
   "resumeMetadata": {
     "label": "Download CV",
     "version": "1.0",
     "updatedAt": "2026-12"
   }
   ```
3. Run `npm run validate:content && npm run build`. Stage 7 validation confirms the file exists before the build succeeds. Removing `resumeAsset` hides all Download CV buttons everywhere automatically.

---

## 6. Privacy & Security Restrictions

- Never commit personal Gmail addresses, street addresses, private phone numbers, confidential employer files, or immigration documents.
- Demo contact data strictly requires RFC 2606 reserved domains (`example.invalid`, `example.com`, `example.org`, `example.net`) so demonstration actions can never email real recipients.
- Do not add fake contact forms that simulate submission success.

---

## 7. Future Contact Form Integration (Static Hosting Options)

Because GitHub Pages serves purely static files, a real message form requires an approved external submission endpoint in a future phase (Phase 8+):

1. **Dedicated Serverless Worker (e.g., Cloudflare Workers + Turnstile):** Recommended for full control, zero client API secrets, rate limiting, spam protection, and server-side email forwarding (e.g., Resend / Postmark / SMTP relay) with strict CORS restricted to `https://muzahidul.xyz`.
2. **Managed Static Form Endpoint (e.g., Formspree / Basin):** Minimal setup using a standard HTML `<form method="POST" action="...">` with progressive enhancement and honeypot/spam filtering; requires explicit owner privacy and vendor approval before adoption.
3. **Security Requirements for Any Future Form:** Never embed API keys in client JavaScript, validate and sanitize all inputs server-side, disclose third-party data processing clearly, keep `mailto:` as a zero-JS fallback, and obtain explicit owner approval before introducing any external service.
