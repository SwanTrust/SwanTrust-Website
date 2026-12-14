import {
  getActiveLiveSiteUrl,
  recordLastSuccessfulPublish,
  type PublishingConfig,
  type PublishingHost,
} from '@/config/publishing';
import type { SiteContent } from '@/content/schema';
import { parseAndMigrateContent, siteContentSchema } from '@/content/zodSchema';
import {
  utf8ToBase64,
  type GitHubCheckRun,
  type GitHubClient,
  type GitHubDeploymentStatus,
} from './githubApi';
import { GitHubApiError, toPlainEnglishGitHubError } from './githubErrors';
import type { StoredImageRecord } from './imageDb';
import { blobToBase64, preparePendingMediaUploads } from './publishMedia';

export type PublishStage =
  | 'preparing'
  | 'saving'
  | 'testing'
  | 'making-live'
  | 'live'
  | 'failed';

export interface PublishProgressUpdate {
  stage: PublishStage;
  message: string;
  imageProgress?: { done: number; total: number };
  previewUrl?: string;
  logUrl?: string;
  commitSha?: string;
  branchName?: string;
  liveSiteUrl?: string;
}

export interface ActivePublishState {
  publishBranch: string;
  commitSha: string;
  baseLiveSha: string;
  note: string;
  startedAt: string;
  rewrittenContent: SiteContent;
  kind: 'publish' | 'republish';
}

export interface PublishRunOutcome {
  ok: boolean;
  publishedContent?: SiteContent;
  commitSha?: string;
  branchName?: string;
  previewUrl?: string;
  logUrl?: string;
  errorMessage?: string;
}

export interface PublishHistoryEntry {
  branchName: string;
  commitSha: string;
  shortSha: string;
  publishedAt: string;
  note: string;
  codeUpdated: boolean;
  isLive: boolean;
  previewUrl: string | null;
}

export interface PublishingDeps {
  sleep?: (ms: number) => Promise<void>;
  now?: () => Date;
  randomId?: () => string;
  loadImage?: (id: string) => Promise<StoredImageRecord | undefined>;
}

const ACTIVE_PUBLISH_STORAGE_KEY = 'swan.activePublish.v1';

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const defaultRandomId = () => Math.random().toString(36).slice(2, 6).padEnd(4, '0').slice(0, 4);

export function formatPublishBranchName(
  prefix: string,
  date: Date = new Date(),
  shortId: string = defaultRandomId(),
): string {
  const yyyy = String(date.getUTCFullYear());
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  const cleanPrefix = prefix.endsWith('/') ? prefix : `${prefix}/`;
  const cleanId = shortId.toLowerCase().replace(/[^a-z0-9]/g, '') || '0000';
  return `${cleanPrefix}${yyyy}-${mm}-${dd}-${hh}${min}-${cleanId}`;
}

