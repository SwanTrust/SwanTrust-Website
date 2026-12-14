export type GitHubErrorCode =
  | 'no-internet'
  | 'expired-or-revoked'
  | 'no-permission'
  | 'missing-checks-permission'
  | 'org-approval-pending'
  | 'not-found'
  | 'rate-limit'
  | 'branch-protection'
  | 'merge-conflict'
  | 'build-failed'
  | 'build-timeout'
  | 'live-moved'
  | 'validation'
  | 'unknown';

export class GitHubApiError extends Error {
  readonly code: GitHubErrorCode;
  readonly status?: number;
  readonly logUrl?: string;

  constructor(
    code: GitHubErrorCode,
    message: string,
    options?: { status?: number; logUrl?: string },
  ) {
    super(message);
    this.name = 'GitHubApiError';
    this.code = code;
    this.status = options?.status;
    this.logUrl = options?.logUrl;
  }
}

export function isOfflineError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  if (error instanceof Error) {
    return /failed to fetch|networkerror|network request failed|load failed/i.test(error.message);
  }
  return false;
}

export function classifyGitHubHttpError(params: {
  status: number;
  apiMessage?: string;
  rateLimitRemaining?: string | null;
  rateLimitReset?: string | null;
  context?: 'repo-check' | 'checks-permission' | 'merge' | 'update-live' | 'general';
}): GitHubApiError {
  const { status, apiMessage = '', rateLimitRemaining, rateLimitReset, context } = params;
  const lower = apiMessage.toLowerCase();

  if (status === 401) {
    return new GitHubApiError(
      'expired-or-revoked',
      'Your GitHub key has expired or been revoked. Ask the developer for a new key and update it in Publishing Access.',
      { status },
    );
  }

  if (
    (status === 403 || status === 429) &&
    (rateLimitRemaining === '0' || lower.includes('rate limit'))
  ) {
    let resetNote = '';
    if (rateLimitReset) {
      const epochSec = Number(rateLimitReset);
      if (Number.isFinite(epochSec) && epochSec > 0) {
        resetNote = ` Try again after ${new Date(epochSec * 1000).toLocaleTimeString()}.`;
      }
    }
    return new GitHubApiError(
      'rate-limit',
      `GitHub rate limit reached. Please wait a few minutes and try again.${resetNote}`,
      { status },
    );
  }

  if (
    status === 403 &&
    (lower.includes('approval') ||
      lower.includes('organization') ||
      lower.includes('organisation') ||
      lower.includes('saml') ||
      lower.includes('enforce'))
  ) {
    return new GitHubApiError(
      'org-approval-pending',
      'This GitHub key is waiting for organisation approval. Please ask the SwanTrust GitHub owner to approve the token.',
      { status },
    );
  }

  if (
    (status === 403 || status === 422) &&
    (lower.includes('protected branch') ||
      lower.includes('branch protection') ||
      lower.includes('repository rule') ||
      lower.includes('fast-forward') ||
      lower.includes('required status') ||
      (context === 'update-live' && status === 422))
  ) {
    return new GitHubApiError(
      'branch-protection',
      'A GitHub branch rule blocked updating the branch. Ask the developer to check branch protection settings.',
      { status },
    );
  }

  if (status === 403 && context === 'checks-permission') {
    return new GitHubApiError(
      'missing-checks-permission',
      'This GitHub key is missing the "Checks: Read-only" permission needed for Cloudflare Workers. Ask the developer to update the key permissions.',
      { status },
    );
  }

  if (status === 403) {
    return new GitHubApiError(
      'no-permission',
      'This GitHub key does not have write permission for this repository. Make sure it has Contents (read and write) access.',
      { status },
    );
  }

  if (status === 404) {
    return new GitHubApiError(
      'not-found',
      'The repository or branch could not be found. Check the owner, repository name, and branch settings.',
      { status },
    );
  }

  if (status === 409 && context === 'merge') {
    return new GitHubApiError(
      'merge-conflict',
      'Could not combine the latest code. Please contact the developer.',
      { status },
    );
  }

  if (status === 409) {
    return new GitHubApiError(
      'branch-protection',
      'GitHub rejected the update because the branch changed or has a conflict. Please reload and try again.',
      { status },
    );
  }

  return new GitHubApiError(
    'unknown',
    apiMessage.trim()
      ? `GitHub returned an error (${String(status)}): ${apiMessage}`
      : `GitHub returned an unexpected error (${String(status)}).`,
    { status },
  );
}

export function toPlainEnglishGitHubError(error: unknown): string {
  if (error instanceof GitHubApiError) {
    return error.message;
  }
  if (isOfflineError(error)) {
    return 'No internet connection. Please check your connection and try again.';
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Something went wrong while talking to GitHub. Please try again.';
}
