const SESSION_KEY = 'swan.admin.session.v1';
const LOCKOUT_KEY = 'swan.admin.lockout.v1';
const CUSTOM_HASH_KEY = 'swan.admin.passcodeHash.v1';

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 5 * 60 * 1000;
export const SESSION_DURATION_MS = 4 * 60 * 60 * 1000;

interface SessionRecord {
  expiresAt: number;
}

interface LockoutRecord {
  attempts: number;
  lockedUntil: number | null;
}

export function getDefaultPasscode(): string {
  const envValue = import.meta.env.VITE_ADMIN_PASSCODE as string | undefined;
  return envValue && envValue.trim().length > 0 ? envValue.trim() : 'swan2026';
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function getActiveExpectedHash(): Promise<string> {
  try {
    const customHash = window.localStorage.getItem(CUSTOM_HASH_KEY);
    if (customHash && customHash.length === 64) {
      return customHash;
    }
  } catch {
    // Ignore storage read error and fall back to default passcode.
  }
  return sha256Hex(getDefaultPasscode());
}

export function hasValidAdminSession(): boolean {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<SessionRecord>;
    if (typeof parsed.expiresAt !== 'number') return false;
    if (Date.now() > parsed.expiresAt) {
      window.sessionStorage.removeItem(SESSION_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function createAdminSession(): void {
  try {
    const record: SessionRecord = { expiresAt: Date.now() + SESSION_DURATION_MS };
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage error.
  }
}

export function clearAdminSession(): void {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage error.
  }
}

export function getLockoutStatus(): {
  isLocked: boolean;
  remainingMs: number;
  attemptsUsed: number;
} {
  try {
    const raw = window.localStorage.getItem(LOCKOUT_KEY);
    if (!raw) return { isLocked: false, remainingMs: 0, attemptsUsed: 0 };
    const parsed = JSON.parse(raw) as Partial<LockoutRecord>;
    const attempts = typeof parsed.attempts === 'number' ? parsed.attempts : 0;
    const lockedUntil = typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : null;

    if (lockedUntil && Date.now() < lockedUntil) {
      return {
        isLocked: true,
        remainingMs: lockedUntil - Date.now(),
        attemptsUsed: attempts,
      };
    }

    if (lockedUntil && Date.now() >= lockedUntil) {
      window.localStorage.removeItem(LOCKOUT_KEY);
      return { isLocked: false, remainingMs: 0, attemptsUsed: 0 };
    }

    return { isLocked: false, remainingMs: 0, attemptsUsed: attempts };
  } catch {
    return { isLocked: false, remainingMs: 0, attemptsUsed: 0 };
  }
}

export async function verifyAdminPasscode(
  inputPasscode: string,
): Promise<
  { ok: true } | { ok: false; locked: boolean; remainingMs: number; attemptsLeft: number }
> {
  const status = getLockoutStatus();
  if (status.isLocked) {
    return { ok: false, locked: true, remainingMs: status.remainingMs, attemptsLeft: 0 };
  }

  const [inputHash, expectedHash] = await Promise.all([
    sha256Hex(inputPasscode),
    getActiveExpectedHash(),
  ]);

  if (inputHash === expectedHash) {
    try {
      window.localStorage.removeItem(LOCKOUT_KEY);
    } catch {
      // Ignore storage error.
    }
    createAdminSession();
    return { ok: true };
  }

  const nextAttempts = status.attemptsUsed + 1;
  const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
  const nextRecord: LockoutRecord = {
    attempts: nextAttempts,
    lockedUntil: shouldLock ? Date.now() + LOCKOUT_DURATION_MS : null,
  };
  try {
    window.localStorage.setItem(LOCKOUT_KEY, JSON.stringify(nextRecord));
  } catch {
    // Ignore storage error.
  }

  return {
    ok: false,
    locked: shouldLock,
    remainingMs: shouldLock ? LOCKOUT_DURATION_MS : 0,
    attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - nextAttempts),
  };
}

export async function updateCustomPasscode(newPasscode: string): Promise<void> {
  const hash = await sha256Hex(newPasscode);
  window.localStorage.setItem(CUSTOM_HASH_KEY, hash);
}

export function resetCustomPasscode(): void {
  window.localStorage.removeItem(CUSTOM_HASH_KEY);
}
