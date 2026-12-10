# SWAN Public Health Awareness and Research Trust

Front-end-only public website and browser-based admin workspace for **SWAN Public Health Awareness and Research Trust** (Registration No. 123/2026), Patamata Lanka, Vijayawada - 520010, Andhra Pradesh, India.

## Features

- **Public Single-Page Site (`/#/`)**
  - Sticky scroll-spy navbar with animated active underline and accessible mobile drawer.
  - Asymmetric editorial hero with trust seal, registration tag, and animated three-arc swan-wing SVG motif.
  - Impact ledger with animated `CountUp` figures and non-numeric relief statement.
  - About, Mission, Vision, and alternating Founder/Trustee biography rows.
  - Core Services (two-column hairline list), Medical Camps vertical timeline (newest-first, `"To be announced"` handling, multi-photo story modal), Community Outreach (two-tier typographic layout), Testimonials carousel (internal `isSample` flag hidden publicly), Field Gallery with Lightbox, and Get Involved prefill actions.
  - Split Contact section with Google Maps search link (no iframe embeds), `tel:` link, and accessible WhatsApp enquiry form (`https://wa.me/...` with Indian mobile normalization, honeypot, live character counter, focus-to-error, and popup-blocked fallback).
- **Client-Side Admin Workspace (`/#/admin`)**
  - Lazy-loaded separate bundle (`AdminPage` chunk) behind a convenience passcode gate.
  - Draft and Publish workflow with `beforeunload` guard, per-section unsaved indicators, debounced split live preview, and up to 10 published snapshots.
  - Full editors for all 15 site/content/theme/navigation/media/data areas, including bulk gallery upload with client-side image compression and WCAG contrast checks.

## Tech Choices

- **React 18 + Vite + TypeScript (strict)**: Fast builds, strict type safety, and code-splitting.
- **React Router (`HashRouter`)**: Client-side routing without requiring server rewrite rules on static hosts.
- **Zustand + Zod**: Lightweight state store with runtime schema validation, legacy migration, and safe fallback to defaults.
- **IndexedDB (`idb-keyval`)**: Stores compressed uploaded images locally without hitting `localStorage` quota limits.
- **Framer Motion + Lucide React + `@fontsource-variable`**: Restrained editorial transitions (`prefers-reduced-motion` aware), crisp line icons, and self-hosted variable fonts (no external network requests).
- **Vitest + `axe-core` + Testing Library**: Automated unit tests and DOM accessibility verification.

## Design System & Consistency Guide

All tokens, motion presets, and primitives live in [src/styles/tokens.css](src/styles/tokens.css), [src/lib/motion.ts](src/lib/motion.ts), and `src/components/ui/`, and can be inspected interactively at `/#/styleguide` during development (`npm run dev`).

- **Theme-Driven Colours (`tokens.css` & `AppProviders`)**
  - Editable base CSS variables: `--color-ink`, `--color-navy`, `--color-leaf`, `--color-sky`, `--color-mist`, `--color-paper`, and `--color-line`.
  - Contrast-safe derived tokens (`--color-ink-muted`, `--color-ink-subtle`, `--color-leaf-ink`, `--color-sky-ink`, `--color-navy-hover`, `--color-surface-subtle`, `--color-line-subtle`, `--color-line-strong`) are computed via `color-mix()` so updates in **Admin -> Theme & Fonts** propagate uniformly across the site while preserving WCAG AA contrast.
- **Typography & Spacing**
  - Self-hosted variable fonts: **Fraunces Variable** (`--font-display`, with optical sizing) for headings and **Public Sans Variable** (`--font-body`) for body copy (optional bundled alternatives: Lora Variable and Inter Variable).
  - Fluid type scale (`--text-xs` through `--text-3xl`) using `clamp()`, body line-length cap (`--measure: 66ch`), `4/8px` spacing scale (`--space-1` through `--space-24`), strictly two border radii (`--radius-sm: 4px`, `--radius-md: 12px`), hairline dividers (`--border-thin: 1px`), and a restrained 3-step elevation scale (`--shadow-xs`, `--shadow-sm`, `--shadow-md`).
- **Motion (`src/lib/motion.ts`)**
  - Single easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`) with `short` (`180ms`), `medium` (`420ms`), and `long` (`580ms`) durations, `14px` reveal travel (`--reveal-distance`), and `useEditorialMotion()` helpers (`revealVariants`, `staggerVariants`, `interactiveProps`) that automatically honor `prefers-reduced-motion`.
- **Keeping New Sections Consistent**
  - Always wrap public bands in `<Section>` + `<Container>` with alternating `surface` tones (`paper`, `mist`, `surface`) and `borderBottom` dividers, read all copy/media from `useResolvedSiteContent()`, render every image via `<SmartImage>` (preserving aspect ratios and neutral placeholders), never hardcode colours or fonts outside CSS custom properties, and run `npm run check:emoji`, `npm run lint`, `npm test`, and `npm run build` before finishing.

## Scripts

- `npm run dev` — Start the Vite development server.
- `npm run build` — Run strict TypeScript type-checking (`tsc --noEmit`) and build production assets to `dist/`.
- `npm run preview` — Serve the production `dist/` build locally for verification.
- `npm test` — Run all Vitest unit and `axe-core` accessibility tests (`vitest run`).
- `npm run lint` — Run ESLint across the codebase.
- `npm run format` — Format files with Prettier.
- `npm run format:check` — Verify Prettier formatting without modifying files.
- `npm run check:emoji` — Scan `src/` and `docs/` and fail if any emoji is detected.

## Folder Map

```text
docs/
  PROJECT_BRIEF.md          Word-for-word project brief and design constraints