export function saveActivePublishState(state: ActivePublishState): void {
  try {
    window.localStorage.setItem(ACTIVE_PUBLISH_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors.
  }
}

export function loadActivePublishState(): ActivePublishState | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_PUBLISH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActivePublishState>;
    if (
      typeof parsed.publishBranch === 'string' &&
      typeof parsed.commitSha === 'string' &&
      typeof parsed.baseLiveSha === 'string' &&
      parsed.rewrittenContent
    ) {
      return {
        publishBranch: parsed.publishBranch,
        commitSha: parsed.commitSha,
        baseLiveSha: parsed.baseLiveSha,
        note: typeof parsed.note === 'string' ? parsed.note : '',
        startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : new Date().toISOString(),
        rewrittenContent: parsed.rewrittenContent,
        kind: parsed.kind === 'republish' ? 'republish' : 'publish',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearActivePublishState(): void {
  try {
    window.localStorage.removeItem(ACTIVE_PUBLISH_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function hostDisplayName(host: PublishingHost): string {
  return host === 'cloudflare' ? 'Cloudflare Workers' : 'Vercel';
}

function isCloudflareCheckRun(run: GitHubCheckRun): boolean {
  const slug = (run.appSlug ?? '').toLowerCase();
  const appName = (run.appName ?? '').toLowerCase();
  const name = run.name.toLowerCase();
  return (
    slug.includes('cloudflare') ||
    slug.includes('workers-builds') ||
    appName.includes('cloudflare') ||
    appName.includes('workers builds') ||
    name.includes('cloudflare') ||
    name.includes('workers builds')
  );
}

function isFailedCloudflareConclusion(conclusion: GitHubCheckRun['conclusion']): boolean {
  return (
    conclusion === 'failure' ||
    conclusion === 'cancelled' ||
    conclusion === 'timed_out' ||
    conclusion === 'action_required' ||
    conclusion === 'stale'
  );
}

export function extractCloudflarePreviewUrl(run: GitHubCheckRun): string | undefined {
  const textParts = [run.output?.summary, run.output?.text, run.output?.title]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .join('\n');

  if (!textParts) return undefined;

  const isPreviewCandidate = (url: string): boolean => {
    try {
      const host = new URL(url).hostname.toLowerCase();
      if (
        host === 'dash.cloudflare.com' ||
        host === 'developers.cloudflare.com' ||
        host === 'workers.cloudflare.com' ||
        host === 'github.com'
      ) {
        return false;
      }
      return url !== run.detailsUrl && url !== run.htmlUrl;
    } catch {
      return false;
    }
  };

  // Prefer URLs on lines mentioning preview/version first (common in Workers Builds output).
  const lines = textParts.split(/\r?\n/);
  for (const line of lines) {
    if (!/preview|version/i.test(line)) continue;
    const lineUrls = line.match(/https?:\/\/[^\s)>\]]+/g);
    if (!lineUrls) continue;
    const matched = lineUrls
      .map((raw) => raw.replace(/[.,;:]+$/, ''))
      .find((url) => isPreviewCandidate(url));
    if (matched) {
      return matched;
    }
  }

  const matches = textParts.match(/https?:\/\/[^\s)>\]]+/g);
  if (!matches) return undefined;

  const candidates = matches
    .map((raw) => raw.replace(/[.,;:]+$/, ''))
    .filter((url) => isPreviewCandidate(url));

  const hostedPreview = candidates.find((url) => {
    try {
      const hostname = new URL(url).hostname.toLowerCase();
      return hostname.endsWith('.workers.dev') || hostname.endsWith('.pages.dev');
    } catch {
      return false;
    }
  });

  return hostedPreview ?? candidates[0];
}

function evaluateCloudflareCheckRuns(runs: GitHubCheckRun[]): {
  state: 'pending' | 'success' | 'failed';
  previewUrl?: string;
  logUrl?: string;
} {
  const cfRuns = runs.filter(isCloudflareCheckRun).sort((a, b) => b.id - a.id);
  if (cfRuns.length === 0) {
    return { state: 'pending' };
  }

  const failedRun = cfRuns.find(
    (run) => run.status === 'completed' && isFailedCloudflareConclusion(run.conclusion),
  );
  if (failedRun) {
    return {
      state: 'failed',
      logUrl: failedRun.detailsUrl ?? failedRun.htmlUrl ?? undefined,
    };
  }

  const anyPending = cfRuns.some(
    (run) => run.status === 'queued' || run.status === 'in_progress',
  );
  if (anyPending) {
    const activeRun = cfRuns[0];
    return {
      state: 'pending',
      logUrl: activeRun?.detailsUrl ?? activeRun?.htmlUrl ?? undefined,
    };
  }

  const successRun = cfRuns.find(
    (run) => run.status === 'completed' && run.conclusion === 'success',
  );
  if (successRun) {
    return {
      state: 'success',
      previewUrl: extractCloudflarePreviewUrl(successRun),
      logUrl: successRun.detailsUrl ?? successRun.htmlUrl ?? undefined,
    };
  }

  return { state: 'pending' };
}

function pickVercelCommitStatuses(
  statuses: Awaited<ReturnType<GitHubClient['getCommitStatus']>>['statuses'],
) {
  const vercelSpecific = statuses.filter((s) => s.context.toLowerCase().includes('vercel'));
  return vercelSpecific.length > 0 ? vercelSpecific : statuses;
}

function evaluateDeploymentStatus(statuses: GitHubDeploymentStatus[]): GitHubDeploymentStatus | null {
  return statuses[0] ?? null;
}

async function pollBuildResult(params: {
  client: GitHubClient;
  commitSha: string;
  config: PublishingConfig;
  startedAtMs: number;
  environment?: string;
  sleep: (ms: number) => Promise<void>;
}): Promise<{ previewUrl?: string; logUrl?: string }> {
  const { client, commitSha, config, startedAtMs, environment, sleep } = params;
  const timeoutMs = config.buildTimeoutMinutes * 60 * 1000;
  const pollMs = Math.max(1, config.statusPollSeconds) * 1000;

  for (; ;) {
    if (config.host === 'cloudflare') {
      const runs = await client.getCheckRuns(commitSha);
      const cfResult = evaluateCloudflareCheckRuns(runs);

      if (cfResult.state === 'failed') {
        throw new GitHubApiError(
          'build-failed',
          'Publish failed. The website has not changed. Your draft is safe.',
          { logUrl: cfResult.logUrl },
        );
      }

      if (cfResult.state === 'success') {
        return { previewUrl: cfResult.previewUrl, logUrl: cfResult.logUrl };
      }

      if (Date.now() - startedAtMs >= timeoutMs) {
        throw new GitHubApiError(
          'build-timeout',
          'Publish failed. The website has not changed. Your draft is safe.',
          { logUrl: cfResult.logUrl },
        );
      }

      await sleep(pollMs);
      continue;
    }

    const [commitStatus, deployments] = await Promise.all([
      client.getCommitStatus(commitSha),
      client.getDeploymentsForCommit(commitSha, environment),
    ]);

    const relevantStatuses = pickVercelCommitStatuses(commitStatus.statuses);
    const deploymentChecks = await Promise.all(
      deployments.map(async (dep) => {
        const statuses = await client.getDeploymentStatuses(dep.id);
        return { dep, latest: evaluateDeploymentStatus(statuses) };
      }),
    );

    const previewUrl =
      deploymentChecks.find((d) => d.latest?.environmentUrl)?.latest?.environmentUrl ??
      relevantStatuses.find((s) => s.targetUrl)?.targetUrl ??
      undefined;

    const logUrl =
      relevantStatuses.find((s) => s.state === 'failure' || s.state === 'error')?.targetUrl ??
      deploymentChecks.find(
        (d) => d.latest?.state === 'failure' || d.latest?.state === 'error',
      )?.latest?.logUrl ??
      deploymentChecks.find(
        (d) => d.latest?.state === 'failure' || d.latest?.state === 'error',
      )?.latest?.targetUrl ??
      relevantStatuses[0]?.targetUrl ??
      deploymentChecks[0]?.latest?.logUrl ??
      deploymentChecks[0]?.latest?.targetUrl ??
      undefined;

    const anyFailedStatus = relevantStatuses.some(
      (s) => s.state === 'failure' || s.state === 'error',
    );
    const anyFailedDeployment = deploymentChecks.some(
      (d) => d.latest?.state === 'failure' || d.latest?.state === 'error',
    );
    if (anyFailedStatus || anyFailedDeployment) {
      throw new GitHubApiError(
        'build-failed',
        'Publish failed. The website has not changed. Your draft is safe.',
        { logUrl },
      );
    }

    if (environment) {
      const targetDep = deploymentChecks.find(
        (d) => d.dep.environment.toLowerCase() === environment.toLowerCase(),
      );
      if (targetDep?.latest?.state === 'success') {
        return { previewUrl: targetDep.latest.environmentUrl ?? previewUrl, logUrl };
      }
    } else {
      const anyPendingStatus = relevantStatuses.some((s) => s.state === 'pending');
      const anySuccessStatus = relevantStatuses.some((s) => s.state === 'success');
      const anyPendingDep = deploymentChecks.some(
        (d) =>
          d.latest &&
          (d.latest.state === 'pending' ||
            d.latest.state === 'in_progress' ||
            d.latest.state === 'queued'),
      );
      const anySuccessDep = deploymentChecks.some((d) => d.latest?.state === 'success');

      if (
        (anySuccessStatus && !anyPendingStatus && !anyPendingDep) ||
        (anySuccessDep && !anyPendingStatus && !anyPendingDep)
      ) {
        return { previewUrl, logUrl };
      }
    }

    if (Date.now() - startedAtMs >= timeoutMs) {
      throw new GitHubApiError(
        'build-timeout',
        'Publish failed. The website has not changed. Your draft is safe.',
        { logUrl },
      );
    }

    await sleep(pollMs);
  }
}

export async function cleanupOldPublishBranches(
  client: GitHubClient,
  config: PublishingConfig,
  currentLiveSha: string,
): Promise<void> {
  try {
    const branches = await client.listMatchingBranches(config.publishPrefix);
    const sorted = [...branches].sort((a, b) => b.branchName.localeCompare(a.branchName));
    const toRemove = sorted.slice(config.keepPublishBranches);
    for (const branch of toRemove) {
      if (branch.sha === currentLiveSha) {
        continue;
      }
      try {
        await client.deleteBranch(branch.branchName);
      } catch {
        // Never fail a finished publish because of old branch cleanup.
      }
    }
  } catch {
    // Ignore cleanup list failure.
  }
}

async function finishLivePromotion(params: {
  client: GitHubClient;
  config: PublishingConfig;
  publishBranch: string;
  commitSha: string;
  baseLiveSha: string;
  note: string;
  rewrittenContent: SiteContent;
  previewUrl?: string;
  onProgress: (update: PublishProgressUpdate) => void;
  sleep: (ms: number) => Promise<void>;
  now: () => Date;
}): Promise<PublishRunOutcome> {
  const {
    client,
    config,
    publishBranch,
    commitSha,
    baseLiveSha,
    note,
    rewrittenContent,
    previewUrl,
    onProgress,
    sleep,
    now,
  } = params;

  onProgress({
    stage: 'making-live',
    message: 'Making your changes live...',
    commitSha,
    branchName: publishBranch,
    previewUrl,
  });

  const latestLiveRef = await client.getBranchRef(config.liveBranch);
  if (latestLiveRef.sha !== baseLiveSha) {
    clearActivePublishState();
    const message =
      'Someone else published while this build was running. Please reload to load the latest live site before publishing again.';
    onProgress({
      stage: 'failed',
      message,
      commitSha,
      branchName: publishBranch,
      previewUrl,
    });
    return { ok: false, errorMessage: message, commitSha, branchName: publishBranch, previewUrl };
  }

  await client.updateBranchRef(config.liveBranch, commitSha, false);

  try {
    await pollBuildResult({
      client,
      commitSha,
      config,
      startedAtMs: now().getTime(),
      environment: config.host === 'vercel' ? 'Production' : undefined,
      sleep,
    });
  } catch (err) {
    if (err instanceof GitHubApiError && err.code === 'build-failed') {
      clearActivePublishState();
      onProgress({
        stage: 'failed',
        message: err.message,
        logUrl: err.logUrl,
        commitSha,
        branchName: publishBranch,
        previewUrl,
      });
      return {
        ok: false,
        errorMessage: err.message,
        logUrl: err.logUrl,
        commitSha,
        branchName: publishBranch,
      };
    }
    throw err;
  }

  clearActivePublishState();
  recordLastSuccessfulPublish({
    publishedAt: now().toISOString(),
    commitSha,
    branchName: publishBranch,
    note,
  });

  await cleanupOldPublishBranches(client, config, commitSha);

  const liveSiteUrl = getActiveLiveSiteUrl(config);
  onProgress({
    stage: 'live',
    message: 'Your updates are now live.',
    commitSha,
    branchName: publishBranch,
    previewUrl,
    liveSiteUrl,
  });

  return {
    ok: true,
    publishedContent: rewrittenContent,
    commitSha,
    branchName: publishBranch,
    previewUrl,
  };
}

export async function runPublishWorkflow(params: {
  client: GitHubClient;
  config: PublishingConfig;
  draft: SiteContent;
  note?: string;
  onProgress: (update: PublishProgressUpdate) => void;
  deps?: PublishingDeps;
}): Promise<PublishRunOutcome> {
  const { client, config, draft, note = '', onProgress, deps } = params;
  const sleep = deps?.sleep ?? defaultSleep;
  const now = deps?.now ?? (() => new Date());
  const randomId = deps?.randomId ?? defaultRandomId;

  let publishBranch = '';
  let branchCreated = false;
  let commitSha: string | undefined;
  let previewUrl: string | undefined;

  try {
    onProgress({ stage: 'preparing', message: 'Checking your content and images...' });

    const validated = siteContentSchema.safeParse(draft);
    if (!validated.success) {
      const firstIssue = validated.error.issues[0];
      const msg = firstIssue
        ? `Please fix "${firstIssue.path.join('.') || 'content'}": ${firstIssue.message}`
        : 'Draft content is invalid. Please review required fields.';
      onProgress({ stage: 'failed', message: msg });
      return { ok: false, errorMessage: msg };
    }

    const mediaPlan = await preparePendingMediaUploads(validated.data, deps?.loadImage);
    const stampedContent: SiteContent = {
      ...mediaPlan.rewrittenContent,
      updatedAt: now().toISOString(),
    };

    const [liveRef, mainRef] = await Promise.all([
      client.getBranchRef(config.liveBranch),
      client.getBranchRef(config.codeBranch),
    ]);
    const baseLiveSha = liveRef.sha;

    publishBranch = formatPublishBranchName(config.publishPrefix, now(), randomId());
    onProgress({
      stage: 'saving',
      message: `Creating publish copy (${publishBranch})...`,
      branchName: publishBranch,
    });

    await client.createBranch(publishBranch, baseLiveSha);
    branchCreated = true;

    let parentCommitSha = baseLiveSha;
    if (mainRef.sha !== baseLiveSha) {
      onProgress({
        stage: 'saving',
        message: `Combining latest code from ${config.codeBranch}...`,
        branchName: publishBranch,
      });
      try {
        const mergeOutcome = await client.mergeBranch(
          publishBranch,
          config.codeBranch,
          `Merge ${config.codeBranch} into ${publishBranch}`,
        );
        if (mergeOutcome.merged && mergeOutcome.sha) {
          parentCommitSha = mergeOutcome.sha;
        }
      } catch (mergeErr) {
        if (mergeErr instanceof GitHubApiError && mergeErr.code === 'merge-conflict') {
          try {
            await client.deleteBranch(publishBranch);
          } catch {
            // Ignore cleanup failure.
          }
          clearActivePublishState();
          onProgress({ stage: 'failed', message: mergeErr.message });
          return { ok: false, errorMessage: mergeErr.message };
        }
        throw mergeErr;
      }
    }

    const parentCommit = await client.getRepoCommit(parentCommitSha);
    const treeEntries: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];

    const totalImages = mediaPlan.files.length;
    for (let i = 0; i < totalImages; i += 1) {
      const file = mediaPlan.files[i];
      if (!file) continue;
      onProgress({
        stage: 'saving',
        message: `Uploading image ${String(i + 1)} of ${String(totalImages)}...`,
        imageProgress: { done: i, total: totalImages },
        branchName: publishBranch,
      });
      const [fullB64, thumbB64] = await Promise.all([
        blobToBase64(file.fullBlob),
        blobToBase64(file.thumbBlob),
      ]);
      const [fullBlobRes, thumbBlobRes] = await Promise.all([
        client.createBlob(fullB64),
        client.createBlob(thumbB64),
      ]);
      treeEntries.push(
        { path: file.fullRepoPath, mode: '100644', type: 'blob', sha: fullBlobRes.sha },
        { path: file.thumbRepoPath, mode: '100644', type: 'blob', sha: thumbBlobRes.sha },
      );
      onProgress({
        stage: 'saving',
        message: `Uploaded image ${String(i + 1)} of ${String(totalImages)}`,
        imageProgress: { done: i + 1, total: totalImages },
        branchName: publishBranch,
      });
    }

    onProgress({
      stage: 'saving',
      message: 'Saving content/site.json to GitHub...',
      branchName: publishBranch,
    });

    const contentBlob = await client.createBlob(
      utf8ToBase64(`${JSON.stringify(stampedContent, null, 2)}\n`),
    );
    treeEntries.push({
      path: 'content/site.json',
      mode: '100644',
      type: 'blob',
      sha: contentBlob.sha,
    });

    const treeRes = await client.createTree(parentCommit.treeSha, treeEntries);
    const cleanNote = note.trim() || 'Site update';
    const stampLabel = now().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    const commitMsg = `Publish: ${cleanNote} (${stampLabel})`;
    const createdCommit = await client.createCommit(commitMsg, treeRes.sha, [parentCommitSha]);
    commitSha = createdCommit.sha;

    await client.updateBranchRef(publishBranch, commitSha, false);

    saveActivePublishState({
      publishBranch,
      commitSha,
      baseLiveSha,
      note: cleanNote,
      startedAt: now().toISOString(),
      rewrittenContent: stampedContent,
      kind: 'publish',
    });

    onProgress({
      stage: 'testing',
      message: `Testing the build on ${hostDisplayName(config.host)}...`,
      commitSha,
      branchName: publishBranch,
    });

    const buildRes = await pollBuildResult({
      client,
      commitSha,
      config,
      startedAtMs: now().getTime(),
      sleep,
    });
    previewUrl = buildRes.previewUrl;

    return await finishLivePromotion({
      client,
      config,
      publishBranch,
      commitSha,
      baseLiveSha,
      note: cleanNote,
      rewrittenContent: stampedContent,
      previewUrl,
      onProgress,
      sleep,
      now,
    });
  } catch (error) {
    clearActivePublishState();
    const logUrl = error instanceof GitHubApiError ? error.logUrl : undefined;
    const message = toPlainEnglishGitHubError(error);
    if (branchCreated && !commitSha && error instanceof GitHubApiError && error.code === 'merge-conflict') {
      try {
        await client.deleteBranch(publishBranch);
      } catch {
        // Ignore cleanup failure.
      }
    }
    onProgress({
      stage: 'failed',
      message,
      logUrl,
      commitSha,
      branchName: publishBranch || undefined,
      previewUrl,
    });
    return {
      ok: false,
      errorMessage: message,
      logUrl,
      commitSha,
      branchName: publishBranch || undefined,
      previewUrl,
    };
  }
}

export async function resumePendingPublish(params: {
  client: GitHubClient;
  config: PublishingConfig;
  active: ActivePublishState;
  onProgress: (update: PublishProgressUpdate) => void;
  deps?: PublishingDeps;
}): Promise<PublishRunOutcome> {
  const { client, config, active, onProgress, deps } = params;
  const sleep = deps?.sleep ?? defaultSleep;
  const now = deps?.now ?? (() => new Date());

  try {
    onProgress({
      stage: 'testing',
      message: `Resuming build check on ${hostDisplayName(config.host)}...`,
      commitSha: active.commitSha,
      branchName: active.publishBranch,
    });

    const startedMs = new Date(active.startedAt).getTime();
    const buildRes = await pollBuildResult({
      client,
      commitSha: active.commitSha,
      config,
      startedAtMs: Number.isFinite(startedMs) ? startedMs : now().getTime(),
      sleep,
    });

    return await finishLivePromotion({
      client,
      config,
      publishBranch: active.publishBranch,
      commitSha: active.commitSha,
      baseLiveSha: active.baseLiveSha,
      note: active.note,
      rewrittenContent: active.rewrittenContent,
      previewUrl: buildRes.previewUrl,
      onProgress,
      sleep,
      now,
    });
  } catch (error) {
    clearActivePublishState();
    const logUrl = error instanceof GitHubApiError ? error.logUrl : undefined;
    const message = toPlainEnglishGitHubError(error);
    onProgress({
      stage: 'failed',
      message,
      logUrl,
      commitSha: active.commitSha,
      branchName: active.publishBranch,
    });
    return {
      ok: false,
      errorMessage: message,
      logUrl,
      commitSha: active.commitSha,
      branchName: active.publishBranch,
    };
  }
}

export async function fetchLiveContentFromGitHub(
  client: GitHubClient,
  config: PublishingConfig,
): Promise<{ content: SiteContent; liveSha: string }> {
  const [liveRef, text] = await Promise.all([
    client.getBranchRef(config.liveBranch),
    client.getFileText('content/site.json', config.liveBranch),
  ]);
  const parsedJson = JSON.parse(text) as unknown;
  const migrated = parseAndMigrateContent(parsedJson);
  if (migrated.usedFallback) {
    throw new Error('The live content/site.json file failed schema validation.');
  }
  return { content: migrated.content, liveSha: liveRef.sha };
}

function parsePublishNoteFromMessage(message: string): string {
  const firstLine = (message.split(/\r?\n/)[0] ?? '').trim();
  const match = /^Publish:\s*(.+?)\s*\([^)]+\)\s*$/.exec(firstLine);
  if (match && match[1]) {
    return match[1].trim();
  }
  if (firstLine.startsWith('Merge ')) {
    return 'Code update from main';
  }
  return firstLine || 'Published update';
}

