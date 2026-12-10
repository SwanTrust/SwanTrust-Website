# SWAN Trust Design & UX Audit (Phase 1)

This audit evaluates the existing design system, every public section, and every admin page against the rules in [UI_ENHANCEMENT_BRIEF.md](UI_ENHANCEMENT_BRIEF.md). Issues are ranked **High**, **Medium**, or **Low** and tagged to the phase responsible for fixing them:

- **Phase 1**: Design system tokens, `motion.ts`, shared UI primitives, `/styleguide`
- **Phase 2**: Public single-page sections, navigation, and public micro-UX
- **Phase 3**: Admin shell, overview, live preview, and editor workflows

---

## 1. Design System & UI Primitives (Phase 1 Target)

| Area                    | Severity   | Issue & Observation                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Target  |
| :---------------------- | :--------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------ |
| Colour Tokens           | **High**   | `--color-ink-muted`, `--color-leaf-ink`, and `--color-sky-ink` are static hex values in `src/styles/tokens.css`, whereas `src/app/providers.tsx` only overrides `--color-ink`, `--color-navy`, `--color-leaf`, `--color-sky`, `--color-mist`, `--color-paper`, and `--color-line`. Changing theme colours in Admin leaves taglines, links, subtitles, and tags stuck on the default palette. Derive secondary inks from the live CSS variables with `color-mix()` (and safe fallbacks). | Phase 1 |
| Surface & Border Tokens | **High**   | Admin alerts (`alertBox`, `quotaBanner`) and semantic tags rely on uncentralised semantic styling and lack consistent hairline elevation steps. Only two shadows (`--shadow-subtle`, `--shadow-popover`) exist, forcing ad-hoc borders/shadows across cards and modals. Establish a restrained 3-step shadow scale (`--shadow-xs`, `--shadow-sm`, `--shadow-md`) and subtle surface hairline tokens.                                                                                    | Phase 1 |
| Typography Scale        | **Medium** | `Fraunces Variable` display headings lack tabular-numeral and optical sizing discipline for stat figures and form counters; `global.css` sets `overflow-wrap: break-word` on headings cleanly, yet body/meta line heights in tables and tight controls need crisp leading/tracking alignment and sub-70ch measure control.                                                                                                                                                              | Phase 1 |
| Motion System           | **Medium** | `src/lib/motion.ts` defines reveal and modal variants but exports no shared interactive hover/press helpers or short/medium/long token mapping for buttons, cards, and row transitions. Some interactive primitives (`Button`, `NavLink`, `Switch`) duplicate ad-hoc CSS transitions or pixel offsets (`translateY(1px)`).                                                                                                                                                              | Phase 1 |
| Focus Rings & States    | **High**   | `global.css` relies on a generic `2px solid var(--color-sky)` outline; dark navy primary buttons and dark header bars lose visual clarity, and disabled states rely mainly on `opacity: 0.55` without nuanced hover suppression. Add crisp two-ring/halo focus-visible styling on inputs and buttons (`--shadow-focus`) with clear hover/press/loading separation.                                                                                                                      | Phase 1 |
| SmartImage & Skeleton   | **Medium** | `SmartImage.tsx` renders blank container background during initial load / IndexedDB async lookup (`isResolving`) before image fade-in completes. Integrating a subtle `Skeleton` fill while `isResolving` or loading eliminates abrupt image pop-in; placeholder styling (`border-radius`, subtle inner frame) can feel more editorial and deliberate.                                                                                                                                  | Phase 1 |
| Switch, Select & Field  | **Medium** | `Form.module.css` uses hardcoded pixel offsets (`2px`, `6px`) in `.switchThumb` and lacks clear validation status icons or animated thumb transitions synchronized with `--duration-fast` and `--ease-editorial`.                                                                                                                                                                                                                                                                       | Phase 1 |
| Carousel & Lightbox     | **Medium** | `Carousel` dots are `12px` visual circles (`--space-3`) with no enlarged `44px` or generous hit target / pill active indicator, and `Lightbox` closes/steps cleanly but hides caption typography at mobile widths without smooth media sizing constraints.                                                                                                                                                                                                                              | Phase 1 |
| `/styleguide` Route     | **Low**    | Currently covers primitives but omits visual documentation of the colour tokens (and derived theme inks), fluid type scale specimens, spacing scale, border radii, hairline borders, shadow scale, and motion presets.                                                                                                                                                                                                                                                                  | Phase 1 |

