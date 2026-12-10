# SWAN Public Health Awareness and Research Trust

Public website and browser-based admin publishing workspace for **SWAN Public Health Awareness and Research Trust** (Registration No. 123/2026), Patamata Lanka, Vijayawada - 520010, Andhra Pradesh, India.

Live website: [https://swantrust.vercel.app](https://swantrust.vercel.app)

## How Publishing Works (100% Frontend)

There is no backend server, no `api/` folder, and no database. Everything runs in the browser using GitHub and Vercel:

1. **Public site (`/#/`)**: Reads `content/site.json` and `public/uploads/` that are built into the site at deploy time. Every visitor sees the exact same website in every browser.
2. **Admin workspace (`/#/admin`)**: Unlocks with a 6-digit PIN that decrypts a fine-grained GitHub key stored in the admin device's IndexedDB (`AES-GCM` + `PBKDF2` SHA-256, 310,000 iterations).
3. **Drafts & uploads**: Edits stay autosaved locally in the admin browser (`localStorage`), and newly uploaded photos are compressed client-side (under 2 MB, full + thumbnail, EXIF-corrected, metadata stripped) in IndexedDB as `idb:<id>`.
4. **Publish**: When the admin clicks **Publish changes**:
   - The browser creates a `publish/YYYY-MM-DD-HHmm-<short id>` branch from `live`.
   - It merges the latest `main` code into that branch.
   - It uploads new `idb:` images (full + thumb) into `public/uploads/full/` and `public/uploads/thumb/`, rewrites keys to `upl:<id>.<ext>`, and commits `content/site.json`.
   - Vercel automatically builds the `publish/...` branch and runs `npm run validate:content`.
   - Only after the Vercel build passes (and `live` has not moved) does the browser fast-forward `live` to that commit, making the update live for all visitors.

## Branch Roles

- `main`: Developer code only. Never edit `content/site.json` or `public/uploads/` by hand here.
- `feature/...`: Developer work branches tested with Vercel preview builds before merging into `main`.
- `publish/YYYY-MM-DD-HHmm-<short id>`: Automatic per-publish branch created by the admin console and tested by Vercel.
- `live`: Production branch that visitors see on Vercel. Only updated by Publish, Restore, or Republish in `/#/admin`.

## Go-Live Steps (One-Time Setup)

1. Ensure the `live` branch exists on GitHub (`SwanTrust/SwanTrust-Website`), created from `main`.
2. In **Vercel -> Project Settings -> Environments / Git -> Production Branch**, set the Production Branch to `live`.
3. In **Vercel -> Project Settings -> Git**, confirm **Commit Status** and **deployment_status Events** are enabled, and **Require Verified Commits** is off.
4. Create a fine-grained GitHub personal access token for the admin's device (see [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md)).
5. Open `https://swantrust.vercel.app/#/admin`, enter the key label, GitHub key, and a 6-digit PIN to set up the device.

## Scripts

- `npm run dev` — Start the Vite development server.
- `npm run validate:content` — Validate `content/site.json` against the Zod schema and verify all `upl:` / `/uploads/` files exist in `public/uploads/`.
- `npm run build` — Run `npm run validate:content && tsc --noEmit && vite build`.
- `npm run preview` — Serve the production `dist/` build locally.
- `npm test` — Run all Vitest unit, publishing, vault, and `axe-core` accessibility tests.
- `npm run lint` — Run ESLint across the codebase.
- `npm run format` / `npm run format:check` — Format or check files with Prettier.
- `npm run check:emoji` — Scan `src/` and `docs/` and fail if any emoji is detected.

## Folder Map

```text
content/
  site.json                 Published website content read at build time
docs/
  ADMIN_GUIDE.md            Plain-English guide for the trust admin
  DEVELOPER_GUIDE.md        Developer workflow, rollback, and GitHub key guide
  PROJECT_BRIEF.md          Project brief and constraints
public/
  images/                   Static trust assets (logo, gallery)
  uploads/full/             Published full-size images uploaded via Admin
  uploads/thumb/            Published thumbnail images uploaded via Admin
scripts/
  check-emoji.mjs           No-emoji enforcement check
  validate-content.mjs      Build-time schema + uploads check for content/site.json
src/
  config/publishing.ts      Repo, branch, timeout, and auto-lock defaults
  content/                  TypeScript schema, defaults, Zod migration, published loader
  features/admin/           Device setup, PIN unlock, 15 editors, Publish, History, Publishing Access
  features/site/            Public single-page website sections
  lib/                      GitHub API client, publishing engine, image pipeline, storage, WhatsApp
  store/                    Zustand content and enquiry stores
```

## Guides

- Trust Admin Guide: [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md)
- Developer Guide: [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md)
