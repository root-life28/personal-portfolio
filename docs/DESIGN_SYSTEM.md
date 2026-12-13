# Design system

Status: Phase 3 design system implemented (2026-12-13) based on the owner-supplied visual design reference (`media_1797142825742_c358b2ee.jpg`). Production pages, navigation, footer, and owner portrait integration remain deferred to subsequent approved page phases.

## Visual direction and tokens

Premium, dark, technical, modern, and composed. Favor legible typography, generous space, subtle borders, and a restrained blue accent. Avoid decorative complexity competing with research or engineering evidence.

| Token | Value | Purpose / Measured WCAG 2.2 AA contrast |
| --- | --- | --- |
| `--color-bg-canvas` | `#0B0F17` | Main midnight canvas (`#060911` deep vignette) |
| `--color-bg-surface` | `#151B24` | Cards and raised surfaces (`#101622` subtle, `#1B2330` elevated) |
| `--color-accent` | `#22B8F0` | Focus, active indicators, selective emphasis (`8.39:1` on canvas, `7.56:1` on surface; hover `#38C6FA`, active `#0EA5E9`) |
| `--color-accent-fg` | `#0B0F17` | Dark foreground text on accent buttons (`8.39:1` AAA; white text fails at `2.09:1` and is forbidden) |
| `--color-text-primary` | `#F1F5F9` | Headings and emphasis (`17.51:1` canvas, `15.79:1` surface) |
| `--color-text-body` | `#CBD5E1` | Body prose (`12.92:1` canvas, `11.65:1` surface) |
| `--color-text-secondary` | `#94A3B8` | Supporting labels (`7.48:1` canvas, `6.75:1` surface) |
| `--color-text-muted` | `#8599B2` | Compact metadata/placeholders (`6.57:1` canvas, `5.93:1` surface) |
| Semantic status | `#34D399` / `#FBBF24` / `#FB7185` (`#FDA4AF`) | Success (`9.00:1`), Warning (`10.36:1`), Error (`6.43:1` / `9.15:1` on surface) |
| Borders & glows | `rgba(148,163,184,0.16–0.48)` / `rgba(34,184,240,0.42)` | Hairline borders, dividers, and restrained electric-blue card/frame rim glow |

Semantic CSS custom properties live in `src/styles/tokens.css` integrated with Tailwind CSS v4 (`@theme`). Contrast ratios are enforced automatically in `tests/unit/design-system.test.ts` and `tests/unit/theme-system.test.ts`. Never communicate state solely through color.

### Global Dark / Light Theme Token Rules (Phase 5T)

Dark mode (`:root, :root[data-theme='dark']`) is the default; Light mode (`:root[data-theme='light']`) overrides the same semantic custom properties without CSS color inversion filters (`filter: invert(...)` is forbidden).

| Token | Dark (Default) | Light (`data-theme="light"`) | Light WCAG 2.2 AA Contrast |
| --- | --- | --- | --- |
| `--color-bg-canvas` | `#0B0F17` | `#F8FAFC` | Base canvas (`color-scheme: light`) |
| `--color-bg-surface` | `#151B24` | `#FFFFFF` | Card & elevated surface |
| `--color-bg-surface-subtle` | `#101622` | `#F1F5F9` | Muted panels & inset blocks |
| `--color-text-primary` | `#F1F5F9` | `#0F172A` | `17.1:1` canvas / `17.9:1` surface (AAA) |
| `--color-text-body` | `#CBD5E1` | `#334155` | `10.1:1` canvas / `10.7:1` surface (AAA) |
| `--color-text-secondary` | `#94A3B8` | `#475569` | `7.25:1` canvas / `7.58:1` surface (AAA) |
| `--color-accent` | `#22B8F0` | `#0369A1` | `5.67:1` canvas / `5.93:1` surface (AA) |
| `--color-accent-fg` | `#0B0F17` | `#FFFFFF` | `5.93:1` on `#0369A1` (AA) |
| `--color-border-default` | `rgba(148,163,184,0.28)` | `#CBD5E1` | Hairline interactive & card borders |
| Semantic status | `#34D399` / `#FBBF24` / `#FB7185` | `#047857` / `#B45309` / `#BE123C` | All `>= 4.6:1` on light surfaces (AA) |

**Mandatory rule for upcoming pages (Credentials, Contact, and future components):**

- **Never** hardcode theme-dependent hex colors (`#0B0F17`, `#F1F5F9`, `#CBD5E1`, `#38BDF8`, etc.), raw dark `rgba(...)` backgrounds, or raw Tailwind palette colors (`bg-slate-900`, `text-white`, `bg-black`) in Astro components or pages.
- Always consume semantic tokens (`bg-bg-canvas`, `bg-bg-surface`, `text-text-primary`, `text-text-body`, `text-text-secondary`, `text-accent`, `text-accent-fg`, `border-[var(--color-border-subtle)]`, `bg-[var(--color-chip-bg)]`, etc.) so every new page automatically inherits full Dark & Light theme support.
- For technical/brand raster icons, render paired dark/light local PNG/WebP assets via `SocialIcon.astro`, `UiIcon.astro`, `ProjectIcon.astro`, `ExperienceIcon.astro`, or `.theme-only-dark` / `.theme-only-light` helpers. See [THEME_MANAGEMENT.md](THEME_MANAGEMENT.md).

