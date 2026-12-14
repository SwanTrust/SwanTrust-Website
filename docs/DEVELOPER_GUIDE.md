# SWAN Trust Developer Guide

This guide covers the branching, deployment, rollback, and GitHub key workflow for `SwanTrust/SwanTrust-Website`.

## Golden Rules

- **Never edit `content/site.json` or `public/uploads/` by hand** in `main` or `feature/...` branches. All content and uploaded media are managed exclusively through `/#/admin`.
- **Never push directly to `live`.** Only the admin console's Publish, Restore, and Republish actions move `live`.
- `npm run build` automatically runs `npm run validate:content`, which fails if `content/site.json` violates the schema, contains `idb:` references, or points to missing files in `public/uploads/full/` or `public/uploads/thumb/`.

## Branch Roles

- `main`: Developer code only.
- `feature/...`: Developer work branches.
- `publish/YYYY-MM-DD-HHmm-<short id>`: Created automatically from `live` on each admin Publish or Republish, merged with `main`, and verified by the selected host (Vercel or Cloudflare Workers). Up to 20 newest branches are kept (the branch `live` points to is never deleted).
- `live`: Production branch tracked by Vercel (`https://swantrust.vercel.app`) and/or Cloudflare Workers (`https://swantrust.workers.dev`).

## Standard Code Workflow

1. **Before starting new code work**: Merge `live` into `main` so `main` has the latest `content/site.json` and `public/uploads/` files:
   ```bash
   git checkout main
   git pull origin main
   git pull origin live
   git merge origin/live
   git push origin main
   ```
2. **Build on a feature branch**:
   ```bash
   git checkout -b feature/my-change
   ```
   Test locally with:
   ```bash
   npm run check:emoji
   npm run validate:content
   npm run lint
   npm test
   npm run build
   ```
   Push the `feature/...` branch and verify the automatic Vercel Preview deployment.
3. **Merge into `main`**: Merge the tested `feature/...` branch into `main` (via PR or local merge).
4. **Ship to production**: Open `/#/admin/history` (**Version History**), verify the latest `main` commit shown under **Republish Latest Code**, and click **Republish latest code**. This creates a `publish/...` branch from `live`, merges `main`, waits for the selected host's build check, and fast-forwards `live`.

## Hosting Setup & Choosing Vercel vs Cloudflare Workers

- **Default host**: `src/config/publishing.ts` defaults to `host: 'vercel'` (`https://swantrust.vercel.app`).
- **Choosing a host**:
  - **Code default**: Change `host` in `src/config/publishing.ts` to `'vercel'` or `'cloudflare'` (and set `DEFAULT_LIVE_SITE_URLS` if a custom domain is used), then ship through `main` -> **Republish latest code**.
  - **Per-device override**: Open `/#/admin/publishing` (**Publishing Access**) -> turn on **Advanced** -> select **Vercel** or **Cloudflare Workers** -> verify the **Vercel live website URL** / **Cloudflare live website URL** -> **Save settings on this device** (or **Reset to defaults**).
- **Host isolation**: Only the selected host decides whether a build passes or fails. When `host` is `'vercel'`, Cloudflare check runs are ignored; when `host` is `'cloudflare'`, Vercel commit statuses and deployments are ignored.

### Cloudflare Workers (Static Assets) Setup

The repository includes `wrangler.jsonc` configured for static assets (`name: "swantrust"`, `assets.directory: "./dist"`, `assets.not_found_handling: "single-page-application"`), ready for a future Worker backend (`main` entry file + `run_worker_first` for `/api/*`).

1. In Cloudflare Dashboard -> **Workers & Pages -> Create -> Workers -> Import a repository**, connect **`SwanTrust/SwanTrust-Website`**.
2. Configure Workers Builds settings:
   - **Production branch**: `live`
   - **Preview builds (non-production branches)**: Enabled (so `publish/...` and `feature/...` branches build automatically)
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
   - **Non-production branch deploy command**: `npx wrangler versions upload`
   - **Environment variables (Production & Preview)**: `NODE_VERSION` = `22`
3. Note that Cloudflare Workers Builds runs one build at a time (queued builds wait within `buildTimeoutMinutes`, default 10 minutes) and reports results via GitHub Check Runs (`GET /repos/{owner}/{repo}/commits/{sha}/check-runs`), not GitHub Deployments.
4. **New website address reminder**: Encrypted GitHub keys are stored in browser IndexedDB per origin. When opening `/#/admin` on a new Cloudflare `.workers.dev` or custom domain URL for the first time, the admin must set up the device key and PIN again on that address.

### Stopping Cloudflare Workers

1. Switch `host` back to `'vercel'` in `src/config/publishing.ts` (and/or click **Reset to defaults** in Publishing Access -> Advanced on admin devices).
2. In the Cloudflare Dashboard, delete the Worker or disconnect its GitHub repository integration.

## Undoing a Code Change

You have two options depending on whether you want to revert content too:

1. **Undo both code and content** (quick rollback to an exact point in time):
   - Open `/#/admin/history`, find the earlier passing publish, and click **Restore**.
   - This moves `live` back to that commit (restoring both code and content from that publish).
2. **Undo only a code change while keeping current live content**:
   - Revert the offending commit in `main` (`git revert <sha>` on `main` and push).
   - Open `/#/admin/history` and click **Republish latest code**.
   - This combines the reverted code in `main` with the current `content/site.json` on `live`.

## Creating a Fine-Grained GitHub Key for a New Admin Device

1. Sign in to GitHub as an owner/admin of the `SwanTrust` organisation and go to **Settings -> Developer settings -> Personal access tokens -> Fine-grained tokens -> Generate new token**.
2. **Token name**: Label clearly by device (for example, `SWAN Admin Laptop - 2026`).
3. **Resource owner**: Select **`SwanTrust`**.
4. **Expiration**: Choose an expiry (for example, 90 days or 1 year). The admin console warns 14 days before expiry.
5. **Repository access**: Select **Only select repositories** -> **`SwanTrust-Website`**.
6. **Repository permissions**:
   - **Contents**: **Read and write** (needed to create branches, commit `content/site.json` and `public/uploads/`, merge `main`, and update `live`).
   - **Commit statuses**: **Read-only** (needed to wait for Vercel commit status checks).
   - **Deployments**: **Read-only** (needed to read Vercel preview URLs and production deployment status).
   - **Checks**: **Read-only** (required when using **Cloudflare Workers** so the browser can read Cloudflare check runs and preview URLs).
   - **Metadata**: Read-only (included automatically).
7. Generate the token (`github_pat_...`), deliver it securely to the admin, and if the `SwanTrust` organisation requires token approval, approve it in **Organisation Settings -> Personal access tokens -> Pending requests**.

## Revoking / Deleting a Key (Lost Device or Key Rotation)

1. Go to GitHub **Settings -> Developer settings -> Personal access tokens -> Fine-grained tokens** (or **Organisation Settings -> Personal access tokens -> Active tokens** for org-owned/approved tokens).
2. Locate the token by its device label and click **Delete** / **Revoke**.
3. The device can no longer talk to GitHub; any subsequent admin action returns a plain-English expired/revoked message until a new key is saved via **Replace key**.
