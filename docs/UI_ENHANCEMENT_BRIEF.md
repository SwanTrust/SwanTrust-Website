Goal: make the site look carefully designed by a senior UI/UX designer and built by an experienced frontend team. Prioritise quality, consistency, usability and maintainability over flashy effects.

STRICTLY AVOID
- AI-generated or template-looking design, generic landing-page layouts, vibe-coded layouts
- Heavy gradients, glows, glassmorphism, neumorphism, blurred colour blobs
- Rounded cards everywhere; repeated identical card grids
- Random decorative elements, generic illustrations, unnecessary icons
- Emojis anywhere (UI, content, code, comments, commits). npm run check:emoji must pass.
- Animation overload or movement without purpose
- Stock photos of people presented as the trust's own work. Only real trust photos, or the existing SmartImage placeholders until real photos are added.

MUST PRESERVE (do not break, remove, or replace with static or dummy data)
- Every piece of public content must still come from the content store and stay editable in the admin dashboard
- Admin dashboard: all editors, draft/publish, preview, version history or snapshots, import/export, reset, login
- Publish system and api/ functions (if present)
- WhatsApp enquiry form: validation, message format, wa.me redirect, popup fallback, prefill from Get Involved
- Theme editor: colours and fonts must keep working through CSS variables. Never hardcode a colour or font that the theme editor controls.
- sectionOrder and section visibility, SmartImage placeholders, routes (including /admin), reduced-motion support, existing tests

ENGINEERING RULES
- Clean React architecture, reusable components, CSS Modules plus design tokens, no duplicated styles
- No new dependencies unless clearly justified in the summary
- Responsive from 320px to 1920px, semantic HTML, keyboard accessible, WCAG AA contrast
- Lint, typecheck, tests and build must pass at the end of every phase
