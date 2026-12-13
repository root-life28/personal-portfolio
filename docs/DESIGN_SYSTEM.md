# Design system

Status: provisional visual specification. Referenced visual images and the portrait were not supplied. Review them before approving high-fidelity composition; do not claim fidelity to unseen references.

## Visual direction and tokens

Premium, dark, technical, modern, and composed. Favor legible typography, generous space, subtle borders, and a restrained blue accent. Avoid decorative complexity competing with research or engineering evidence.

| Token | Proposed value | Purpose |
| --- | --- | --- |
| Background | `#0B0F17` | Main canvas |
| Surface | `#151B24` | Cards and raised areas |
| Accent | `#22B8F0` | Focus, active links, selective emphasis |
| Primary text | `#F1F5F9` | Body and headings |
| Secondary text | `#94A3B8` | Supporting text; never invisible labels |
| Border | Low-opacity secondary text | Decorative separation; controls need verified contrast |

Use semantic CSS tokens shared with Tailwind. Evaluate actual foreground/background pairs, including hover, disabled, translucent, and focus states; hex choices alone do not establish accessibility. Use dark text on bright accent buttons subject to measured contrast. Never communicate state solely through blue versus gray.

## Typography and spacing

Propose Inter as the initial primary family, with Geist as an owner-review alternative; use JetBrains Mono for compact technical labels. Self-host licensed, subset WOFF2 files with system fallbacks and swap behavior. Limit weights and preloads. Final font choice awaits visual review.

Use a 4 px base spacing scale, typically 8/12/16/24/32/48/64/96 px. Body text begins at 16–18 px with roughly 1.6 line height; article width is about 65–75 characters. Headings use a restrained fluid scale and semantic levels. Main content max-width is approximately 1200 px, with responsive gutters around 20–48 px. These are proposed tokens, not fixed implementation constraints.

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