## Typography and spacing

**Approved self-hosted fonts:** **Geist** (`@fontsource-variable/geist@5.3.1`, SIL OFL-1.1) for primary typography and **JetBrains Mono** (`@fontsource-variable/jetbrains-mono@5.3.1`, SIL OFL-1.1) for technical labels, eyebrows, and code. `src/styles/fonts.css` imports exclusively the Latin normal variable WOFF2 subsets (`29.4 KB` Geist + `40.4 KB` JetBrains Mono) with `font-display: swap` and system fallbacks to minimize layout shifts and avoid bundling unused scripts.

A 4 px base spacing scale (`--space-1` through `--space-24`: 4/8/12/16/24/32/48/64/96 px) pairs with fluid heading tokens (`--text-display` through `--text-h3`), body text at 16 px / 1.62 line-height, 68ch prose measure, and container widths (`--container-narrow: 46rem`, `--container-default: 75rem`, `--container-wide: 85rem`).

## Reusable UI primitives (`src/components/ui/`)

Implemented in Phase 3 as zero-JavaScript, zero-SVG Astro components: `Button`, `TextLink`, `Card`, `Badge`, `Tag`, `Container`, `SectionHeading`, `Divider`, `EmptyState`, `Input`, and `Textarea`. CSS-only visual foundations (`src/styles/effects.css`) provide `.bg-midnight-atmosphere`, `.bg-tech-dot-grid`, `.bg-tech-wave-backdrop`, `.surface-card*`, `.portrait-frame` / `.portrait-frame-asymmetric`, `.eyebrow-rule`, `.timeline-rail`, `.accent-bullet-list`, `.focus-ring`, and `@media (prefers-reduced-motion: reduce)` fallbacks. Under `SEC-001`, zero `.svg` assets or SVGO invocations are permitted.

A development-only showcase lives at `src/pages/design-system/[...view].astro` and returns an empty `getStaticPaths()` list in production builds so it is guaranteed excluded from `dist/`.

## Layout and reusable patterns

Header: concise identity, eight-page navigation, visible active state, and a responsive menu. Keep every destination discoverable without overcrowding narrow screens. Footer: identity, approved social/contact links, and minimal secondary navigation.

Home hero: professional portrait paired with owner-approved introduction and a restrained mesh/particle element. Reserve portrait dimensions, optimize responsive sources, and provide useful alt text. Never substitute a stock or generated likeness. The visualization is decorative and cannot imply actual research results or measured data.

Content sections use consistent headings, descriptions, card spacing, metadata rows, tags, and explicit link labels. Detail pages prioritize article readability and related work. Publications preserve bibliographic hierarchy and author order. Empty states are brief and factual. Avoid forced card grids when a chronological list is clearer.

## Responsive behavior

Design from a single-column narrow layout. Expand to two columns when content fits, and use three-column project grids only at comfortable widths. Collapse navigation based on available space, not device labels. Keep long publication titles and URLs wrapping, and allow code blocks to scroll independently. Test 320/375/768/1280/1440 px and zoom/reflow states.

Use at least 44 × 44 CSS px as the preferred interactive target size. Mobile menu controls expose expanded state, keyboard operation, visible focus, and Escape-to-close behavior. If implemented as a modal, manage focus and restore it to the trigger; if a disclosure, avoid unnecessary focus trapping.

## Motion and 3D

Use CSS for simple hover/focus transitions, generally 120–200 ms. Motion is conditional on a clear interaction need. No scroll hijacking, cursor replacement, flashing effects, or animation required to read content.

Lazy-load Three.js only when the decorative region approaches view and motion is allowed. Limit geometry, pixel ratio (proposed cap 1.5), and update frequency (proposed cap 30 fps); measure on modest devices. Pause when offscreen or the document is hidden, dispose GPU resources on teardown, and fall back to a static CSS/SVG treatment on context loss or unsupported WebGL. Avoid allocating WebGL at all for reduced motion or a user-paused state.

Provide a labeled pause/resume control for continuous animation; persist the preference locally only if justified. Mark decorative canvas content as hidden from assistive technology. No portrait or essential text belongs inside the canvas. Reduced motion presents a stable static visual with no entrance choreography, parallax, or continuous particles.

## Accessibility and review

Target WCAG 2.2 AA, including 4.5:1 normal text contrast, 3:1 large text and required UI boundaries, semantic landmarks, skip navigation, focus visibility, accessible names, and meaningful link text. Verify with automated scans plus keyboard, screen-reader sampling, zoom, motion-disabled, no-JavaScript, and touch review. Record actual results in the implementation phase.

Visual acceptance requires owner review against supplied references, approved portrait placement, consistent spacing/type, working responsive navigation, restrained effects, and measured contrast. No excessive neon, stock photography, gratuitous gradients, or heavy glassmorphism.
