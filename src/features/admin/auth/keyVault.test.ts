// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  changeDevicePin,
  clearPinLockout,
  getDeviceKeyMetadata,
  getKeyExpiryStatus,
  getPinLockoutStatus,
  getUnlockedGitHubKey,
  lockDevice,
  MAX_PIN_ATTEMPTS,
  PBKDF2_ITERATIONS,
  removeDeviceKey,
  replaceDeviceKey,
  setUnlockedGitHubKeyForTest,
  setVaultStorageForTest,
  setupDeviceKey,
  unlockDeviceWithPin,
  type StoredEncryptedKeyRecord,
} from './keyVault';

let memoryRecord: StoredEncryptedKeyRecord | undefined;

describe('Encrypted GitHub key vault & PIN auth', () => {
  beforeEach(() => {
    memoryRecord = undefined;
    window.localStorage.clear();
    setUnlockedGitHubKeyForTest(null);
    setVaultStorageForTest({
      read: () => Promise.resolve(memoryRecord),
      write: (rec) => {
        memoryRecord = rec;
        return Promise.resolve();
      },
      remove: () => {
        memoryRecord = undefined;
        return Promise.resolve();
      },
    });
  });

  afterEach(() => {
    setUnlockedGitHubKeyForTest(null);
    clearPinLockout();
    setVaultStorageForTest(null);
    window.localStorage.clear();
  });

  it('encrypts with PBKDF2 >= 310k + AES-GCM and decrypts only with correct PIN', async () => {
    const secretKey = 'github_pat_11ABCDEF_example_token_9988';
    const meta = await setupDeviceKey({
      label: 'Admin laptop',
      token: secretKey,
      pin: '482910',
      expiresAt: '2027-06-01T00:00:00Z',
    });

    expect(meta.label).toBe('Admin laptop');
    expect(meta.last4).toBe('9988');
    expect(getUnlockedGitHubKey()).toBe(secretKey);

    expect(memoryRecord).toBeDefined();
    expect(memoryRecord?.iterations).toBeGreaterThanOrEqual(PBKDF2_ITERATIONS);
    const serialized = JSON.stringify(memoryRecord);
    expect(serialized).not.toContain(secretKey);
    expect(serialized).not.toContain('482910');

    lockDevice();
    expect(getUnlockedGitHubKey()).toBeNull();

    const wrong = await unlockDeviceWithPin('000000');
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) {
      expect(wrong.reason).toBe('invalid-pin');
      expect(wrong.attemptsLeft).toBe(MAX_PIN_ATTEMPTS - 1);
    }

    const ok = await unlockDeviceWithPin('482910');
    expect(ok.ok).toBe(true);
    expect(getUnlockedGitHubKey()).toBe(secretKey);
  }, 20000);

  it('rejects tampered encrypted data even with the right PIN', async () => {
    await setupDeviceKey({
      label: 'Admin desktop',
      token: 'github_pat_secret_1234',
      pin: '654321',
      expiresAt: null,
    });
    lockDevice();

    expect(memoryRecord).toBeDefined();
    if (memoryRecord) {
      const flipped =
        memoryRecord.encryptedKeyBase64.slice(0, -2) +
        (memoryRecord.encryptedKeyBase64.endsWith('AA') ? 'BB' : 'AA');
      memoryRecord = { ...memoryRecord, encryptedKeyBase64: flipped };
    }

    const result = await unlockDeviceWithPin('654321');
    expect(result.ok).toBe(false);
    expect(getUnlockedGitHubKey()).toBeNull();
  }, 20000);

  it('locks out for 5 minutes after 5 wrong PIN attempts', async () => {
    await setupDeviceKey({
      label: 'Admin tablet',
      token: 'github_pat_lockout_test_4321',
      pin: '112233',
      expiresAt: null,
    });
    lockDevice();

    for (let i = 1; i < MAX_PIN_ATTEMPTS; i += 1) {
      const attempt = await unlockDeviceWithPin('999999');
      expect(attempt.ok).toBe(false);
      if (!attempt.ok) {
        expect(attempt.reason).toBe('invalid-pin');
      }
    }

    const fifth = await unlockDeviceWithPin('999999');
    expect(fifth.ok).toBe(false);
    if (!fifth.ok) {
      expect(fifth.reason).toBe('locked');
      expect(fifth.remainingMs).toBeGreaterThan(0);
    }

    const status = getPinLockoutStatus();
    expect(status.isLocked).toBe(true);

    // Even the correct PIN is blocked during lockout
    const blockedCorrect = await unlockDeviceWithPin('112233');
    expect(blockedCorrect.ok).toBe(false);
    if (!blockedCorrect.ok) {
      expect(blockedCorrect.reason).toBe('locked');
    }
  }, 25000);

  it('supports Change PIN, Replace key, Remove key, and 14-day expiry warning', async () => {
    const origToken = 'github_pat_first_token_1111';
    await setupDeviceKey({
      label: 'Office laptop',
      token: origToken,
      pin: '135790',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });

    const expirySoon = getKeyExpiryStatus(memoryRecord?.expiresAt ?? null);
    expect(expirySoon.isExpiringSoon).toBe(true);
    expect(expirySoon.isExpired).toBe(false);

    const oldSalt = memoryRecord?.saltBase64;
    const oldIv = memoryRecord?.ivBase64;

    const badChange = await changeDevicePin('000000', '246801');
    expect(badChange.ok).toBe(false);

    const goodChange = await changeDevicePin('135790', '246801');
    expect(goodChange.ok).toBe(true);
    expect(memoryRecord?.saltBase64).not.toBe(oldSalt);
    expect(memoryRecord?.ivBase64).not.toBe(oldIv);

    lockDevice();
    expect((await unlockDeviceWithPin('135790')).ok).toBe(false);
    expect((await unlockDeviceWithPin('246801')).ok).toBe(true);
    expect(getUnlockedGitHubKey()).toBe(origToken);

    const replaced = await replaceDeviceKey({
      currentPin: '246801',
      newToken: 'github_pat_second_token_2222',
      expiresAt: null,
    });
    expect(replaced.ok).toBe(true);
    expect(getUnlockedGitHubKey()).toBe('github_pat_second_token_2222');
    expect((await getDeviceKeyMetadata())?.last4).toBe('2222');

    await removeDeviceKey();
    expect(getUnlockedGitHubKey()).toBeNull();
    expect(await getDeviceKeyMetadata()).toBeNull();
  }, 30000);
});
