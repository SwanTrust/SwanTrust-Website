export type PublishingHost = 'vercel' | 'cloudflare';

export interface PublishingConfig {
  host: PublishingHost;
  owner: string;
  repo: string;
  codeBranch: string;
  liveBranch: string;
  publishPrefix: string;
  liveSiteUrls: Record<PublishingHost, string>;
  liveSiteUrl: string;
  keepPublishBranches: number;
  statusPollSeconds: number;
  buildTimeoutMinutes: number;
  autoLockMinutes: number;
}

export interface LastSuccessfulPublish {
  publishedAt: string;
  commitSha: string;
  branchName: string;
  note: string;
}

export const DEFAULT_LIVE_SITE_URLS: Record<PublishingHost, string> = {
  vercel: 'https://swantrust.vercel.app',
  cloudflare: 'https://swantrust.workers.dev',
};

export const DEFAULT_PUBLISHING_CONFIG: PublishingConfig = {
  host: 'vercel',
  owner: 'SwanTrust',
  repo: 'SwanTrust-Website',
  codeBranch: 'main',
  liveBranch: 'live',
  publishPrefix: 'publish/',
  liveSiteUrls: { ...DEFAULT_LIVE_SITE_URLS },
  liveSiteUrl: DEFAULT_LIVE_SITE_URLS.vercel,
  keepPublishBranches: 20,
  statusPollSeconds: 5,
  buildTimeoutMinutes: 10,
  autoLockMinutes: 30,
};

const CONFIG_OVERRIDE_KEY = 'swan.publishingConfig.v1';
const LAST_PUBLISH_KEY = 'swan.publishingLastSuccess.v1';

export type PublishingConfigField =
  | keyof PublishingConfig
  | 'vercelSiteUrl'
  | 'cloudflareSiteUrl';