---

## 2. Public Single-Page Site (Phase 2 Target)

### 2.1 Navbar & Mobile Drawer (`Navbar.tsx`, `MobileNavDrawer.tsx`)

- **High — Header readability over translucent mist band**: Over the Hero top mist wash, brand metadata (`Trust Reg. ...`) and inactive `navLink` contrast can feel muted; transition between transparent and scrolled (`background-color: var(--color-surface)`) lacks backdrop clarity when scrolled partway through the Hero on mobile.
- **Medium — Scroll-spy indicator**: When scrolling rapidly or clicking hash links on intermediate desktop widths (`960px–1100px`), nav links + `brandName` + CTA button can crowd cleanly or truncate `.brandName`. Improve responsive breakpoints and link spacing rhythm.
- **Low — Mobile drawer footer hierarchy**: Drawer footer stacks plain links without clear visual separation from the primary navigation list.

### 2.2 Hero (`Hero.tsx`, `Hero.module.css`, `SwanWingMotif.tsx`)

- **High — Right-column emblem container feels card/template-like**: `.emblemPlate` wraps the trust logo in a white rounded box (`padding: var(--space-8)`, centered `margin-inline: auto`, border-radius `12px`) that resembles a starter feature card rather than a bespoke editorial trust seal / architectural frame.
- **Medium — Decorative SVG motif placement on tablet/mobile**: At `max-width: 900px`, `.motif` (`top: var(--nav-height)`, `opacity: 0.7`) sits right behind the copy/buttons, risking visual noise on narrow screens. Reposition or refine opacity/scale at smaller breakpoints.
- **Medium — Hero-to-ImpactStrip vertical cadence**: Hero vertical padding at `480px` and below can push the primary CTA buttons near or below the initial viewport fold on small devices (`320px–375px`) because `.emblemPlate` and `.scrollCueRow` stack below without tighter vertical spacing.
- **Low — Tag & location alignment**: `.metaRow` wraps `.locationText` below `.Tag` abruptly on `375px` viewports without a consistent baseline/separator.

### 2.3 Impact Strip (`ImpactStrip.tsx`, `ImpactStrip.module.css`)

- **High — Rigid desktop grid assumptions & broken intermediate wrapping**: `.ledger` uses `repeat(auto-fit, minmax(210px, 1fr))` and `.metricCell:nth-child(3)` border overrides at `max-width: 1024px`. If admin adds or removes stats (for example 2 or 4 metrics instead of 3), the 3rd-child rule misaligns borders and wraps orphan cells onto a half-empty row.
- **High — Weak separation between metrics and narrative statement**: `.statementCell` sits inline as an equal column alongside the numbers rather than acting as a weighted editorial anchor beside a ruled tabular metric strip.
- **Medium — Non-aligned figures**: Metric numbers use proportional numerals without `font-variant-numeric: tabular-nums`.

### 2.4 About, Mission & Vision (`About.tsx`, `About.module.css`)

- **Medium — Statement block feels slightly boxed**: `.statementColumn` uses mist background fill with a `2px` navy left rule inside a `12px` rounded container over a `paper` section, creating a subtle boxed-card silhouette against an otherwise editorial section. Consider clean hairline rules, refined typographic hierarchy between Mission and Vision, and stronger typographic breathing room for the pull quote.
- **Medium — Pillars hierarchy**: `.pillarsList` renders plain unspaced borders below `.belief`; visual distinction between introductory prose and the structured pillars can be sharper.
- **Low — Long-text wrapping on narrow mobile**: Ensure multi-paragraph `summary` and `belief` retain sub-70ch measure and steady spacing on `320px`.

