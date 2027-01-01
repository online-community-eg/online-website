# ONLINE — Design System & UI Guidelines

Single source of truth for ONLINE's visual language, matching [src/index.css](file:///home/abdelhalimyasser/projects/code/src/index.css). Keep the identity crisp, editorial, blue-led, and free of generic gray surfaces, purple gradients, or neon colors.

## 1. Color Palette (Blue Identity — No Gray)

Defined under `@theme` in `src/index.css`:

| Token | Value | Usage |
| --- | --- | --- |
| `--color-navy` | `#0b2239` | Primary dark surface (header, footer, dark bands), primary ink |
| `--color-deep` | `#12456e` | Secondary ink (`--ink-soft`), gradients, dark accents |
| `--color-blue` | `#3a9ad9` | Primary accent, role text, highlights, lines |
| `--color-bright` | `#4daae3` | Bright interactive accent, dark-surface links, focus/hover glows |
| `--color-white` | `#ffffff` | Default canvas, cards, primary text on dark surfaces |
| `--color-ice` | `#eaf6fd` | Tinted section background (`.surface-ice`), icon wells, chips |
| `--color-mist` | `#f4fafe` | Subtle alternate light surface (`.surface-mist`) |

Semantic aliases:
- `--ink`: `var(--color-navy)`
- `--ink-soft`: `var(--color-deep)`
- `--on-dark`: `var(--color-white)`
- `--on-dark-soft`: `color-mix(in srgb, var(--color-bright) 30%, white)`
- `--line`: `rgb(58 154 217 / 0.22)`
- `--line-strong`: `rgb(58 154 217 / 0.42)`
- `--line-dark`: `rgb(77 170 227 / 0.2)`

## 2. Typography & Bilingual RTL/LTR

Loaded locally via `@fontsource-variable/*` (no external Google Fonts requests):
- **English (`--font-en`):** `"Outfit Variable", "Cairo Variable", system-ui, sans-serif`
- **Arabic (`--font-ar`):** `"Cairo Variable", "Outfit Variable", system-ui, sans-serif`

Fluid type scale:
- `--fs-xs`: `0.8125rem`
- `--fs-sm`: `0.9375rem`
- `--fs-base`: `clamp(1rem, 0.97rem + 0.15vw, 1.0625rem)`
- `--fs-lg`: `clamp(1.0625rem, 1rem + 0.35vw, 1.3125rem)`
- `--fs-xl`: `clamp(1.25rem, 1.1rem + 0.7vw, 1.75rem)`
- `--fs-2xl`: `clamp(1.6rem, 1.25rem + 1.5vw, 2.5rem)`
- `--fs-3xl`: `clamp(2rem, 1.4rem + 2.6vw, 3.5rem)`
- `--fs-4xl`: `clamp(2.5rem, 1.6rem + 3.6vw, 5rem)`
- `--fs-display`: `clamp(3.25rem, 1.8rem + 6.4vw, 7.5rem)`

Arabic overrides (`html[lang="ar"]`):
- Increases `--lh-display` (`1.22` vs `0.94`), `--lh-heading` (`1.4` vs `1.08`), and body `line-height` (`1.85` vs `1.65`)
- Resets `--track-display`, `--track-heading`, and `--track-label` to `0`
- Uses slightly smaller `--fs-display` (`clamp(2.9rem, 1.6rem + 5.6vw, 6.6rem)`)
- Always mirror directional styles with logical properties (`inset-inline`, `margin-inline-start`, `border-inline-start`) and `[dir="rtl"]` where transforms flip.

Pre-paint RTL guard:
- `app/layout.tsx` includes a tiny inline script reading `localStorage.getItem("online:lang") === "ar"` before hydration (with `suppressHydrationWarning` on `<html>`) so Arabic users do not see an LTR flash.

## 3. Spacing, Layout, Shape & Elevation

