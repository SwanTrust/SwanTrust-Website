import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import {
  Button,
  Field,
  Heading,
  Icon,
  IconButton,
  Modal,
  SmartImage,
  Tag,
  Text,
  TextInput,
} from '@/components/ui';
import { getPublishingConfig } from '@/config/publishing';
import type { ImageAsset } from '@/content/schema';
import { createGitHubClient } from '@/lib/githubApi';
import { toPlainEnglishGitHubError } from '@/lib/githubErrors';
import styles from '../AdminShell.module.css';
import {
  getDeviceKeyMetadata,
  getPinLockoutStatus,
  isFineGrainedPatFormat,
  isValidPin,
  removeDeviceKey,
  setupDeviceKey,
  unlockDeviceWithPin,
  type DeviceKeyMetadata,
} from './keyVault';

interface AdminDeviceGateProps {
  trustName: string;
  logoImage: ImageAsset;
  onUnlocked: () => void;
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(1, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins)}m ${String(secs).padStart(2, '0')}s`;
}

export function AdminDeviceGate({ trustName, logoImage, onUnlocked }: AdminDeviceGateProps) {
  const [checkingVault, setCheckingVault] = useState(true);
  const [metadata, setMetadata] = useState<DeviceKeyMetadata | null>(null);

  // Setup fields
  const [keyLabel, setKeyLabel] = useState('Admin laptop');
  const [githubKey, setGithubKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [setupPin, setSetupPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [setupError, setSetupError] = useState<string | undefined>();
  const [setupSubmitting, setSetupSubmitting] = useState(false);

  // Unlock fields
  const [unlockPin, setUnlockPin] = useState('');
  const [unlockError, setUnlockError] = useState<string | undefined>();
  const [unlockSubmitting, setUnlockSubmitting] = useState(false);
  const [lockout, setLockout] = useState(() => getPinLockoutStatus());
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void getDeviceKeyMetadata()
      .then((meta) => {
        if (!active) return;
        setMetadata(meta);
        setCheckingVault(false);
      })
      .catch(() => {
        if (!active) return;
        setMetadata(null);
        setCheckingVault(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!lockout.isLocked) return undefined;
    const timer = window.setInterval(() => setLockout(getPinLockoutStatus()), 1000);
    return () => window.clearInterval(timer);
  }, [lockout.isLocked]);

  const handleSetupSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (setupSubmitting) return;

    const trimmedKey = githubKey.trim();
    if (!trimmedKey) {
      setSetupError('Please paste your GitHub key.');
      return;
    }
    if (!isValidPin(setupPin)) {
      setSetupError('PIN must be exactly 6 digits.');
      return;
    }
    if (setupPin !== confirmPin) {
      setSetupError('PIN and Confirm PIN do not match.');
      return;
    }

    setSetupSubmitting(true);
    setSetupError(undefined);
    try {
      const config = getPublishingConfig();
      const client = createGitHubClient(trimmedKey, config);
      const repoInfo = await client.testRepoAccess();
      await setupDeviceKey({
        label: keyLabel,
        token: trimmedKey,
        pin: setupPin,
        expiresAt: repoInfo.expiresAt,
      });
      setGithubKey('');
      setSetupPin('');
      setConfirmPin('');
      onUnlocked();
    } catch (error) {
      setSetupError(toPlainEnglishGitHubError(error));
    } finally {
      setSetupSubmitting(false);
    }
  };

  const handleUnlockSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (unlockSubmitting || lockout.isLocked) return;

    if (!isValidPin(unlockPin)) {
      setUnlockError('Please enter your 6-digit PIN.');
      return;
    }

    setUnlockSubmitting(true);
    const result = await unlockDeviceWithPin(unlockPin);
    setUnlockSubmitting(false);

    if (result.ok) {
      setUnlockPin('');
      setUnlockError(undefined);
      onUnlocked();
      return;
    }

    setLockout(getPinLockoutStatus());
    if (result.reason === 'locked') {
      setUnlockError(`Too many wrong PINs. Locked for ${formatRemaining(result.remainingMs)}.`);
    } else if (result.reason === 'no-key') {
      setMetadata(null);
    } else {
      setUnlockError(`Incorrect PIN. ${String(result.attemptsLeft)} attempt(s) remaining.`);
    }
  };

  if (checkingVault) {
    return (
      <div className={styles.gateShell}>
        <div className={styles.gateCard}>
          <Text size="sm" tone="muted" measure={false}>
            Checking device publishing access...
          </Text>
        </div>
      </div>
    );
  }

  if (!metadata) {
    const showPatWarning = githubKey.trim().length > 0 && !isFineGrainedPatFormat(githubKey);

    return (
      <div className={styles.gateShell}>
        <div className={styles.gateCard}>
          <div className={styles.gateHeader}>
            <div className={styles.gateBrandRow}>
              <div className={styles.gateLogoBox}>
                <SmartImage
                  src={logoImage.src}
                  alt={logoImage.alt}
                  size="thumb"
                  aspectRatio="1 / 1"
                  objectFit="contain"
                  loading="eager"
                  className={styles.gateLogoFrame}
                />
              </div>
              <Tag tone="navy" icon={KeyRound}>
                Admin Console
              </Tag>
            </div>
            <Heading as="h1" size="2xl" tone="navy">
              Set up this device for publishing
            </Heading>
            <Text size="sm" tone="muted" measure={false}>
              {trustName}
            </Text>
          </div>

          <form className={styles.gateForm} onSubmit={(e) => void handleSetupSubmit(e)}>
            <Field label="Key label" hint='For example: "Admin laptop"'>
              <TextInput
                value={keyLabel}
                onChange={(e) => setKeyLabel(e.target.value)}
                placeholder="Admin laptop"
              />
            </Field>

            <Field label="GitHub key" required>
              <div className={styles.inputWithToggle}>
                <TextInput
                  type={showKey ? 'text' : 'password'}
                  autoComplete="off"
                  value={githubKey}
                  onChange={(e) => {
                    setGithubKey(e.target.value);
                    if (setupError) setSetupError(undefined);
                  }}
                  placeholder="github_pat_..."
                />
                <IconButton
                  icon={showKey ? EyeOff : Eye}
                  aria-label={showKey ? 'Hide GitHub key' : 'Show GitHub key'}
                  variant="secondary"
                  size="md"
                  onClick={() => setShowKey((prev) => !prev)}
                />
              </div>
            </Field>

            {showPatWarning ? (
              <div className={styles.gateWarning} role="status">
                <Icon icon={AlertTriangle} size="sm" />
                <span>
                  This key does not start with &quot;github_pat_&quot;. A fine-grained GitHub
                  personal access token is recommended.
                </span>
              </div>
            ) : null}

            <Field label="PIN (6 digits)" required>
              <TextInput
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoComplete="new-password"
                value={setupPin}
                onChange={(e) => {
                  setSetupPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (setupError) setSetupError(undefined);
                }}
                placeholder="6-digit PIN"
              />
            </Field>

            <Field label="Confirm PIN" required>
              <TextInput
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoComplete="new-password"
                value={confirmPin}
                onChange={(e) => {
                  setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (setupError) setSetupError(undefined);
                }}
                placeholder="Re-enter 6-digit PIN"
              />
            </Field>

            {setupError ? (
              <div className={styles.gateError} role="alert">
                <Icon icon={AlertTriangle} size="sm" />
                <span>{setupError}</span>
              </div>
            ) : null}

            <Button type="submit" variant="primary" loading={setupSubmitting}>
              Test key and save device
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.gateShell}>
      <div className={styles.gateCard}>
        <div className={styles.gateHeader}>
          <div className={styles.gateBrandRow}>
            <div className={styles.gateLogoBox}>
              <SmartImage
                src={logoImage.src}
                alt={logoImage.alt}
                size="thumb"
                aspectRatio="1 / 1"
                objectFit="contain"
                loading="eager"
                className={styles.gateLogoFrame}
              />
            </div>
            <Tag tone="navy" icon={Lock}>
              Admin Console
            </Tag>
          </div>
          <Heading as="h1" size="2xl" tone="navy">
            {trustName}
          </Heading>
          <Text size="xs" tone="muted" measure={false}>
            Device key: {metadata.label} (ends in {metadata.last4})
          </Text>
        </div>

        <form className={styles.gateForm} onSubmit={(e) => void handleUnlockSubmit(e)}>
          <Field
            label="Admin PIN"
            error={lockout.isLocked ? `Locked for ${formatRemaining(lockout.remainingMs)}.` : unlockError}
            required
          >
            <TextInput
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoComplete="current-password"
              value={unlockPin}
              disabled={lockout.isLocked}
              onChange={(event) => {
                setUnlockPin(event.target.value.replace(/\D/g, '').slice(0, 6));
                if (unlockError) setUnlockError(undefined);
              }}
              placeholder="Enter 6-digit PIN"
            />
          </Field>

          <Button type="submit" variant="primary" loading={unlockSubmitting} disabled={lockout.isLocked}>
            Unlock workspace
          </Button>
        </form>

        <div className={styles.gateSecondaryRow}>
          <Button size="sm" variant="quiet" onClick={() => setConfirmRemoveOpen(true)}>
            Forgot PIN? Remove key from this device
          </Button>
        </div>
      </div>

      <Modal
        open={confirmRemoveOpen}
        onClose={() => setConfirmRemoveOpen(false)}
        title="Remove GitHub key from this device?"
        description="If you forgot your PIN, removing the stored key lets you set up this device again with your GitHub key and a new PIN."
        size="sm"
      >
        <div className={styles.topActions}>
          <Button variant="secondary" onClick={() => setConfirmRemoveOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              void removeDeviceKey().then(() => {
                setMetadata(null);
                setUnlockPin('');
                setUnlockError(undefined);
                setConfirmRemoveOpen(false);
              });
            }}
          >
            Remove key
          </Button>
        </div>
      </Modal>
    </div>
  );
}