export function getActiveLiveSiteUrl(config: PublishingConfig): string {
  return config.liveSiteUrls[config.host] || config.liveSiteUrl;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsedUrl = new URL(value);
    return parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validatePublishingConfig(input: Partial<PublishingConfig>): {
  valid: boolean;
  errors: Partial<Record<PublishingConfigField, string>>;
  normalized: PublishingConfig;
} {
  const host: PublishingHost = input.host === 'cloudflare' ? 'cloudflare' : 'vercel';

  const rawLiveUrls = input.liveSiteUrls;
  const legacyUrl = typeof input.liveSiteUrl === 'string' ? input.liveSiteUrl.trim() : '';

  const vercelUrl = (
    rawLiveUrls?.vercel ??
    (host === 'vercel' && legacyUrl ? legacyUrl : DEFAULT_LIVE_SITE_URLS.vercel)
  ).trim();
  const cloudflareUrl = (
    rawLiveUrls?.cloudflare ??
    (host === 'cloudflare' && legacyUrl ? legacyUrl : DEFAULT_LIVE_SITE_URLS.cloudflare)
  ).trim();

  const liveSiteUrls: Record<PublishingHost, string> = {
    vercel: vercelUrl,
    cloudflare: cloudflareUrl,
  };

  const merged: PublishingConfig = {
    host,
    owner: (input.owner ?? DEFAULT_PUBLISHING_CONFIG.owner).trim(),
    repo: (input.repo ?? DEFAULT_PUBLISHING_CONFIG.repo).trim(),
    codeBranch: (input.codeBranch ?? DEFAULT_PUBLISHING_CONFIG.codeBranch).trim(),
    liveBranch: (input.liveBranch ?? DEFAULT_PUBLISHING_CONFIG.liveBranch).trim(),
    publishPrefix: (input.publishPrefix ?? DEFAULT_PUBLISHING_CONFIG.publishPrefix).trim(),
    liveSiteUrls,
    liveSiteUrl: liveSiteUrls[host],
    keepPublishBranches:
      input.keepPublishBranches ?? DEFAULT_PUBLISHING_CONFIG.keepPublishBranches,
    statusPollSeconds:
      input.statusPollSeconds ?? DEFAULT_PUBLISHING_CONFIG.statusPollSeconds,
    buildTimeoutMinutes:
      input.buildTimeoutMinutes ?? DEFAULT_PUBLISHING_CONFIG.buildTimeoutMinutes,
    autoLockMinutes: input.autoLockMinutes ?? DEFAULT_PUBLISHING_CONFIG.autoLockMinutes,
  };

  if (merged.publishPrefix && !merged.publishPrefix.endsWith('/')) {
    merged.publishPrefix = `${merged.publishPrefix}/`;
  }

  const errors: Partial<Record<PublishingConfigField, string>> = {};
  if (!merged.owner) errors.owner = 'Repository owner is required.';
  if (!merged.repo) errors.repo = 'Repository name is required.';
  if (!merged.codeBranch) errors.codeBranch = 'Code branch is required.';
  if (!merged.liveBranch) errors.liveBranch = 'Live branch is required.';
  if (merged.codeBranch && merged.liveBranch && merged.codeBranch === merged.liveBranch) {
    errors.liveBranch = 'Live branch must be different from the code branch.';
  }
  if (!merged.publishPrefix || merged.publishPrefix === '/') {
    errors.publishPrefix = 'Publish branch prefix is required (e.g. publish/).';
  }
  if (!isValidHttpUrl(merged.liveSiteUrls.vercel)) {
    errors.vercelSiteUrl = 'Enter a valid Vercel URL (e.g. https://swantrust.vercel.app).';
  }
  if (!isValidHttpUrl(merged.liveSiteUrls.cloudflare)) {
    errors.cloudflareSiteUrl =
      'Enter a valid Cloudflare Workers URL (e.g. https://swantrust.workers.dev).';
  }
  if (!isValidHttpUrl(merged.liveSiteUrl)) {
    errors.liveSiteUrl = 'Enter a valid website URL.';
  }

  if (
    !Number.isInteger(merged.keepPublishBranches) ||
    merged.keepPublishBranches < 1 ||
    merged.keepPublishBranches > 100
  ) {
    errors.keepPublishBranches = 'Enter a whole number between 1 and 100.';
  }
  if (
    !Number.isFinite(merged.statusPollSeconds) ||
    merged.statusPollSeconds < 2 ||
    merged.statusPollSeconds > 60
  ) {
    errors.statusPollSeconds = 'Enter between 2 and 60 seconds.';
  }
  if (
    !Number.isFinite(merged.buildTimeoutMinutes) ||
    merged.buildTimeoutMinutes < 1 ||
    merged.buildTimeoutMinutes > 30
  ) {
    errors.buildTimeoutMinutes = 'Enter between 1 and 30 minutes.';
  }
  if (
    !Number.isFinite(merged.autoLockMinutes) ||
    merged.autoLockMinutes < 1 ||
    merged.autoLockMinutes > 240
  ) {
    errors.autoLockMinutes = 'Enter between 1 and 240 minutes.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: merged,
  };
}

export function getPublishingConfig(): PublishingConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_OVERRIDE_KEY);
    if (!raw) return DEFAULT_PUBLISHING_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PublishingConfig>;
    const check = validatePublishingConfig(parsed);
    return check.valid ? check.normalized : DEFAULT_PUBLISHING_CONFIG;
  } catch {
    return DEFAULT_PUBLISHING_CONFIG;
  }
}

export function hasCustomPublishingConfig(): boolean {
  try {
    return window.localStorage.getItem(CONFIG_OVERRIDE_KEY) !== null;
  } catch {
    return false;
  }
}

export function savePublishingConfigOverride(next: PublishingConfig): {
  ok: boolean;
  errors?: Partial<Record<PublishingConfigField, string>>;
} {
  const check = validatePublishingConfig(next);
  if (!check.valid) {
    return { ok: false, errors: check.errors };
  }
  try {
    window.localStorage.setItem(CONFIG_OVERRIDE_KEY, JSON.stringify(check.normalized));
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return { ok: true };
}

export function resetPublishingConfigOverride(): void {
  try {
    window.localStorage.removeItem(CONFIG_OVERRIDE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function getLastSuccessfulPublish(): LastSuccessfulPublish | null {
  try {
    const raw = window.localStorage.getItem(LAST_PUBLISH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastSuccessfulPublish>;
    if (
      typeof parsed.publishedAt === 'string' &&
      typeof parsed.commitSha === 'string' &&
      typeof parsed.branchName === 'string'
    ) {
      return {
        publishedAt: parsed.publishedAt,
        commitSha: parsed.commitSha,
        branchName: parsed.branchName,
        note: typeof parsed.note === 'string' ? parsed.note : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function recordLastSuccessfulPublish(entry: LastSuccessfulPublish): void {
  try {
    window.localStorage.setItem(LAST_PUBLISH_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage errors.
  }
}