- `--container`: `1280px`
- `--gutter`: `clamp(1.25rem, 4vw, 3rem)`
- `--section-space`: `clamp(4.5rem, 2.5rem + 6vw, 8.5rem)`
- `--footer-radius`: `clamp(28px, 5vw, 64px)`
- Radii: `--radius-s: 10px`, `--radius-m: 16px`, `--radius-l: 24px` (cards `20px`, social icon buttons `10–12px`, pills `999px`)
- Shadows:
  - `--shadow-1`: `0 1px 2px rgb(11 34 57 / 0.05), 0 12px 32px -16px rgb(11 34 57 / 0.22)`
  - `--shadow-2`: `0 30px 70px -30px rgb(11 34 57 / 0.45)`
  - `--glow`: `0 10px 30px -10px rgb(77 170 227 / 0.65)`

## 4. Motion & Reduced Motion

- Easing: `--ease: cubic-bezier(0.22, 1, 0.36, 1)`, `--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)`
- Durations: `--dur-fast: 180ms`, `--dur: 320ms`, `--dur-slow: 800ms`
- Respect `prefers-reduced-motion: reduce` — disable view transitions (`AppShell.tsx`) and transform animations in CSS.
- Scroll reveals (`Reveal.tsx`) must never hide essential text from crawlers or break print/accessibility views.

## 5. Key Component Rules

### Header & Mobile Menu (Critical CSS Rule)
- `.site-header` is `position: sticky; top: 0; z-index: 50;`.
- On scroll (`.site-header.is-scrolled`), the header uses `backdrop-filter: blur(14px) saturate(1.2);`.
- **Never nest `.mobile-menu` (`position: fixed`) inside `.site-header`:** `backdrop-filter` creates a new containing block for `position: fixed` descendants and traps the menu inside the `4.75rem` header box.
- `#mobile-menu` is rendered as a **sibling** of `<header>` inside `src/components/Header.tsx` with `z-index: 49`, `overscroll-behavior: contain`, and `--menu-top` kept synced to `header.getBoundingClientRect().bottom`.
- `.site-header.is-scrolled.is-open` switches back to solid `var(--color-navy)` with `backdrop-filter: none` so header and drawer merge seamlessly.

### Social Icons (Dark vs Light Surfaces)
- Only official profiles are shown: **LinkedIn**, **GitHub**, and **Facebook** (no Discord).
- Brand glyphs live in `src/components/brand-icons.ts` (rendered via `BrandIcon`); instructor portfolio links use Lucide `Globe`.
- Default `.social-link` styles are white-on-navy for `.site-footer`.
- On light surfaces (`.surface-mist`, `.surface-ice` — e.g. Partnerships CTA), `.social-icons .social-link` switches to `--color-white` background, `--line` border, and `--ink` icon color, hovering to `--color-navy` / `--color-bright`.

### Instructor `ProfileCard`
- Circular `5.5rem` photo (`LogoMark` monogram fallback when unset), name, `--color-blue` role/specializations, bio.
- Optional `.profile-links` row renders LinkedIn, GitHub, and Portfolio icons (`2.25rem × 2.25rem`, `radius: 10px`, `--color-ice` fill, `--color-deep` icon) **only** when each URL is populated and passes `isSafeHttpsUrl`.

### Forms & Accessibility (WCAG 2.2 AA Target)
- Every multi-step form uses `Stepper`, grouped `fieldset`/`legend` sections, inline errors linked via `aria-describedby`, explicit unchecked `Consent`, honeypot field, and isolated `localStorage` draft keys (7-day TTL; never store CV files or consent).
- Maintain semantic landmarks (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`), skip-link (`#main`), keyboard navigation, visible focus states, and accessible names on icon-only buttons.
- Do not render hover-only essential actions.

### Open Graph & Brand Assets
- Icons: `public/icon-64.png` (favicon), `public/icon-192.png` (Apple touch + PWA), `public/icon-512.png` (PWA + maskable).
- Dynamic social card: `app/opengraph-image.tsx` (`1200×630` PNG, `#0B2239 → #12456E` gradient with `#4DAAE3` accent, `ONLINE — Learn. Build. Connect.`).
- PWA theme/background color: `#0B2239`.
