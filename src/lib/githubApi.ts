import type { PublishingConfig } from '@/config/publishing';
import { classifyGitHubHttpError, GitHubApiError, isOfflineError } from './githubErrors';

const GITHUB_API_BASE = 'https://api.github.com';

export interface GitHubRepoAccessInfo {
  fullName: string;
  defaultBranch: string;
  canPush: boolean;
  expiresAt: string | null;
}

export interface GitHubCommitStatusItem {
  context: string;
  state: 'error' | 'failure' | 'pending' | 'success';
  targetUrl: string | null;
  description: string | null;
}

export interface GitHubCommitStatusSummary {
  state: 'error' | 'failure' | 'pending' | 'success';
  statuses: GitHubCommitStatusItem[];
}

export interface GitHubDeployment {
  id: number;
  environment: string;
  sha: string;
  ref: string;
}

export interface GitHubDeploymentStatus {
  state: 'error' | 'failure' | 'inactive' | 'in_progress' | 'queued' | 'pending' | 'success';
  targetUrl: string | null;
  environmentUrl: string | null;
  logUrl: string | null;
  description: string | null;
}

export interface GitHubCommitDetail {
  sha: string;
  treeSha: string;
  parents: string[];
  message: string;
  date: string;
}

export interface GitHubBranchRef {
  ref: string;
  branchName: string;
  sha: string;
}

export interface GitHubCheckRun {
  id: number;
  name: string;
  status: 'queued' | 'in_progress' | 'completed';
  conclusion:
    | 'success'
    | 'failure'
    | 'neutral'
    | 'cancelled'
    | 'skipped'
    | 'timed_out'
    | 'action_required'
    | 'stale'
    | null;
  detailsUrl: string | null;
  htmlUrl: string | null;
  appSlug: string | null;
  appName: string | null;
  output: {
    title: string | null;
    summary: string | null;
    text: string | null;
  } | null;
}

export interface GitHubClient {
  testRepoAccess: () => Promise<GitHubRepoAccessInfo>;
  testCheckRunsAccess: (refOrSha?: string) => Promise<void>;
  getBranchRef: (branch: string) => Promise<GitHubBranchRef>;
  getRepoCommit: (refOrSha: string) => Promise<GitHubCommitDetail>;
  listCommits: (refOrSha: string, perPage?: number) => Promise<GitHubCommitDetail[]>;
  createBranch: (branchName: string, fromSha: string) => Promise<GitHubBranchRef>;
  deleteBranch: (branchName: string) => Promise<void>;
  mergeBranch: (
    baseBranch: string,
    headBranch: string,
    commitMessage?: string,
  ) => Promise<{ merged: boolean; sha: string | null }>;
  createBlob: (base64Content: string) => Promise<{ sha: string }>;
  createTree: (
    baseTreeSha: string,
    entries: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }>,
  ) => Promise<{ sha: string }>;
  createCommit: (
    message: string,
    treeSha: string,
    parents: string[],
  ) => Promise<{ sha: string }>;
  updateBranchRef: (branchName: string, sha: string, force?: boolean) => Promise<void>;
  getFileText: (path: string, ref: string) => Promise<string>;
  getCommitStatus: (sha: string) => Promise<GitHubCommitStatusSummary>;
  getCheckRuns: (sha: string) => Promise<GitHubCheckRun[]>;
  getDeploymentsForCommit: (sha: string, environment?: string) => Promise<GitHubDeployment[]>;
  getDeploymentStatuses: (deploymentId: number) => Promise<GitHubDeploymentStatus[]>;
  listMatchingBranches: (prefix: string) => Promise<GitHubBranchRef[]>;
}