export async function fetchPublishHistory(
  client: GitHubClient,
  config: PublishingConfig,
): Promise<PublishHistoryEntry[]> {
  const [liveRef, branches] = await Promise.all([
    client.getBranchRef(config.liveBranch),
    client.listMatchingBranches(config.publishPrefix),
  ]);

  const sorted = [...branches].sort((a, b) => b.branchName.localeCompare(a.branchName));
  const items: PublishHistoryEntry[] = [];

  for (const branch of sorted) {
    try {
      const commits = await client.listCommits(branch.sha, 3);
      let previewUrl: string | null = null;

      if (config.host === 'cloudflare') {
        const runs = await client.getCheckRuns(branch.sha);
        const cfResult = evaluateCloudflareCheckRuns(runs);
        if (cfResult.state === 'failed') {
          continue;
        }
        if (cfResult.state !== 'success' && branch.sha !== liveRef.sha) {
          continue;
        }
        previewUrl = cfResult.previewUrl ?? null;
      } else {
        const [status, deployments] = await Promise.all([
          client.getCommitStatus(branch.sha),
          client.getDeploymentsForCommit(branch.sha),
        ]);

        const depStatuses = await Promise.all(
          deployments.map((d) => client.getDeploymentStatuses(d.id)),
        );
        const latestDeps = depStatuses.map((list) => list[0]).filter(Boolean);
        const commitStatuses = pickVercelCommitStatuses(status.statuses);

        const hasFailure =
          commitStatuses.some((s) => s.state === 'failure' || s.state === 'error') ||
          latestDeps.some((s) => s?.state === 'failure' || s?.state === 'error');
        const hasSuccess =
          commitStatuses.some((s) => s.state === 'success') ||
          latestDeps.some((s) => s?.state === 'success') ||
          branch.sha === liveRef.sha;

        if (hasFailure || !hasSuccess) {
          continue;
        }

        previewUrl =
          latestDeps.find((s) => s?.environmentUrl)?.environmentUrl ??
          commitStatuses.find((s) => s.targetUrl)?.targetUrl ??
          null;
      }

      const headCommit = commits[0];
      const secondCommit = commits[1];
      const codeUpdated = Boolean(
        headCommit &&
        (headCommit.parents.length > 1 ||
          (secondCommit && secondCommit.parents.length > 1)),
      );

      items.push({
        branchName: branch.branchName,
        commitSha: branch.sha,
        shortSha: branch.sha.slice(0, 7),
        publishedAt: headCommit?.date ?? '',
        note: parsePublishNoteFromMessage(headCommit?.message ?? ''),
        codeUpdated,
        isLive: branch.sha === liveRef.sha,
        previewUrl,
      });
    } catch {
      // Skip unreadable branch entry without failing the whole list.
    }
  }

  return items;
}