### 2.5 Founders & Trustees (`Founders.tsx`, `Founders.module.css`)

- **High — Alternating portrait column scales awkwardly on tablet**: Between `768px` and `960px`, `minmax(240px, 320px)` portrait + pull quote creates tall narrow text columns with cramped credentials metadata. At `<768px`, portrait `max-width` vs full-width feels slightly disconnected from the name header.
- **Medium — Highlights list bullets**: `.highlightBullet` draws custom `6px` circular CSS dots (`border-radius: 50%`, manual `margin-top: 8px`) which can misalign across line-height scales; replace with clean hairline markers or typographic list styling.
- **Low — Pull quote typography**: Dr. Swapna's vision quote uses the same italic/quote treatment style as Testimonials/About, reducing section-by-section individuality.

### 2.6 Services (`Services.tsx`, `Services.module.css`)

- **Medium — Two-column list row hover alignment**: `.item` applies `padding-inline: var(--space-3)` on desktop hover (`background-color: var(--color-surface)` over `mist` background) while resetting `padding-inline: 0` at `<=768px`, causing slight text misalignment relative to the section header edge.
- **Medium — Featured note tag density**: Placing green `Tag` badges inside the service row increases vertical height unevenly across left/right grid columns, making rows in the 2-column hairline grid feel uneven in baseline density.
- **Low — Icon box stiffness**: `.iconFrame` (`40px` square bordered box) looks slightly heavy next to clean editorial hairline rules; subtler icon treatment will reduce visual weight.

### 2.7 Medical Camps (`Camps.tsx`, `Camps.module.css`, `CampStoryModal.tsx`)

- **High — Magic numbers & misalignment in vertical timeline**: `.timelineDot` uses `left: -6px; width: 11px; height: 11px` hardcoded pixels to straddle a `1px` border line, which breaks slightly under subpixel zoom or font scaling.
- **High — Camp detail blocks read like generic bordered cards**: `.detailCard` puts all content inside a white bordered rounded card (`radius-md`), and at narrower tablet widths (`768px–960px`) the right-hand thumbnail column (`minmax(180px, 240px)`) squeezes camp venue + metadata + service tags.
- **Medium — Multiple camp photos inside `CampStoryModal` lack lightbox inspection**: Photos inside the modal render as static thumbnails without click-to-expand gallery viewing.
- **Low — TBA state hierarchy**: Undated camp ("ZPHS Penamanuru") displays `"To be announced"` in two places (`dateText` and `beneficiaries`) with similar visual weight as completed metrics rather than a serene scheduled notice style.

### 2.8 Community Outreach (`Outreach.tsx`, `Outreach.module.css`)

- **Medium — Partner rows read like thin mini-cards on two columns**: `.partnerList` renders 8 equal two-column underlined items; longer partner names (`Siddhartha Educational Institutions` / `Polytechnic college walkers' association`) push location labels onto wrapped lines unevenly.
- **Low — Sticky / editorial tier label placement**: `.tierHeading` occupies a fixed `200px–280px` left column with large horizontal whitespace beneath on tall partner groups.

### 2.9 Testimonials (`Testimonials.tsx`, `Testimonials.module.css`)

- **Medium — Vertical padding double-border density**: `.quotePanel` sits inside a `mist` section while adding top and bottom full-width hairline borders inside `Carousel.viewport`, plus `Carousel.controls` below; on `320px–480px`, `var(--text-2xl)` quote copy + oversized quotation marks creates a tall block.
- **Low — Attribution separation**: `.attribution` places speaker name and camp context side by side with no middle delimiter dot/em-dash on wrap.

### 2.10 Photo Gallery (`Gallery.tsx`, `Gallery.module.css`)

