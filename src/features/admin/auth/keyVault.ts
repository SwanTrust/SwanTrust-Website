import { createStore, del, get, set } from 'idb-keyval';

export const PBKDF2_ITERATIONS = 310_000;
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MS = 5 * 60 * 1000;
export const KEY_EXPIRY_WARNING_DAYS = 14;

const PIN_LOCKOUT_STORAGE_KEY = 'swan.admin.pinLockout.v1';
const VAULT_RECORD_KEY = 'github-key';

export interface StoredEncryptedKeyRecord {
  version: 1;
  label: string;
  last4: string;
  encryptedKeyBase64: string;
  saltBase64: string;
  ivBase64: string;
  iterations: number;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeviceKeyMetadata {
  label: string;
  last4: string;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VaultStorageAdapter {
  read: () => Promise<StoredEncryptedKeyRecord | undefined>;
  write: (record: StoredEncryptedKeyRecord) => Promise<void>;
  remove: () => Promise<void>;
}

const defaultIdbStore = createStore('swan-trust-auth', 'vault');

const idbVaultStorage: VaultStorageAdapter = {
  read: () => get<StoredEncryptedKeyRecord>(VAULT_RECORD_KEY, defaultIdbStore),
  write: (record) => set(VAULT_RECORD_KEY, record, defaultIdbStore),
  remove: () => del(VAULT_RECORD_KEY, defaultIdbStore),
};

let activeVaultStorage: VaultStorageAdapter = idbVaultStorage;
let unlockedGitHubKeyInMemory: string | null = null;
const lockListeners = new Set<(unlocked: boolean) => void>();

export function setVaultStorageForTest(adapter: VaultStorageAdapter | null): void {
  activeVaultStorage = adapter ?? idbVaultStorage;
}

export function subscribeVaultLockState(listener: (unlocked: boolean) => void): () => void {
  lockListeners.add(listener);
  return () => {
    lockListeners.delete(listener);
  };
}

function notifyLockChange(): void {
  const unlocked = unlockedGitHubKeyInMemory !== null;
  lockListeners.forEach((listener) => listener(unlocked));
}

function getCryptoApi(): Crypto {
  const cryptoObj = globalThis.crypto;
  if (!('subtle' in cryptoObj)) {
    throw new Error('Web Crypto API is unavailable in this browser.');
  }
  return cryptoObj;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKeyFromPin(
  pin: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<CryptoKey> {
  const cryptoApi = getCryptoApi();
  const encoder = new TextEncoder();
  const baseKey = await cryptoApi.subtle.importKey(
    'raw',
    encoder.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );

  return cryptoApi.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: Math.max(PBKDF2_ITERATIONS, iterations),
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encryptGitHubKeyWithPin(
  plainKey: string,
  pin: string,
): Promise<{
  encryptedKeyBase64: string;
  saltBase64: string;
  ivBase64: string;
  iterations: number;
}> {
  const cryptoApi = getCryptoApi();
  const salt = new Uint8Array(new ArrayBuffer(16));
  const iv = new Uint8Array(new ArrayBuffer(12));
  cryptoApi.getRandomValues(salt);
  cryptoApi.getRandomValues(iv);

  const aesKey = await deriveAesKeyFromPin(pin, salt, PBKDF2_ITERATIONS);
  const encodedPlain = new TextEncoder().encode(plainKey);
  const cipherBuffer = await cryptoApi.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, encodedPlain);

  return {
    encryptedKeyBase64: bytesToBase64(new Uint8Array(cipherBuffer)),
    saltBase64: bytesToBase64(salt),
    ivBase64: bytesToBase64(iv),
    iterations: PBKDF2_ITERATIONS,
  };
}

async function decryptGitHubKeyWithPin(
  record: StoredEncryptedKeyRecord,
  pin: string,
): Promise<string> {
  const cryptoApi = getCryptoApi();
  const salt = base64ToBytes(record.saltBase64);
  const iv = base64ToBytes(record.ivBase64);
  const cipherBytes = base64ToBytes(record.encryptedKeyBase64);

  const aesKey = await deriveAesKeyFromPin(pin, salt, record.iterations);
  const plainBuffer = await cryptoApi.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, cipherBytes);
  return new TextDecoder().decode(plainBuffer);
}

export function isValidPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

export function isFineGrainedPatFormat(key: string): boolean {
  return key.trim().startsWith('github_pat_');
}

interface PinLockoutRecord {
  attempts: number;
  lockedUntil: number | null;
}

export function getPinLockoutStatus(): {
  isLocked: boolean;
  remainingMs: number;
  attemptsUsed: number;
} {
  try {
    const raw = window.localStorage.getItem(PIN_LOCKOUT_STORAGE_KEY);
    if (!raw) return { isLocked: false, remainingMs: 0, attemptsUsed: 0 };
    const parsed = JSON.parse(raw) as Partial<PinLockoutRecord>;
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
      window.localStorage.removeItem(PIN_LOCKOUT_STORAGE_KEY);
      return { isLocked: false, remainingMs: 0, attemptsUsed: 0 };
    }

    return { isLocked: false, remainingMs: 0, attemptsUsed: attempts };
  } catch {
    return { isLocked: false, remainingMs: 0, attemptsUsed: 0 };
  }
}

export function clearPinLockout(): void {
  try {
    window.localStorage.removeItem(PIN_LOCKOUT_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function recordFailedPinAttempt(): {
  locked: boolean;
  remainingMs: number;
  attemptsLeft: number;
} {
  const status = getPinLockoutStatus();
  const nextAttempts = status.attemptsUsed + 1;
  const shouldLock = nextAttempts >= MAX_PIN_ATTEMPTS;
  const nextRecord: PinLockoutRecord = {
    attempts: nextAttempts,
    lockedUntil: shouldLock ? Date.now() + PIN_LOCKOUT_MS : null,
  };
  try {
    window.localStorage.setItem(PIN_LOCKOUT_STORAGE_KEY, JSON.stringify(nextRecord));
  } catch {
    // Ignore storage errors.
  }
  return {
    locked: shouldLock,
    remainingMs: shouldLock ? PIN_LOCKOUT_MS : 0,
    attemptsLeft: Math.max(0, MAX_PIN_ATTEMPTS - nextAttempts),
  };
}

export function isDeviceUnlocked(): boolean {
  return unlockedGitHubKeyInMemory !== null;
}

export function getUnlockedGitHubKey(): string | null {
  return unlockedGitHubKeyInMemory;
}

export function setUnlockedGitHubKeyForTest(token: string | null): void {
  unlockedGitHubKeyInMemory = token;
  notifyLockChange();
}

export function lockDevice(): void {
  if (unlockedGitHubKeyInMemory !== null) {
    unlockedGitHubKeyInMemory = null;
    notifyLockChange();
  }
}

export async function getDeviceKeyMetadata(): Promise<DeviceKeyMetadata | null> {
  const record = await activeVaultStorage.read();
  if (!record) return null;
  return {
    label: record.label,
    last4: record.last4,
    expiresAt: record.expiresAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function hasStoredDeviceKey(): Promise<boolean> {
  const record = await activeVaultStorage.read();
  return Boolean(record);
}

export async function setupDeviceKey(params: {
  label: string;
  token: string;
  pin: string;
  expiresAt: string | null;
}): Promise<DeviceKeyMetadata> {
  const trimmedToken = params.token.trim();
  const trimmedLabel = params.label.trim() || 'Admin device';
  if (!trimmedToken) {
    throw new Error('GitHub key is required.');
  }
  if (!isValidPin(params.pin)) {
    throw new Error('PIN must be exactly 6 digits.');
  }

  const encrypted = await encryptGitHubKeyWithPin(trimmedToken, params.pin);
  const now = new Date().toISOString();
  const last4 = trimmedToken.slice(-4);

  const record: StoredEncryptedKeyRecord = {
    version: 1,
    label: trimmedLabel,
    last4,
    ...encrypted,
    expiresAt: params.expiresAt,
    createdAt: now,
    updatedAt: now,
  };

  await activeVaultStorage.write(record);
  clearPinLockout();
  unlockedGitHubKeyInMemory = trimmedToken;
  notifyLockChange();

  return {
    label: record.label,
    last4: record.last4,
    expiresAt: record.expiresAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function unlockDeviceWithPin(pin: string): Promise<
  | { ok: true; metadata: DeviceKeyMetadata }
  | {
      ok: false;
      reason: 'no-key' | 'locked' | 'invalid-pin' | 'corrupt';
      remainingMs: number;
      attemptsLeft: number;
    }
> {
  const lockout = getPinLockoutStatus();
  if (lockout.isLocked) {
    return {
      ok: false,
      reason: 'locked',
      remainingMs: lockout.remainingMs,
      attemptsLeft: 0,
    };
  }

  const record = await activeVaultStorage.read();
  if (!record) {
    return { ok: false, reason: 'no-key', remainingMs: 0, attemptsLeft: MAX_PIN_ATTEMPTS };
  }

  try {
    const plain = await decryptGitHubKeyWithPin(record, pin);
    if (!plain.trim()) {
      const fail = recordFailedPinAttempt();
      return {
        ok: false,
        reason: fail.locked ? 'locked' : 'invalid-pin',
        remainingMs: fail.remainingMs,
        attemptsLeft: fail.attemptsLeft,
      };
    }
    clearPinLockout();
    unlockedGitHubKeyInMemory = plain;
    notifyLockChange();
    return {
      ok: true,
      metadata: {
        label: record.label,
        last4: record.last4,
        expiresAt: record.expiresAt,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      },
    };
  } catch {
    const fail = recordFailedPinAttempt();
    return {
      ok: false,
      reason: fail.locked ? 'locked' : 'invalid-pin',
      remainingMs: fail.remainingMs,
      attemptsLeft: fail.attemptsLeft,
    };
  }
}

export async function changeDevicePin(
  oldPin: string,
  newPin: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isValidPin(newPin)) {
    return { ok: false, error: 'New PIN must be exactly 6 digits.' };
  }
  const lockout = getPinLockoutStatus();
  if (lockout.isLocked) {
    return { ok: false, error: 'Too many wrong PIN attempts. Please wait 5 minutes.' };
  }

  const record = await activeVaultStorage.read();
  if (!record) {
    return { ok: false, error: 'No GitHub key is saved on this device.' };
  }

  let plainKey: string;
  try {
    plainKey = await decryptGitHubKeyWithPin(record, oldPin);
  } catch {
    const fail = recordFailedPinAttempt();
    return {
      ok: false,
      error: fail.locked
        ? 'Too many wrong PIN attempts. Device unlock is blocked for 5 minutes.'
        : `Current PIN is incorrect. ${String(fail.attemptsLeft)} attempt(s) left.`,
    };
  }

  clearPinLockout();
  const reEncrypted = await encryptGitHubKeyWithPin(plainKey, newPin);
  const updatedRecord: StoredEncryptedKeyRecord = {
    ...record,
    ...reEncrypted,
    updatedAt: new Date().toISOString(),
  };
  await activeVaultStorage.write(updatedRecord);
  unlockedGitHubKeyInMemory = plainKey;
  notifyLockChange();
  return { ok: true };
}

export async function replaceDeviceKey(params: {
  currentPin: string;
  newToken: string;
  expiresAt: string | null;
  label?: string;
}): Promise<{ ok: true; metadata: DeviceKeyMetadata } | { ok: false; error: string }> {
  const trimmedToken = params.newToken.trim();
  if (!trimmedToken) {
    return { ok: false, error: 'Please enter the new GitHub key.' };
  }
  const lockout = getPinLockoutStatus();
  if (lockout.isLocked) {
    return { ok: false, error: 'Too many wrong PIN attempts. Please wait 5 minutes.' };
  }

  const record = await activeVaultStorage.read();
  if (!record) {
    return { ok: false, error: 'No GitHub key is saved on this device.' };
  }

  try {
    await decryptGitHubKeyWithPin(record, params.currentPin);
  } catch {
    const fail = recordFailedPinAttempt();
    return {
      ok: false,
      error: fail.locked
        ? 'Too many wrong PIN attempts. Device unlock is blocked for 5 minutes.'
        : `Current PIN is incorrect. ${String(fail.attemptsLeft)} attempt(s) left.`,
    };
  }

  clearPinLockout();
  const encrypted = await encryptGitHubKeyWithPin(trimmedToken, params.currentPin);
  const updated: StoredEncryptedKeyRecord = {
    ...record,
    label: params.label?.trim() ? params.label.trim() : record.label,
    last4: trimmedToken.slice(-4),
    ...encrypted,
    expiresAt: params.expiresAt,
    updatedAt: new Date().toISOString(),
  };
  await activeVaultStorage.write(updated);
  unlockedGitHubKeyInMemory = trimmedToken;
  notifyLockChange();

  return {
    ok: true,
    metadata: {
      label: updated.label,
      last4: updated.last4,
      expiresAt: updated.expiresAt,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    },
  };
}

export async function removeDeviceKey(): Promise<void> {
  await activeVaultStorage.remove();
  clearPinLockout();
  unlockedGitHubKeyInMemory = null;
  notifyLockChange();
}

export function getKeyExpiryStatus(expiresAt: string | null): {
  parsedDate: Date | null;
  isExpired: boolean;
  isExpiringSoon: boolean;
  daysRemaining: number | null;
} {
  if (!expiresAt) {
    return { parsedDate: null, isExpired: false, isExpiringSoon: false, daysRemaining: null };
  }
  const normalized = expiresAt.includes('T') ? expiresAt : expiresAt.replace(' ', 'T');
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return { parsedDate: null, isExpired: false, isExpiringSoon: false, daysRemaining: null };
  }
  const diffMs = parsed.getTime() - Date.now();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return {
    parsedDate: parsed,
    isExpired: diffMs <= 0,
    isExpiringSoon: diffMs > 0 && daysRemaining <= KEY_EXPIRY_WARNING_DAYS,
    daysRemaining,
  };
}