export async function restorePublishedVersion(params: {
  client: GitHubClient;
  config: PublishingConfig;
  targetSha: string;
  branchName: string;
  note: string;
  onProgress: (update: PublishProgressUpdate) => void;
  deps?: PublishingDeps;
}): Promise<PublishRunOutcome> {
  const { client, config, targetSha, branchName, note, onProgress, deps } = params;
  const sleep = deps?.sleep ?? defaultSleep;
  const now = deps?.now ?? (() => new Date());

  try {
    onProgress({
      stage: 'making-live',
      message: `Restoring ${targetSha.slice(0, 7)} to ${config.liveBranch}...`,
      commitSha: targetSha,
      branchName,
    });

    await client.updateBranchRef(config.liveBranch, targetSha, true);

    await pollBuildResult({
      client,
      commitSha: targetSha,
      config,
      startedAtMs: now().getTime(),
      environment: config.host === 'vercel' ? 'Production' : undefined,
      sleep,
    });

    const contentText = await client.getFileText('content/site.json', targetSha);
    const parsed = parseAndMigrateContent(JSON.parse(contentText) as unknown);
    const restoredContent = parsed.usedFallback ? undefined : parsed.content;

    recordLastSuccessfulPublish({
      publishedAt: now().toISOString(),
      commitSha: targetSha,
      branchName,
      note: `Restored: ${note}`,
    });

    onProgress({
      stage: 'live',
      message: 'Restored version is now live.',
      commitSha: targetSha,
      branchName,
      liveSiteUrl: getActiveLiveSiteUrl(config),
    });

    return {
      ok: true,
      publishedContent: restoredContent,
      commitSha: targetSha,
      branchName,
    };
  } catch (error) {
    const logUrl = error instanceof GitHubApiError ? error.logUrl : undefined;
    const message = toPlainEnglishGitHubError(error);
    onProgress({ stage: 'failed', message, logUrl, commitSha: targetSha, branchName });
    return { ok: false, errorMessage: message, logUrl, commitSha: targetSha, branchName };
  }
}