- **High — Editorial layout collapse & empty state contrast**: When empty, `.emptyBox` creates a bordered rounded card containing two more bordered rounded `SmartImage` placeholder cards inside it — nested boxed outlines look templated. When populated, 7/5 col alternation (`tileWide`/`tileStandard`) works well on desktop but stretches `4 / 3` + `3 / 2` unevenly depending on caption length at tablet widths (`900px`).
- **Medium — Category tag & hover affordance**: `.tileBtn` lacks subtle scale/border focus cue cleanly separated from text underline/focus ring on keyboard focus.

### 2.11 Get Involved (`GetInvolved.tsx`, `GetInvolved.module.css`)

- **Medium — Hover contrast on surface**: Section sits on `surface` (`#ffffff`) and `.row:hover` changes to `var(--color-mist)`, which lacks left/right horizontal breathing padding (`padding-inline: 0`), making the hover highlight clip sharply right at the text edge.
- **Low — Online giving note prominence**: Quiet footer note beneath the rows sits very close to the bottom hairline rule of the 3rd row.

### 2.12 Contact & WhatsApp Enquiry (`Contact.tsx`, `WhatsAppEnquiryForm.tsx`, `Contact.module.css`)

- **High — Form panel silhouette**: `.formPanel` wraps the entire form in a stark white rounded card with `padding: var(--space-8)`, matching typical SaaS split hero contact templates. A clean editorial surface treatment with restrained header rule and clearer field rhythm will feel far more authentic.
- **Medium — Pre-fill feedback & character counter usability**: Selecting a "Get Involved" row scrolls to `#contact`, fills `query`, and moves focus to `name` (`setTimeout(250)`), which lacks a subtle inline status banner explaining why the query was pre-filled. Additionally, focus movement `250ms` timeout can race smooth-scrolling on slower devices.
- **Low — Detail item icon alignment**: `.detailIcon` uses `margin-top: 2px` manual pixel tweak instead of line-height aligned flex layout.

### 2.13 Footer, 404 & ErrorBoundary (`Footer.tsx`, `NotFoundPage.tsx`, `ErrorBoundary.tsx`)

- **Medium — `ErrorBoundary.tsx` uses inline `style={{ display: 'grid', gap: 'var(--space-4)' }}` instead of CSS Module classes**, inconsistent with architecture rules.
- **Low — Footer mobile column rhythm**: Under `900px`, the 3-column footer collapses cleanly to 1 column (`topGrid`), though bottom legal bar (`.bottomBar`) and admin link can benefit from clearer spacing separation.

---

## 3. Admin Dashboard (`/admin`, Phase 3 Target)

### 3.1 Passcode Gate (`AdminPasscodeGate.tsx`)

- **Medium — Demo-gate polish**: Gate card uses `--shadow-subtle` over `--color-mist` cleanly, but trust brand mark (`SmartImage` logo) is absent on sign-in, making it feel generic. Lockout error alerts work cleanly via `role="alert"` but would benefit from clearer visual severity state.

### 3.2 Admin Shell, Top Bar, Sidebar & Split Preview (`AdminPage.tsx`, `AdminTopBar.tsx`, `AdminSidebar.tsx`, `AdminPreviewPane.tsx`)

- **High — Split preview sticky offset hardcodes `64px` (`height: calc(100vh - 64px); top: 64px`)**: If `AdminTopBar` wraps onto two lines between `960px` and `1300px` (due to `flex-wrap: wrap` + Preview + Open Site + Discard + Publish + Lock buttons + breadcrumb + badge), the top bar grows taller than `64px` and clips the top of `.previewPane`!
- **High — Preview scroll container renders `<Navbar>` inside `transform: translateZ(0)`**: While `.previewHeader` helps, `.previewScroll` is narrow (`360px–46%`), which forces mobile drawer layout even on desktop split screen without a device-width toggle or compact zoom indicator.
- **Medium — Dirty state visibility**: Sidebar uses an 8px orange dot (`.dirtyDot`) and TopBar shows `"Unsaved draft"` Tag, yet clicking away/switching sections or hitting Discard gives no visual list of _which_ sections changed.
- **Low — Mobile sidebar overlay close button**: Mobile navigation drawer slides over without matching the refined focus-trap polish and backdrop animation of the public `MobileNavDrawer` (already uses `Modal`/`AnimatePresence` or manual ESC listener — verify focus trap completeness on `.mobileSidebar`).

