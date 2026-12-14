# SWAN Trust Admin Guide

This guide explains how to update the SWAN Trust website from `/#/admin` without touching any code.

## 1. Setting Up This Device (First Time Only)

When you open `/#/admin` on a new browser or laptop, you will see **Set up this device for publishing**:

1. **Key label**: Give this device a name, such as `Admin laptop`.
2. **GitHub key**: Paste the fine-grained GitHub key (`github_pat_...`) given to you by the developer.
3. **PIN (6 digits)** and **Confirm PIN**: Choose a 6-digit number you will remember.
4. Click **Test key and save device**.

Your GitHub key is encrypted with your PIN and saved only on this device **for the website address you are currently visiting** (for example `swantrust.vercel.app` vs `swantrust.workers.dev` or a custom domain). If you open `/#/admin` on a new website address, you must set up the device key and PIN again on that new address.

Note: If your site uses **Cloudflare Workers**, your GitHub key must also include the **Checks: Read-only** permission (the developer sets this up when creating the key).

## 2. Unlocking and Locking

- When you visit `/#/admin` again, enter your **6-digit PIN** and click **Unlock workspace**.
- After **5 wrong PIN attempts**, unlocking is blocked for **5 minutes**.
- The console **locks automatically** after 30 minutes of inactivity or when you close the browser tab.
- You can click **Lock** in the top bar at any time when stepping away.

## 3. Editing and Previewing

- Use the left sidebar to edit text, medical camps, gallery photos, theme colours, or contact details.
- Your edits autosave in your browser as a **draft** — visitors do not see them yet.
- Click **Preview** in the top bar to see how your draft looks side-by-side before publishing.
- If someone else published changes to the live website while you had an older draft open, you will see a banner: **The live website has changed since you started this draft**. Choose **Keep my draft** or **Load live content**.

## 4. Publishing Changes to the Live Website

1. Click **Publish changes** in the top bar (or on Overview).
2. Optionally type a short **What changed?** note (for example, `Added July camp photos`).
3. Click **Start Publish** and watch the progress steps:
   - **Preparing**: Checks all text and images.
   - **Saving to GitHub**: Uploads new photos and saves your content to a temporary publish copy.
   - **Testing the build**: Waits for the selected host (Vercel or Cloudflare Workers) to build and check the site.
   - **Making it live**: Updates the live website once the test build passes.
   - **Live**: Shows a **View website** button to see your live changes.

Editing is paused while a publish is running. If you accidentally refresh the page during **Testing the build**, unlock again with your PIN and it will resume checking the same publish.

## 5. What "Publish Failed" Means

If **Publish failed** appears:

- **The live website did NOT change.** Visitors still see the previous working website.
- **Your draft is safe.** None of your edits were lost.
- Click **View Vercel build log** or **View Cloudflare build log** (if shown), or contact the developer so they can inspect the temporary publish copy.

## 6. Version History and Restore

Open **Version History** in the sidebar to see past publishes that passed testing:

- **Live now** marks the version visitors currently see.
- **Code updated** marks publishes that also brought in new developer features or fixes.
- Click **Preview** to open an older version's preview link.
- Click **Restore** to bring back an older version:
  - Restoring brings back **the code AND content from that time**.
  - Anything published after it is no longer live, but stays saved in Version History so you can switch back later.

## 7. Data Tools

Open **Data Tools** in the sidebar to:

- **Download JSON backup**: Saves both your current draft and the live content (with optional uploaded images) to a file on your computer.
- **Import JSON backup**: Loads a saved backup file into your **draft only** (it never goes live until you click **Publish changes**).
- **Reset draft to live content**: Discards unpublished local changes and reloads what is currently live.

## 8. Managing Your PIN and Key (Publishing Access)

Open **Publishing Access** in the sidebar:

- **Change PIN**: Enter your current 6-digit PIN and a new 6-digit PIN twice to re-encrypt your saved key.
- **Forgot PIN**: Click **Remove key from this device** (also available on the PIN unlock screen), then set up the device again with your GitHub key and a new PIN.
- **Lost or stolen device**: Contact the developer immediately and ask them to delete that device's GitHub key in GitHub.
- **Key expiring soon**: A warning banner appears 14 days before your key expires. Ask the developer for a new key, then click **Replace key** in Publishing Access.
- **Choosing or switching hosting provider**: Under **Publishing Settings**, turn on **Advanced** only if the developer instructs you, select **Vercel** or **Cloudflare Workers** as the **Hosting provider**, check the live URL, and click **Save settings on this device** (or **Reset to defaults** to return to Vercel).