export async function republishLatestCode(params: {
  client: GitHubClient;
  config: PublishingConfig;
  onProgress: (update: PublishProgressUpdate) => void;
  deps?: PublishingDeps;
}): Promise<PublishRunOutcome & { alreadyUpToDate?: boolean }> {
  const { client, config, onProgress, deps } = params;
  const sleep = deps?.sleep ?? defaultSleep;
  const now = deps?.now ?? (() => new Date());
  const randomId = deps?.randomId ?? defaultRandomId;

  let publishBranch = '';
  let commitSha: string | undefined;

  try {
    onProgress({ stage: 'preparing', message: `Checking ${config.codeBranch} and ${config.liveBranch}...` });

    const [liveRef, mainRef] = await Promise.all([
      client.getBranchRef(config.liveBranch),
      client.getBranchRef(config.codeBranch),
    ]);
    const baseLiveSha = liveRef.sha;

    if (mainRef.sha === baseLiveSha) {
      onProgress({
        stage: 'live',
        message: 'Live already includes the latest code.',
        commitSha: baseLiveSha,
        liveSiteUrl: getActiveLiveSiteUrl(config),
      });
      return { ok: true, alreadyUpToDate: true, commitSha: baseLiveSha };
    }

    publishBranch = formatPublishBranchName(config.publishPrefix, now(), randomId());
    onProgress({
      stage: 'saving',
      message: `Creating ${publishBranch} and merging ${config.codeBranch}...`,
      branchName: publishBranch,
    });

    await client.createBranch(publishBranch, baseLiveSha);

    let mergeOutcome: { merged: boolean; sha: string | null };
    try {
      mergeOutcome = await client.mergeBranch(
        publishBranch,
        config.codeBranch,
        `Publish: Republish latest code from ${config.codeBranch}`,
      );
    } catch (mergeErr) {
      if (mergeErr instanceof GitHubApiError && mergeErr.code === 'merge-conflict') {
        try {
          await client.deleteBranch(publishBranch);
        } catch {
          // Ignore cleanup failure.
        }
        onProgress({ stage: 'failed', message: mergeErr.message });
        return { ok: false, errorMessage: mergeErr.message };
      }
      throw mergeErr;
    }

    if (!mergeOutcome.merged || !mergeOutcome.sha) {
      try {
        await client.deleteBranch(publishBranch);
      } catch {
        // Ignore cleanup failure.
      }
      onProgress({
        stage: 'live',
        message: 'Live already includes the latest code.',
        commitSha: baseLiveSha,
        liveSiteUrl: getActiveLiveSiteUrl(config),
      });
      return { ok: true, alreadyUpToDate: true, commitSha: baseLiveSha };
    }

    commitSha = mergeOutcome.sha;

    const liveContentText = await client.getFileText('content/site.json', commitSha);
    const parsed = parseAndMigrateContent(JSON.parse(liveContentText) as unknown);
    const currentContent = parsed.usedFallback ? undefined : parsed.content;

    if (currentContent) {
      saveActivePublishState({
        publishBranch,
        commitSha,
        baseLiveSha,
        note: `Republish latest code (${mainRef.sha.slice(0, 7)})`,
        startedAt: now().toISOString(),
        rewrittenContent: currentContent,
        kind: 'republish',
      });
    }

    onProgress({
      stage: 'testing',
      message: `Testing the combined build on ${hostDisplayName(config.host)}...`,
      commitSha,
      branchName: publishBranch,
    });

    const buildRes = await pollBuildResult({
      client,
      commitSha,
      config,
      startedAtMs: now().getTime(),
      sleep,
    });

    if (!currentContent) {
      throw new Error('Could not parse content/site.json from the merged branch.');
    }

    return await finishLivePromotion({
      client,
      config,
      publishBranch,
      commitSha,
      baseLiveSha,
      note: `Republish latest code (${mainRef.sha.slice(0, 7)})`,
      rewrittenContent: currentContent,
      previewUrl: buildRes.previewUrl,
      onProgress,
      sleep,
      now,
    });
  } catch (error) {
    clearActivePublishState();
    const logUrl = error instanceof GitHubApiError ? error.logUrl : undefined;
    const message = toPlainEnglishGitHubError(error);
    onProgress({
      stage: 'failed',
      message,
      logUrl,
      commitSha,
      branchName: publishBranch || undefined,
    });
    return {
      ok: false,
      errorMessage: message,
      logUrl,
      commitSha,
      branchName: publishBranch || undefined,
    };
  }
}
