// @vitest-environment jsdom
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PUBLISHING_CONFIG,
  getActiveLiveSiteUrl,
  validatePublishingConfig,
  type PublishingConfig,
} from '@/config/publishing';
import { PUBLISHED_SITE_CONTENT } from '@/content/published';
import type { SiteContent } from '@/content/schema';
import {
  createGitHubClient,
  type GitHubCheckRun,
  type GitHubClient,
  type GitHubCommitDetail,
} from './githubApi';
import { GitHubApiError } from './githubErrors';
import type { StoredImageRecord } from './imageDb';
import { resolveImageSrc } from './images';
import { preparePendingMediaUploads } from './publishMedia';
import {
  clearActivePublishState,
  fetchPublishHistory,
  loadActivePublishState,
  republishLatestCode,
  restorePublishedVersion,
  resumePendingPublish,
  runPublishWorkflow,
  type PublishProgressUpdate,
} from './publishingEngine';

function makeMockClient(overrides: Partial<GitHubClient> = {}): GitHubClient {
  return {
    testRepoAccess: vi.fn().mockResolvedValue({
      fullName: 'SwanTrust/SwanTrust-Website',
      defaultBranch: 'main',
      canPush: true,
      expiresAt: null,
    }),
    testCheckRunsAccess: vi.fn().mockResolvedValue(undefined),
    getBranchRef: vi.fn().mockImplementation((branch: string) =>
      Promise.resolve({
        ref: `refs/heads/${branch}`,
        branchName: branch,
        sha: branch === 'live' ? 'sha-live-1' : 'sha-main-1',
      }),
    ),
    getRepoCommit: vi.fn().mockImplementation((refOrSha: string): Promise<GitHubCommitDetail> =>
      Promise.resolve({
        sha: refOrSha,
        treeSha: `tree-${refOrSha}`,
        parents: ['sha-parent-0'],
        message: 'Commit message',
        date: '2026-12-10T12:00:00Z',
      }),
    ),
    listCommits: vi.fn().mockResolvedValue([
      {
        sha: 'sha-commit-new',
        treeSha: 'tree-new',
        parents: ['sha-merge-1'],
        message: 'Publish: Update hero (2026-12-10 12:00 UTC)',
        date: '2026-12-10T12:00:00Z',
      },
      {
        sha: 'sha-merge-1',
        treeSha: 'tree-merge',
        parents: ['sha-live-1', 'sha-main-1'],
        message: 'Merge main into publish/...',
        date: '2026-12-10T11:59:00Z',
      },
    ]),
    createBranch: vi.fn().mockImplementation((branchName: string, fromSha: string) =>
      Promise.resolve({
        ref: `refs/heads/${branchName}`,
        branchName,
        sha: fromSha,
      }),
    ),
    deleteBranch: vi.fn().mockResolvedValue(undefined),
    mergeBranch: vi.fn().mockResolvedValue({ merged: true, sha: 'sha-merge-1' }),
    createBlob: vi.fn().mockImplementation(() =>
      Promise.resolve({ sha: `blob-${Math.random().toString(36).slice(2, 7)}` }),
    ),
    createTree: vi.fn().mockResolvedValue({ sha: 'tree-new-1' }),
    createCommit: vi.fn().mockResolvedValue({ sha: 'sha-commit-new' }),
    updateBranchRef: vi.fn().mockResolvedValue(undefined),
    getFileText: vi.fn().mockResolvedValue(JSON.stringify(PUBLISHED_SITE_CONTENT)),
    getCommitStatus: vi.fn().mockResolvedValue({
      state: 'success',
      statuses: [
        {
          context: 'Vercel',
          state: 'success',
          targetUrl: 'https://vercel.com/swantrust/build-123',
          description: 'Deployment has completed',
        },
      ],
    }),
    getCheckRuns: vi.fn().mockResolvedValue([]),
    getDeploymentsForCommit: vi.fn().mockResolvedValue([
      { id: 101, environment: 'Preview', sha: 'sha-commit-new', ref: 'publish/test' },
      { id: 102, environment: 'Production', sha: 'sha-commit-new', ref: 'live' },
    ]),
    getDeploymentStatuses: vi.fn().mockResolvedValue([
      {
        state: 'success',
        targetUrl: 'https://vercel.com/swantrust/build-123',
        environmentUrl: 'https://swantrust-preview.vercel.app',
        logUrl: 'https://vercel.com/swantrust/build-123',
        description: 'Ready',
      },
    ]),
    listMatchingBranches: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

describe('Image path resolution & idb: -> upl: rewrite', () => {
  it('resolves upl:, idb:, and /images/ paths accurately', () => {
    expect(resolveImageSrc('upl:img-123.webp', 'full')).toBe('/uploads/full/img-123.webp');
    expect(resolveImageSrc('upl:img-123.webp', 'thumb')).toBe('/uploads/thumb/img-123.webp');
    expect(resolveImageSrc('idb:img-123', 'full')).toBe('');
    expect(resolveImageSrc('/images/Trust Logo.jpeg', 'full')).toBe('/images/Trust Logo.jpeg');
  });

  it('collects idb: assets, prepares full+thumb files, and rewrites content keys to upl:', async () => {
    const draft: SiteContent = {
      ...PUBLISHED_SITE_CONTENT,
      hero: {
        ...PUBLISHED_SITE_CONTENT.hero,
        image: { src: 'idb:hero-99', alt: 'Hero community photo' },
      },
    };

    const fakeRecord: StoredImageRecord = {
      id: 'hero-99',
      blob: new Blob(['full-bytes'], { type: 'image/webp' }),
      mimeType: 'image/webp',
      width: 1200,
      height: 900,
      bytes: 10,
      thumbBlob: new Blob(['thumb-bytes'], { type: 'image/webp' }),
      thumbMimeType: 'image/webp',
      thumbWidth: 600,
      thumbHeight: 450,
      thumbBytes: 11,
      originalName: 'hero.webp',
      createdAt: '2026-12-10T10:00:00Z',
    };

    const plan = await preparePendingMediaUploads(draft, (id) =>
      Promise.resolve(id === 'hero-99' ? fakeRecord : undefined),
    );

    expect(plan.files).toHaveLength(1);
    expect(plan.files[0]?.fullRepoPath).toBe('public/uploads/full/hero-99.webp');
    expect(plan.files[0]?.thumbRepoPath).toBe('public/uploads/thumb/hero-99.webp');
    expect(plan.rewrittenContent.hero.image.src).toBe('upl:hero-99.webp');
  });
});

describe('validate-content script', () => {
  it('validates content/site.json, rejects idb: references, and checks public/uploads files', async () => {
    const validatorModule = await import('../../scripts/validate-content.mjs');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'swan-validate-'));

    try {
      const ok = validatorModule.validateSiteContentData(PUBLISHED_SITE_CONTENT, tmpDir);
      expect(ok.valid).toBe(true);

      const withIdb: SiteContent = {
        ...PUBLISHED_SITE_CONTENT,
        hero: {
          ...PUBLISHED_SITE_CONTENT.hero,
          image: { src: 'idb:local-only', alt: 'Unpublished' },
        },
      };
      const badIdb = validatorModule.validateSiteContentData(withIdb, tmpDir);
      expect(badIdb.valid).toBe(false);
      expect(badIdb.errors[0]).toContain('idb:local-only');

      const withUpl: SiteContent = {
        ...PUBLISHED_SITE_CONTENT,
        hero: {
          ...PUBLISHED_SITE_CONTENT.hero,
          image: { src: 'upl:camp-1.webp', alt: 'Camp' },
        },
      };
      const missingFiles = validatorModule.validateSiteContentData(withUpl, tmpDir);
      expect(missingFiles.valid).toBe(false);
      expect(missingFiles.errors).toHaveLength(2);

      fs.mkdirSync(path.join(tmpDir, 'public', 'uploads', 'full'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'public', 'uploads', 'thumb'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'public', 'uploads', 'full', 'camp-1.webp'), 'ok');
      fs.writeFileSync(path.join(tmpDir, 'public', 'uploads', 'thumb', 'camp-1.webp'), 'ok');

      const withFiles = validatorModule.validateSiteContentData(withUpl, tmpDir);
      expect(withFiles.valid).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('Publishing engine (mocked GitHub API)', () => {
  beforeEach(() => {
    clearActivePublishState();
    window.localStorage.clear();
  });

  afterEach(() => {
    clearActivePublishState();
    window.localStorage.clear();
  });

  it('publishes end-to-end (pass): merges main, uploads media, rewrites upl:, polls Vercel, fast-forwards live, cleans old branches', async () => {
    const oldBranches = Array.from({ length: 22 }, (_, i) => ({
      ref: `refs/heads/publish/2026-11-${String(22 - i).padStart(2, '0')}-1000-aa00`,
      branchName: `publish/2026-11-${String(22 - i).padStart(2, '0')}-1000-aa00`,
      sha: i === 21 ? 'sha-commit-new' : `sha-old-${String(i)}`,
    }));

    const client = makeMockClient({
      listMatchingBranches: vi.fn().mockResolvedValue(oldBranches),
    });

    const draft: SiteContent = {
      ...PUBLISHED_SITE_CONTENT,
      hero: {
        ...PUBLISHED_SITE_CONTENT.hero,
        headline: 'Updated Live Headline',
        image: { src: 'idb:pic-7', alt: 'Uploaded hero' },
      },
    };

    const fakeRecord: StoredImageRecord = {
      id: 'pic-7',
      blob: new Blob(['full'], { type: 'image/webp' }),
      mimeType: 'image/webp',
      width: 800,
      height: 600,
      bytes: 4,
      thumbBlob: new Blob(['thumb'], { type: 'image/webp' }),
      thumbMimeType: 'image/webp',
      thumbWidth: 400,
      thumbHeight: 300,
      thumbBytes: 5,
      originalName: 'pic.webp',
      createdAt: '2026-12-10T10:00:00Z',
    };

    const stages: PublishProgressUpdate[] = [];
    const outcome = await runPublishWorkflow({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      draft,
      note: 'Updated hero photo',
      onProgress: (u) => stages.push(u),
      deps: {
        sleep: () => Promise.resolve(),
        now: () => new Date('2026-12-10T14:30:00Z'),
        randomId: () => 'ab12',
        loadImage: () => Promise.resolve(fakeRecord),
      },
    });

    expect(outcome.ok).toBe(true);
    expect(outcome.publishedContent?.hero.image.src).toBe('upl:pic-7.webp');
    expect(stages.some((s) => s.stage === 'live')).toBe(true);
    expect(client.mergeBranch).toHaveBeenCalledWith(
      'publish/2026-12-10-1430-ab12',
      'main',
      expect.any(String),
    );
    expect(client.updateBranchRef).toHaveBeenCalledWith('live', 'sha-commit-new', false);
    // Oldest branch shares sha-commit-new so only the 21st branch is deleted, never the live sha
    expect(client.deleteBranch).toHaveBeenCalledTimes(1);
    expect(loadActivePublishState()).toBeNull();
  });

  it('handles Vercel build failure without modifying live and keeps branch + log link', async () => {
    const client = makeMockClient({
      getCommitStatus: vi.fn().mockResolvedValue({
        state: 'failure',
        statuses: [
          {
            context: 'Vercel',
            state: 'failure',
            targetUrl: 'https://vercel.com/swantrust/failed-log',
            description: 'Build failed',
          },
        ],
      }),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      note: 'Broken test',
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(false);
    expect(outcome.errorMessage).toContain('Publish failed. The website has not changed.');
    expect(outcome.logUrl).toBe('https://vercel.com/swantrust/failed-log');
    expect(client.updateBranchRef).not.toHaveBeenCalledWith('live', expect.anything(), expect.anything());
    expect(client.deleteBranch).not.toHaveBeenCalled();
  });

  it('handles Vercel build timeout without touching live', async () => {
    let clock = 1_000_000;
    const client = makeMockClient({
      getCommitStatus: vi.fn().mockResolvedValue({
        state: 'pending',
        statuses: [{ context: 'Vercel', state: 'pending', targetUrl: null, description: 'Building' }],
      }),
      getDeploymentsForCommit: vi.fn().mockResolvedValue([]),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: { ...DEFAULT_PUBLISHING_CONFIG, buildTimeoutMinutes: 1, statusPollSeconds: 2 },
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: {
        now: () => {
          clock += 40_000;
          return new Date(clock);
        },
        sleep: () => Promise.resolve(),
      },
    });

    expect(outcome.ok).toBe(false);
    expect(outcome.errorMessage).toContain('Publish failed. The website has not changed.');
    expect(client.updateBranchRef).not.toHaveBeenCalledWith('live', expect.anything(), expect.anything());
  });

  it('deletes publish branch and returns developer message on merge conflict', async () => {
    const client = makeMockClient({
      mergeBranch: vi
        .fn()
        .mockRejectedValue(
          new GitHubApiError(
            'merge-conflict',
            'Could not combine the latest code. Please contact the developer.',
            { status: 409 },
          ),
        ),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: {
        sleep: () => Promise.resolve(),
        now: () => new Date('2026-12-10T14:30:00Z'),
        randomId: () => 'cf99',
      },
    });

    expect(outcome.ok).toBe(false);
    expect(outcome.errorMessage).toBe('Could not combine the latest code. Please contact the developer.');
    expect(client.deleteBranch).toHaveBeenCalledWith('publish/2026-12-10-1430-cf99');
  });

  it('stops cleanly if live moved while the build was testing', async () => {
    let liveCall = 0;
    const client = makeMockClient({
      getBranchRef: vi.fn().mockImplementation((branch: string) => {
        if (branch === 'live') {
          liveCall += 1;
          return Promise.resolve({
            ref: 'refs/heads/live',
            branchName: 'live',
            sha: liveCall === 1 ? 'sha-live-1' : 'sha-live-someone-else',
          });
        }
        return Promise.resolve({ ref: 'refs/heads/main', branchName: 'main', sha: 'sha-main-1' });
      }),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(false);
    expect(outcome.errorMessage).toContain('Someone else published');
    expect(client.updateBranchRef).not.toHaveBeenCalledWith('live', expect.anything(), expect.anything());
  });

  it('resumes checking an active publish after page refresh', async () => {
    const client = makeMockClient();
    const outcome = await resumePendingPublish({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      active: {
        publishBranch: 'publish/2026-12-10-1400-aa11',
        commitSha: 'sha-commit-new',
        baseLiveSha: 'sha-live-1',
        note: 'Resumed update',
        startedAt: new Date().toISOString(),
        rewrittenContent: PUBLISHED_SITE_CONTENT,
        kind: 'publish',
      },
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(true);
    expect(client.updateBranchRef).toHaveBeenCalledWith('live', 'sha-commit-new', false);
  });

  it('lists version history with code updated & Live now tags, restores with force update, and republishes latest code', async () => {
    const client = makeMockClient({
      listMatchingBranches: vi.fn().mockResolvedValue([
        {
          ref: 'refs/heads/publish/2026-12-10-1200-b1b2',
          branchName: 'publish/2026-12-10-1200-b1b2',
          sha: 'sha-live-1',
        },
      ]),
    });

    const history = await fetchPublishHistory(client, DEFAULT_PUBLISHING_CONFIG);
    expect(history).toHaveLength(1);
    expect(history[0]?.isLive).toBe(true);
    expect(history[0]?.codeUpdated).toBe(true);
    expect(history[0]?.previewUrl).toBe('https://swantrust-preview.vercel.app');

    const restored = await restorePublishedVersion({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      targetSha: 'sha-old-version',
      branchName: 'publish/2026-11-01-1000-old1',
      note: 'Old stable release',
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });
    expect(restored.ok).toBe(true);
    expect(client.updateBranchRef).toHaveBeenCalledWith('live', 'sha-old-version', true);

    const republished = await republishLatestCode({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });
    expect(republished.ok).toBe(true);
    expect(client.updateBranchRef).toHaveBeenCalledWith('live', 'sha-merge-1', false);
  });
});

function makeCloudflareCheckRun(overrides: Partial<GitHubCheckRun> = {}): GitHubCheckRun {
  return {
    id: 501,
    name: 'Cloudflare Pages',
    status: 'completed',
    conclusion: 'success',
    detailsUrl: 'https://dash.cloudflare.com/swantrust/pages/build-501',
    htmlUrl: 'https://github.com/SwanTrust/SwanTrust-Website/runs/501',
    appSlug: 'cloudflare-pages',
    appName: 'Cloudflare Pages',
    output: {
      title: 'Cloudflare Pages deployment',
      summary: 'Deployment ready: [Visit Preview](https://abc123.swantrust.pages.dev)',
      text: null,
    },
    ...overrides,
  };
}

const CLOUDFLARE_CONFIG: PublishingConfig = {
  ...DEFAULT_PUBLISHING_CONFIG,
  host: 'cloudflare',
  liveSiteUrl: DEFAULT_PUBLISHING_CONFIG.liveSiteUrls.cloudflare,
};

describe('Cloudflare Pages publishing, config, and host isolation', () => {
  beforeEach(() => {
    clearActivePublishState();
    window.localStorage.clear();
  });

  afterEach(() => {
    clearActivePublishState();
    window.localStorage.clear();
  });

  it('defaults host to vercel and resolves per-host liveSiteUrls', () => {
    expect(DEFAULT_PUBLISHING_CONFIG.host).toBe('vercel');
    expect(getActiveLiveSiteUrl(DEFAULT_PUBLISHING_CONFIG)).toBe('https://swantrust.vercel.app');

    const cfValidated = validatePublishingConfig({ host: 'cloudflare' });
    expect(cfValidated.valid).toBe(true);
    expect(getActiveLiveSiteUrl(cfValidated.normalized)).toBe('https://swantrust.workers.dev');
  });

  it('checks Checks: Read-only permission when host is cloudflare and skips it for vercel', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.endsWith('/repos/SwanTrust/SwanTrust-Website')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              full_name: 'SwanTrust/SwanTrust-Website',
              default_branch: 'main',
              permissions: { push: true },
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes('/check-runs')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ message: 'Resource not accessible by personal access token' }),
            { status: 403 },
          ),
        );
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });

    const vercelClient = createGitHubClient(
      'github_pat_test',
      DEFAULT_PUBLISHING_CONFIG,
      fetchMock,
    );
    await expect(vercelClient.testRepoAccess()).resolves.toMatchObject({ canPush: true });

    const cfClient = createGitHubClient(
      'github_pat_test',
      CLOUDFLARE_CONFIG,
      fetchMock,
    );
    await expect(cfClient.testRepoAccess()).rejects.toThrow(/Checks: Read-only/i);
  });

  it('Cloudflare pass + live wait: waits for queued -> in_progress -> completed, skips deployments, shows Cloudflare URL', async () => {
    const getCheckRuns = vi
      .fn()
      .mockResolvedValueOnce([
        makeCloudflareCheckRun({ id: 501, status: 'queued', conclusion: null }),
      ])
      .mockResolvedValueOnce([
        makeCloudflareCheckRun({ id: 501, status: 'in_progress', conclusion: null }),
      ])
      .mockResolvedValueOnce([
        makeCloudflareCheckRun({ id: 501, status: 'completed', conclusion: 'success' }),
      ])
      // Live commit check run after fast-forwarding live branch
      .mockResolvedValueOnce([
        makeCloudflareCheckRun({ id: 502, status: 'in_progress', conclusion: null }),
      ])
      .mockResolvedValueOnce([
        makeCloudflareCheckRun({ id: 502, status: 'completed', conclusion: 'success' }),
      ]);

    const client = makeMockClient({ getCheckRuns });
    const stages: PublishProgressUpdate[] = [];

    const outcome = await runPublishWorkflow({
      client,
      config: CLOUDFLARE_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      note: 'Cloudflare test',
      onProgress: (u) => stages.push(u),
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(true);
    expect(outcome.previewUrl).toBe('https://abc123.swantrust.pages.dev');
    expect(client.getDeploymentsForCommit).not.toHaveBeenCalled();
    expect(client.getCommitStatus).not.toHaveBeenCalled();
    expect(client.updateBranchRef).toHaveBeenCalledWith('live', 'sha-commit-new', false);
    const liveEvent = stages.find((s) => s.stage === 'live');
    expect(liveEvent?.liveSiteUrl).toBe('https://swantrust.workers.dev');
  });

  it('Cloudflare fail (failure, cancelled, timed_out) does not move live and uses details_url as logUrl', async () => {
    for (const conclusion of ['failure', 'cancelled', 'timed_out'] as const) {
      const client = makeMockClient({
        getCheckRuns: vi.fn().mockResolvedValue([
          makeCloudflareCheckRun({
            status: 'completed',
            conclusion,
            detailsUrl: `https://dash.cloudflare.com/log-${conclusion}`,
          }),
        ]),
      });

      const outcome = await runPublishWorkflow({
        client,
        config: CLOUDFLARE_CONFIG,
        draft: PUBLISHED_SITE_CONTENT,
        onProgress: () => undefined,
        deps: { sleep: () => Promise.resolve() },
      });

      expect(outcome.ok).toBe(false);
      expect(outcome.errorMessage).toContain('Publish failed. The website has not changed.');
      expect(outcome.logUrl).toBe(`https://dash.cloudflare.com/log-${conclusion}`);
      expect(client.updateBranchRef).not.toHaveBeenCalledWith(
        'live',
        expect.anything(),
        expect.anything(),
      );
    }
  });

  it('Cloudflare timeout while queued does not touch live', async () => {
    let clock = 2_000_000;
    const client = makeMockClient({
      getCheckRuns: vi.fn().mockResolvedValue([
        makeCloudflareCheckRun({ status: 'queued', conclusion: null }),
      ]),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: { ...CLOUDFLARE_CONFIG, buildTimeoutMinutes: 1, statusPollSeconds: 2 },
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: {
        now: () => {
          clock += 40_000;
          return new Date(clock);
        },
        sleep: () => Promise.resolve(),
      },
    });

    expect(outcome.ok).toBe(false);
    expect(outcome.errorMessage).toContain('Publish failed. The website has not changed.');
    expect(client.updateBranchRef).not.toHaveBeenCalledWith(
      'live',
      expect.anything(),
      expect.anything(),
    );
  });

  it('host isolation: with host vercel, a failing Cloudflare check run is ignored and publish passes', async () => {
    const client = makeMockClient({
      getCheckRuns: vi.fn().mockResolvedValue([
        makeCloudflareCheckRun({
          status: 'completed',
          conclusion: 'failure',
          detailsUrl: 'https://dash.cloudflare.com/broken',
        }),
      ]),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(true);
    expect(outcome.previewUrl).toBe('https://swantrust-preview.vercel.app');
    expect(client.getCheckRuns).not.toHaveBeenCalled();
  });

  it('host isolation: with host cloudflare, a failing Vercel status & deployment are ignored and publish passes', async () => {
    const client = makeMockClient({
      getCommitStatus: vi.fn().mockResolvedValue({
        state: 'failure',
        statuses: [
          {
            context: 'Vercel',
            state: 'failure',
            targetUrl: 'https://vercel.com/broken',
            description: 'Failed',
          },
        ],
      }),
      getDeploymentStatuses: vi.fn().mockResolvedValue([
        {
          state: 'failure',
          targetUrl: 'https://vercel.com/broken',
          environmentUrl: null,
          logUrl: 'https://vercel.com/broken',
          description: 'Failed',
        },
      ]),
      getCheckRuns: vi.fn().mockResolvedValue([
        makeCloudflareCheckRun({ status: 'completed', conclusion: 'success' }),
      ]),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: CLOUDFLARE_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(true);
    expect(outcome.previewUrl).toBe('https://abc123.swantrust.pages.dev');
    expect(client.getCommitStatus).not.toHaveBeenCalled();
    expect(client.getDeploymentsForCommit).not.toHaveBeenCalled();
  });

  it('reads Cloudflare preview URL in Version History when host is cloudflare', async () => {
    const client = makeMockClient({
      listMatchingBranches: vi.fn().mockResolvedValue([
        {
          ref: 'refs/heads/publish/2026-12-14-1600-cf01',
          branchName: 'publish/2026-12-14-1600-cf01',
          sha: 'sha-live-1',
        },
      ]),
      getCheckRuns: vi.fn().mockResolvedValue([
        makeCloudflareCheckRun({
          status: 'completed',
          conclusion: 'success',
          output: {
            title: 'Cloudflare Pages',
            summary: 'Preview available at https://cf01.swantrust.pages.dev',
            text: null,
          },
        }),
      ]),
    });

    const history = await fetchPublishHistory(client, CLOUDFLARE_CONFIG);
    expect(history).toHaveLength(1);
    expect(history[0]?.previewUrl).toBe('https://cf01.swantrust.pages.dev');
  });
});

function makeWorkersCheckRun(overrides: Partial<GitHubCheckRun> = {}): GitHubCheckRun {
  return {
    id: 701,
    name: 'Workers Builds: swantrust',
    status: 'completed',
    conclusion: 'success',
    detailsUrl: 'https://dash.cloudflare.com/swantrust/workers/build-701',
    htmlUrl: 'https://github.com/SwanTrust/SwanTrust-Website/runs/701',
    appSlug: 'cloudflare-workers-and-pages',
    appName: 'Cloudflare Workers and Pages',
    output: {
      title: 'Workers Builds',
      summary:
        'Version uploaded.\nPreview URL: https://v701-swantrust.swantrust.workers.dev\nLive URL: https://swantrust.workers.dev',
      text: null,
    },
    ...overrides,
  };
}

describe('Cloudflare Workers Builds check runs', () => {
  beforeEach(() => {
    clearActivePublishState();
    window.localStorage.clear();
  });

  afterEach(() => {
    clearActivePublishState();
    window.localStorage.clear();
  });

  it('passes on Workers Builds check run, extracts Preview URL, and waits for live commit', async () => {
    const getCheckRuns = vi
      .fn()
      .mockResolvedValueOnce([
        makeWorkersCheckRun({ id: 701, status: 'completed', conclusion: 'success' }),
      ])
      .mockResolvedValueOnce([
        makeWorkersCheckRun({ id: 702, status: 'completed', conclusion: 'success' }),
      ]);

    const client = makeMockClient({ getCheckRuns });
    const stages: PublishProgressUpdate[] = [];

    const outcome = await runPublishWorkflow({
      client,
      config: CLOUDFLARE_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      note: 'Workers static deploy',
      onProgress: (u) => stages.push(u),
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(true);
    expect(outcome.previewUrl).toBe('https://v701-swantrust.swantrust.workers.dev');
    expect(client.updateBranchRef).toHaveBeenCalledWith('live', 'sha-commit-new', false);
    expect(stages.find((s) => s.stage === 'live')?.liveSiteUrl).toBe(
      'https://swantrust.workers.dev',
    );
  });

  it('waits while Workers check run is queued -> in_progress and passes when completed', async () => {
    const getCheckRuns = vi
      .fn()
      .mockResolvedValueOnce([
        makeWorkersCheckRun({
          id: 701,
          appSlug: null,
          appName: null,
          name: 'Workers Builds: swantrust',
          status: 'queued',
          conclusion: null,
        }),
      ])
      .mockResolvedValueOnce([
        makeWorkersCheckRun({
          id: 701,
          appSlug: null,
          appName: null,
          name: 'Workers Builds: swantrust',
          status: 'in_progress',
          conclusion: null,
        }),
      ])
      .mockResolvedValueOnce([
        makeWorkersCheckRun({
          id: 701,
          appSlug: null,
          appName: null,
          name: 'Workers Builds: swantrust',
          status: 'completed',
          conclusion: 'success',
        }),
      ])
      .mockResolvedValueOnce([
        makeWorkersCheckRun({ id: 702, status: 'completed', conclusion: 'success' }),
      ]);

    const client = makeMockClient({ getCheckRuns });
    const outcome = await runPublishWorkflow({
      client,
      config: CLOUDFLARE_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(true);
    expect(outcome.previewUrl).toBe('https://v701-swantrust.swantrust.workers.dev');
  });

  it('fails on Workers check run failure without touching live and returns details_url', async () => {
    const client = makeMockClient({
      getCheckRuns: vi.fn().mockResolvedValue([
        makeWorkersCheckRun({
          status: 'completed',
          conclusion: 'failure',
          detailsUrl: 'https://dash.cloudflare.com/swantrust/workers/failed-701',
        }),
      ]),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: CLOUDFLARE_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(false);
    expect(outcome.errorMessage).toContain('Publish failed. The website has not changed.');
    expect(outcome.logUrl).toBe('https://dash.cloudflare.com/swantrust/workers/failed-701');
    expect(client.updateBranchRef).not.toHaveBeenCalledWith(
      'live',
      expect.anything(),
      expect.anything(),
    );
  });

  it('ignores failing Workers check run when host is vercel', async () => {
    const client = makeMockClient({
      getCheckRuns: vi.fn().mockResolvedValue([
        makeWorkersCheckRun({
          status: 'completed',
          conclusion: 'failure',
          detailsUrl: 'https://dash.cloudflare.com/swantrust/workers/failed-701',
        }),
      ]),
    });

    const outcome = await runPublishWorkflow({
      client,
      config: DEFAULT_PUBLISHING_CONFIG,
      draft: PUBLISHED_SITE_CONTENT,
      onProgress: () => undefined,
      deps: { sleep: () => Promise.resolve() },
    });

    expect(outcome.ok).toBe(true);
    expect(outcome.previewUrl).toBe('https://swantrust-preview.vercel.app');
    expect(client.getCheckRuns).not.toHaveBeenCalled();
  });
});