### 3.3 Admin Overview (`AdminOverviewPage.tsx`)

- **Medium — Top summary tiles look like generic metric cards**: Three identical `.statCard` boxes sit above a flat section checklist; missing direct publish CTA shortcut or last-edited sorting clarity.
- **Low — Storage units display**: LocalStorage shows KB (`(localBytes / 1024).toFixed(1) KB`) whereas IndexedDB counts bytes/files separately; a unified storage health meter would read more cleanly.

### 3.4 Shared Editor Blocks (`EditorPage.tsx`, `EditorSection.tsx`, `RepeaterList.tsx`, `ImageField.tsx`, `ColorField.tsx`, `RichTextLite.tsx`, `FormActions.tsx`)

- **High — Drag-and-drop affordability in `RepeaterList.tsx`**: Entire `.repeaterItem` is `draggable`, which makes highlighting/selecting text inside `<TextInput>` or `<TextArea>` inside a repeater row awkward or accidental in some browsers unless dragging is scoped to a dedicated drag handle! Also `RepeaterList` renders without an explicit empty state message when a list has 0 items.
- **Medium — Missing dirty/saved section confirmation**: `EditorPage` sections wrap every form in identical `.sectionCard` white rounded boxes (`24px` padding) with uniform borders; sub-sections and nested repeaters (`CampPhotosEditor`) become box-within-box-within-box.
- **Medium — `ColorField.tsx` only validates contrast against `#FBFCFD` (`paper`)**: Changing `--color-mist` or `--color-navy` (e.g., white text on dark navy button or ink on mist surface) is not reflected in the contrast badge.
- **Low — `ImageField.tsx` lacks clear aspect-ratio hint / preview containment for square logos vs wide photos**.

### 3.5 Editor Pages Inventory Check (15 Admin Routes)