function encodePathSegments(path: string): string {
  return path
    .split('/')
    .filter((seg) => seg.length > 0)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

export function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToUtf8(base64Text: string): string {
  const cleaned = base64Text.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function createGitHubClient(
  token: string,
  config: PublishingConfig,
  fetchFn: typeof fetch = fetch,
): GitHubClient {
  const trimmedToken = token.trim();
  const owner = encodeURIComponent(config.owner.trim());
  const repo = encodeURIComponent(config.repo.trim());
  const repoPath = `/repos/${owner}/${repo}`;

  async function request(
    apiPath: string,
    options: {
      method?: string;
      body?: unknown;
      context?: 'repo-check' | 'checks-permission' | 'merge' | 'update-live' | 'general';
      allow204?: boolean;
    } = {},
  ): Promise<{ data: unknown; headers: Headers; status: number }> {
    const url = `${GITHUB_API_BASE}${apiPath}`;
    let response: Response;
    try {
      response = await fetchFn(url, {
        method: options.method ?? 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${trimmedToken}`,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      });
    } catch (err) {
      if (isOfflineError(err)) {
        throw new GitHubApiError(
          'no-internet',
          'No internet connection. Please check your connection and try again.',
        );
      }
      throw new GitHubApiError(
        'unknown',
        err instanceof Error ? err.message : 'Network error talking to GitHub.',
      );
    }

    if (options.allow204 && response.status === 204) {
      return { data: undefined, headers: response.headers, status: 204 };
    }

    if (!response.ok) {
      let apiMessage = '';
      try {
        const errJson = (await response.json()) as { message?: unknown };
        if (typeof errJson.message === 'string') {
          apiMessage = errJson.message;
        }
      } catch {
        // Ignore non-JSON error body.
      }
      throw classifyGitHubHttpError({
        status: response.status,
        apiMessage,
        rateLimitRemaining: response.headers.get('x-ratelimit-remaining'),
        rateLimitReset: response.headers.get('x-ratelimit-reset'),
        context: options.context,
      });
    }

    if (response.status === 204) {
      return { data: undefined, headers: response.headers, status: 204 };
    }

    const data: unknown = await response.json();
    return { data, headers: response.headers, status: response.status };
  }

  return {
    async testRepoAccess() {
      const res = await request(repoPath, { context: 'repo-check' });
      const data = res.data as {
        full_name: string;
        default_branch: string;
        permissions?: { push?: boolean; admin?: boolean };
      };
      const { headers } = res;

      const canPush = Boolean(data.permissions?.push || data.permissions?.admin);
      if (!canPush) {
        throw new GitHubApiError(
          'no-permission',
          'This GitHub key only has read access. Please use a key with Contents (read and write) permission.',
          { status: 403 },
        );
      }

      const expiresAt = headers.get('github-authentication-token-expiration');
      if (config.host === 'cloudflare') {
        await request(
          `${repoPath}/commits/${encodeURIComponent(data.default_branch)}/check-runs?per_page=1`,
          { context: 'checks-permission' },
        );
      }

      return {
        fullName: data.full_name,
        defaultBranch: data.default_branch,
        canPush,
        expiresAt: expiresAt && expiresAt.trim().length > 0 ? expiresAt.trim() : null,
      };
    },

    async testCheckRunsAccess(refOrSha = config.codeBranch) {
      await request(
        `${repoPath}/commits/${encodeURIComponent(refOrSha)}/check-runs?per_page=1`,
        { context: 'checks-permission' },
      );
    },

    async getBranchRef(branch) {
      const encoded = encodePathSegments(branch);
      const res = await request(`${repoPath}/git/ref/heads/${encoded}`);
      const data = res.data as { ref: string; object: { sha: string } };
      return {
        ref: data.ref,
        branchName: data.ref.replace(/^refs\/heads\//, ''),
        sha: data.object.sha,
      };
    },

    async getRepoCommit(refOrSha) {
      const res = await request(`${repoPath}/commits/${encodeURIComponent(refOrSha)}`);
      const data = res.data as {
        sha: string;
        commit: {
          message: string;
          tree: { sha: string };
          author?: { date?: string };
          committer?: { date?: string };
        };
        parents: Array<{ sha: string }>;
      };
      return {
        sha: data.sha,
        treeSha: data.commit.tree.sha,
        parents: data.parents.map((p) => p.sha),
        message: data.commit.message,
        date: data.commit.committer?.date ?? data.commit.author?.date ?? '',
      };
    },

    async listCommits(refOrSha, perPage = 10) {
      const res = await request(
        `${repoPath}/commits?sha=${encodeURIComponent(refOrSha)}&per_page=${String(perPage)}`,
      );
      const data = res.data as Array<{
        sha: string;
        commit: {
          message: string;
          tree: { sha: string };
          author?: { date?: string };
          committer?: { date?: string };
        };
        parents: Array<{ sha: string }>;
      }>;
      return data.map((item) => ({
        sha: item.sha,
        treeSha: item.commit.tree.sha,
        parents: item.parents.map((p) => p.sha),
        message: item.commit.message,
        date: item.commit.committer?.date ?? item.commit.author?.date ?? '',
      }));
    },

    async createBranch(branchName, fromSha) {
      const res = await request(`${repoPath}/git/refs`, {
        method: 'POST',
        body: {
          ref: `refs/heads/${branchName}`,
          sha: fromSha,
        },
      });
      const data = res.data as { ref: string; object: { sha: string } };
      return {
        ref: data.ref,
        branchName: data.ref.replace(/^refs\/heads\//, ''),
        sha: data.object.sha,
      };
    },

    async deleteBranch(branchName) {
      const encoded = encodePathSegments(branchName);
      await request(`${repoPath}/git/refs/heads/${encoded}`, {
        method: 'DELETE',
        allow204: true,
      });
    },

    async mergeBranch(baseBranch, headBranch, commitMessage) {
      const result = await request(`${repoPath}/merges`, {
        method: 'POST',
        context: 'merge',
        allow204: true,
        body: {
          base: baseBranch,
          head: headBranch,
          ...(commitMessage ? { commit_message: commitMessage } : {}),
        },
      });
      if (result.status === 204 || !result.data) {
        return { merged: false, sha: null };
      }
      const data = result.data as { sha: string };
      return { merged: true, sha: data.sha };
    },

    async createBlob(base64Content) {
      const res = await request(`${repoPath}/git/blobs`, {
        method: 'POST',
        body: {
          content: base64Content,
          encoding: 'base64',
        },
      });
      const data = res.data as { sha: string };
      return { sha: data.sha };
    },

    async createTree(baseTreeSha, entries) {
      const res = await request(`${repoPath}/git/trees`, {
        method: 'POST',
        body: {
          base_tree: baseTreeSha,
          tree: entries,
        },
      });
      const data = res.data as { sha: string };
      return { sha: data.sha };
    },

    async createCommit(message, treeSha, parents) {
      const res = await request(`${repoPath}/git/commits`, {
        method: 'POST',
        body: {
          message,
          tree: treeSha,
          parents,
        },
      });
      const data = res.data as { sha: string };
      return { sha: data.sha };
    },

    async updateBranchRef(branchName, sha, force = false) {
      const encoded = encodePathSegments(branchName);
      await request(`${repoPath}/git/refs/heads/${encoded}`, {
        method: 'PATCH',
        context: 'update-live',
        body: { sha, force },
      });
    },

    async getFileText(path, ref) {
      const encoded = encodePathSegments(path);
      const res = await request(`${repoPath}/contents/${encoded}?ref=${encodeURIComponent(ref)}`);
      const data = res.data as { content?: string; encoding?: string };
      if (typeof data.content !== 'string') {
        throw new Error(`Could not read ${path} from branch ${ref}.`);
      }
      return base64ToUtf8(data.content);
    },

    async getCommitStatus(sha) {
      const res = await request(`${repoPath}/commits/${encodeURIComponent(sha)}/status`);
      const data = res.data as {
        state: 'error' | 'failure' | 'pending' | 'success';
        statuses: Array<{
          context: string;
          state: 'error' | 'failure' | 'pending' | 'success';
          target_url: string | null;
          description: string | null;
        }>;
      };
      return {
        state: data.state,
        statuses: data.statuses.map((s) => ({
          context: s.context,
          state: s.state,
          targetUrl: s.target_url,
          description: s.description,
        })),
      };
    },

    async getCheckRuns(sha) {
      const res = await request(
        `${repoPath}/commits/${encodeURIComponent(sha)}/check-runs?per_page=100`,
        { context: 'checks-permission' },
      );
      const data = res.data as {
        check_runs: Array<{
          id: number;
          name: string;
          status: 'queued' | 'in_progress' | 'completed';
          conclusion:
            | 'success'
            | 'failure'
            | 'neutral'
            | 'cancelled'
            | 'skipped'
            | 'timed_out'
            | 'action_required'
            | 'stale'
            | null;
          details_url: string | null;
          html_url: string | null;
          app?: { slug?: string | null; name?: string | null } | null;
          output?: {
            title?: string | null;
            summary?: string | null;
            text?: string | null;
          } | null;
        }>;
      };
      return data.check_runs.map((run) => ({
        id: run.id,
        name: run.name,
        status: run.status,
        conclusion: run.conclusion,
        detailsUrl: run.details_url,
        htmlUrl: run.html_url,
        appSlug: run.app?.slug ?? null,
        appName: run.app?.name ?? null,
        output: run.output
          ? {
              title: run.output.title ?? null,
              summary: run.output.summary ?? null,
              text: run.output.text ?? null,
            }
          : null,
      }));
    },

    async getDeploymentsForCommit(sha, environment) {
      const envParam = environment ? `&environment=${encodeURIComponent(environment)}` : '';
      const res = await request(`${repoPath}/deployments?sha=${encodeURIComponent(sha)}${envParam}`);
      return res.data as Array<{
        id: number;
        environment: string;
        sha: string;
        ref: string;
      }>;
    },

    async getDeploymentStatuses(deploymentId) {
      const res = await request(`${repoPath}/deployments/${String(deploymentId)}/statuses`);
      const data = res.data as Array<{
        state: 'error' | 'failure' | 'inactive' | 'in_progress' | 'queued' | 'pending' | 'success';
        target_url: string | null;
        environment_url: string | null;
        log_url: string | null;
        description: string | null;
      }>;
      return data.map((s) => ({
        state: s.state,
        targetUrl: s.target_url,
        environmentUrl: s.environment_url,
        logUrl: s.log_url,
        description: s.description,
      }));
    },

    async listMatchingBranches(prefix) {
      const encoded = encodePathSegments(prefix);
      const res = await request(`${repoPath}/git/matching-refs/heads/${encoded}`);
      const data = res.data as Array<{ ref: string; object: { sha: string } }>;
      return data.map((item) => ({
        ref: item.ref,
        branchName: item.ref.replace(/^refs\/heads\//, ''),
        sha: item.object.sha,
      }));
    },
  };
}