public/
  images/
    Trust Logo.jpeg         Existing Trust emblem
    brand/                  Brand and hero image slot (see README.txt)
    founders/               Founder portraits (see README.txt)
    camps/                  Medical camp photographs (see README.txt)
    gallery/                Community and relief gallery (see README.txt)
scripts/
  check-emoji.mjs           Automated check enforcing the no-emoji rule
src/
  app/                      ErrorBoundary, AppProviders (theme, SEO, fonts), HashRouter
  components/ui/            Reusable design-system primitives (Button, Modal, Lightbox, SmartImage, forms, etc.)
  content/                  TypeScript schema, seeded defaults, and Zod validation/migration
  features/
    site/                   Public website sections and page composition
    admin/                  Admin passcode gate, shell layout, live preview, and 15 content editors
    styleguide/             Dev-only /#/styleguide primitive showcase
  lib/                      Storage, IndexedDB image compression, WhatsApp helpers, repeater helpers, motion
  store/                    Zustand content, preview context, and enquiry prefill stores
  styles/                   CSS tokens (tokens.css) and global base rules (global.css)
```

## Adding Images to `public/images/`

Every image renders through `<SmartImage>`, which preserves aspect ratio and shows a neutral placeholder if a file is missing. To populate static photography, place files in `public/images/` using the expected paths below (or upload directly through `/#/admin`):

- `public/images/Trust Logo.jpeg` (already present) or `public/images/brand/trust-logo.jpeg`
- `public/images/brand/hero-community.jpg`
- `public/images/founders/dr-swapna-sri-boppana.jpg`
- `public/images/founders/mr-boppana-nageswara-rao.jpg`
- `public/images/gallery/kodanda ramalayam.jpeg` (already present)
- `public/images/gallery/manthena village.jpeg` (already present)
- `public/images/gallery/zphs penamaluru.jpeg` (already present)
- `public/images/gallery/flood relief.webp` (already present)
- `public/images/gallery/school hygine.webp` (already present)
- `public/images/gallery/hydration.webp` (already present)
- `public/images/gallery/winter (1).webp` (already present)

## Admin Passcode & Security Notice

- The default demo passcode is set via `VITE_ADMIN_PASSCODE` in `.env` (see `.env.example`, defaulting to `swan2026`).
- Passcodes are hashed with Web Crypto SHA-256 and checked client-side. Successful login stores a 4-hour session in `sessionStorage`, and 5 failed attempts trigger a 5-minute lockout in `localStorage`.
- To change the passcode at runtime, open **Admin -> Data Tools & Security -> Change Admin Passcode** (stored as a SHA-256 hash in `localStorage`, with a reset option back to the `.env` default).
- **Honest security note:** Because this project runs 100% in the browser with no backend server, the passcode gate is a convenience measure for a front-end-only demo and is not real server-side authentication.

## How Admin Edits Are Stored

- **Published site data**: `localStorage` key `swan.content.v1`, overlaid onto `src/content/defaults.ts` and validated with Zod on load.
- **Unpublished draft**: `localStorage` key `swan.draft.v1` (autosaved as you edit; preserved across refreshes until published or discarded).
- **Published snapshots**: `localStorage` key `swan.snapshots.v1` (last 10 published versions with timestamps for one-click restore into draft).
- **Uploaded images**: IndexedDB store `swan-trust-media` (`images`), compressed client-side up to 1600px (WebP at 0.82 quality with JPEG fallback) and referenced as `idb:<id>`.

## Backup and Restore

1. Open **Admin -> Data Tools & Security**.
2. Click **Download JSON backup** (enable **Include uploaded IndexedDB images as embedded data** to make the backup fully portable across browsers/devices).
3. To restore on another browser or device, click **Import JSON backup**, review the validated summary modal, confirm import into draft, and click **Publish changes**.

## Deployment Notes

This project uses `HashRouter` (`/#/`, `/#/admin`) and `base: './'` in `vite.config.ts`, so built assets work from both root domains and subpath folders without server-side URL rewrites.

- **Netlify**
  - Build command: `npm run build`
  - Publish directory: `dist`
  - Optional: add `VITE_ADMIN_PASSCODE` in Site Environment Variables before building.
- **Vercel**
  - Framework preset: `Vite`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Optional: configure `VITE_ADMIN_PASSCODE` in Project Settings -> Environment Variables.
- **GitHub Pages**
  - Build `dist/` (`npm run build`) and deploy the `dist/` folder to your `gh-pages` branch (or GitHub Actions Pages workflow).
  - Because `HashRouter` and `base: './'` are configured, `/images/...` paths and `/#/admin` routes resolve properly even under `https://<username>.github.io/<repo-name>/`.