| Page                                  | Severity   | Specific Audit Notes                                                                                                                                                                                                                                                            | Target  |
| :------------------------------------ | :--------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------ |
| `AdminSiteSettingsPage`               | **Medium** | WhatsApp input strips non-digits cleanly and shows test link, but test link sits inside `.row` beside `<TextInput>` causing narrow wrapping on mobile; Footer copyright lives unexpectedly in Site Settings instead of Contact/Footer (or split ambiguously).                   | Phase 3 |
| `AdminThemePage`                      | **Medium** | Preset buttons and custom `ColorField` list are clean, but there is no side-by-side live miniature specimen showing headings, body copy, button, and mist section pairing under selected fonts/colours without opening split preview.                                           | Phase 3 |
| `AdminNavigationPage`                 | **Medium** | Section visibility + order uses manual `ArrowUp`/`ArrowDown` list (`AdminPages.module.css`) separately from `RepeaterList` styling, creating inconsistent list UI. Also allows adding duplicate nav links pointing to hidden sections without warning.                          | Phase 3 |
| `AdminHeroPage`                       | **Low**    | Clean hierarchy; headline/tagline/subheadline split across `hero` and `settings.tagline` cleanly, though noting that `settings.tagline` also affects metadata would clarify shared scope.                                                                                       | Phase 3 |
| `AdminStatsPage`                      | **Medium** | Counter item has both `value` string and `numericValue` number fields (`admin` must keep both in sync or understand which `CountUp` parses), creating redundant input confusion.                                                                                                | Phase 3 |
| `AdminAboutPage`                      | **Low**    | Mission & Vision headings/copy plus Pillars repeater work cleanly; could better mirror public left/right split grouping.                                                                                                                                                        | Phase 3 |
| `AdminFoundersPage`                   | **Medium** | `highlights` are edited inside a comma/newline raw textarea or dynamic input inside each expanded founder repeater — nested complexity creates vertical scroll fatigue when both founders are expanded.                                                                         | Phase 3 |
| `AdminServicesPage`                   | **Low**    | Curated icon picker pills (`.iconOption`) wrap nicely; on mobile they can take lots of vertical space inside each repeater row.                                                                                                                                                 | Phase 3 |
| `AdminCampsPage` & `CampPhotosEditor` | **High**   | Very deep nesting: Section Card -> Camp Repeater -> `CampPhotosEditor` sub-cards + multiple checkboxes/selects/date fields (`dateDisplay` vs `isoDate` vs `status` TBA). Default collapsing items by default or improving accordion density will drastically improve usability. | Phase 3 |
| `AdminOutreachPage`                   | **Low**    | Category filter or quick grouping indicator (Schools/Colleges vs Associations) in repeater bar title would make scanning all 8 partners faster.                                                                                                                                 | Phase 3 |
| `AdminTestimonialsPage`               | **Medium** | Sample warning banner (`alertBox`) is very clear; switching `isSample` uses plain switch without visually muting/highlighting the card header badge strongly.                                                                                                                   | Phase 3 |
| `AdminGalleryPage`                    | **Medium** | Storage meter + missing-alt warning count work well; individual gallery items repeat full `ImageField` + multiple metadata fields expanded by default, creating very long pages after bulk uploads.                                                                             | Phase 3 |
| `AdminGetInvolvedPage`                | **Low**    | Clean 3-row repeater; prefill textarea could note live effect on `#contact` enquiry flow.                                                                                                                                                                                       | Phase 3 |
| `AdminContactSeoPage`                 | **Low**    | Combines Contact section copy, Form copy, Footer copy, and SEO/Open Graph cleanly into distinct `EditorSection` panels.                                                                                                                                                         | Phase 3 |
| `AdminMediaPage`                      | **Medium** | IndexedDB asset cards repeat `Copy key` and `Delete` actions; missing usage indicator showing which camps/gallery items currently reference an `idb:` key before deleting it.                                                                                                   | Phase 3 |
| `AdminDataToolsPage`                  | **Medium** | Snapshot list, JSON import summary preview, export toggle, reset confirm modal, and local passcode change work well; snapshot timestamps and import diff summary deserve clearer tabular formatting.                                                                            | Phase 3 |

---

## Summary of High-Priority Items for Phase 2 (Public Site Focus)

1. **Impact Strip responsive & dynamic layout**: Replace brittle `:nth-child(3)` border logic and equal-column grid with an adaptive architectural metric ledger that scales gracefully for any number of stats and gives the non-numeric relief statement distinct structural hierarchy.
2. **Hero visual polish & mobile above-the-fold balance**: Replace the boxy generic `.emblemPlate` card with a signature editorial frame, refine `SwanWingMotif` placement at `<900px`, and tighten mobile vertical spacing (`320px–480px`) so the headline, tagline, and primary CTAs sit comfortably above the fold.
3. **Medical Camps timeline alignment & responsive layout**: Eliminate pixel magic numbers on `.timelineDot`, improve tablet (`768px–960px`) grid balance, refine card-like wrappers, and add click-to-lightbox support on camp photos inside `CampStoryModal`.
4. **Founders portrait & quote hierarchy**: Smooth out tablet/mobile portrait scaling, fix custom bullet alignment across font sizes, and refine section rhythm.
5. **Gallery empty & grid states + Contact form panel**: Remove nested double-box placeholders in `Gallery`, refine hover/focus parity in `GetInvolved` and `Services`, soften the boxy `Contact` `.formPanel`, and refine `Navbar` translucency and scroll-spy legibility over the Hero band.
6. **Code hygiene in ErrorBoundary**: Move inline styles in `ErrorBoundary.tsx` into a proper CSS Module aligned with design tokens.
