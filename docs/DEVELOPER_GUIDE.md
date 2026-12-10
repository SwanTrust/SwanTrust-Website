# SWAN Trust Developer Guide

This guide covers the branching, deployment, rollback, and GitHub key workflow for `SwanTrust/SwanTrust-Website`.

## Golden Rules

- **Never edit `content/site.json` or `public/uploads/` by hand** in `main` or `feature/...` branches. All content and uploaded media are managed exclusively through `/#/admin`.
- **Never push directly to `live`.** Only the admin console's Publish, Restore, and Republish actions move `live`.
- `npm run build` automatically runs `npm run validate:content`, which fails if `content/site.json` violates the schema, contains `idb:` references, or points to missing files in `public/uploads/full/` or `public/uploads/thumb/`.

## Branch Roles

- `main`: Developer code only.
- `feature/...`: Developer work branches.
- `publish/YYYY-MM-DD-HHmm-<short id>`: Created automatically from `live` on each admin Publish or Republish, merged with `main`, and verified by Vercel. Up to 20 newest branches are kept (the branch `live` points to is never deleted).
- `live`: Production branch tracked by Vercel (`https://swantrust.vercel.app`).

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
4. **Ship to production**: Open `/#/admin/history` (**Version History**), verify the latest `main` commit shown under **Republish Latest Code**, and click **Republish latest code**. This creates a `publish/...` branch from `live`, merges `main`, waits for Vercel's build check, and fast-forwards `live`.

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
   - **Deployments**: **Read-only** (needed to read preview URLs and production deployment status).
   - **Metadata**: Read-only (included automatically).
7. Generate the token (`github_pat_...`), deliver it securely to the admin, and if the `SwanTrust` organisation requires token approval, approve it in **Organisation Settings -> Personal access tokens -> Pending requests**.

## Revoking / Deleting a Key (Lost Device or Key Rotation)

1. Go to GitHub **Settings -> Developer settings -> Personal access tokens -> Fine-grained tokens** (or **Organisation Settings -> Personal access tokens -> Active tokens** for org-owned/approved tokens).
2. Locate the token by its device label and click **Delete** / **Revoke**.
3. The device can no longer talk to GitHub; any subsequent admin action returns a plain-English expired/revoked message until a new key is saved via **Replace key**.
