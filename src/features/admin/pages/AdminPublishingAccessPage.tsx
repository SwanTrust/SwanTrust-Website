import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  Button,
  Field,
  Icon,
  IconButton,
  Modal,
  Select,
  Switch,
  Tag,
  Text,
  TextInput,
  useToast,
} from '@/components/ui';
import {
  DEFAULT_PUBLISHING_CONFIG,
  getActiveLiveSiteUrl,
  getLastSuccessfulPublish,
  getPublishingConfig,
  hasCustomPublishingConfig,
  resetPublishingConfigOverride,
  savePublishingConfigOverride,
  validatePublishingConfig,
  type PublishingConfig,
  type PublishingConfigField,
  type PublishingHost,
} from '@/config/publishing';
import { createGitHubClient } from '@/lib/githubApi';
import { toPlainEnglishGitHubError } from '@/lib/githubErrors';
import {
  changeDevicePin,
  getDeviceKeyMetadata,
  getKeyExpiryStatus,
  isFineGrainedPatFormat,
  isValidPin,
  removeDeviceKey,
  replaceDeviceKey,
  type DeviceKeyMetadata,
} from '../auth/keyVault';
import { EditorPage, EditorSection, FormActions } from '../components';
import styles from './AdminPages.module.css';

export function AdminPublishingAccessPage() {
  const { showToast } = useToast();
  const [metadata, setMetadata] = useState<DeviceKeyMetadata | null>(null);
  const [lastPublish] = useState(() => getLastSuccessfulPublish());

  // Change PIN form
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [pinError, setPinError] = useState<string | undefined>();
  const [changingPin, setChangingPin] = useState(false);

  // Replace key form
  const [replaceModalOpen, setReplaceModalOpen] = useState(false);
  const [replacePin, setReplacePin] = useState('');
  const [replaceKeyValue, setReplaceKeyValue] = useState('');
  const [showReplaceKey, setShowReplaceKey] = useState(false);
  const [replaceError, setReplaceError] = useState<string | undefined>();
  const [replacingKey, setReplacingKey] = useState(false);

  // Remove key confirmation
  const [removeModalOpen, setRemoveModalOpen] = useState(false);

  // Publishing settings
  const [advancedOpen, setAdvancedOpen] = useState(() => hasCustomPublishingConfig());
  const [configDraft, setConfigDraft] = useState<PublishingConfig>(() => getPublishingConfig());
  const [configErrors, setConfigErrors] = useState<
    Partial<Record<PublishingConfigField, string>>
  >({});

  const refreshMetadata = () => {
    void getDeviceKeyMetadata().then(setMetadata).catch(() => setMetadata(null));
  };

  useEffect(() => {
    refreshMetadata();
  }, []);

  const expiry = getKeyExpiryStatus(metadata?.expiresAt ?? null);
  const activeConfig = getPublishingConfig();

  const handleChangePin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (changingPin) return;
    if (!isValidPin(oldPin)) {
      setPinError('Enter your current 6-digit PIN.');
      return;
    }
    if (!isValidPin(newPin)) {
      setPinError('New PIN must be exactly 6 digits.');
      return;
    }
    if (newPin !== confirmNewPin) {
      setPinError('New PIN and confirmation do not match.');
      return;
    }

    setPinError(undefined);
    setChangingPin(true);
    const result = await changeDevicePin(oldPin, newPin);
    setChangingPin(false);

    if (!result.ok) {
      setPinError(result.error);
      return;
    }

    setOldPin('');
    setNewPin('');
    setConfirmNewPin('');
    refreshMetadata();
    showToast({ title: 'PIN updated and key re-encrypted', variant: 'success' });
  };

  const handleReplaceKey = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (replacingKey) return;
    const trimmed = replaceKeyValue.trim();
    if (!trimmed) {
      setReplaceError('Paste the new GitHub key.');
      return;
    }
    if (!isValidPin(replacePin)) {
      setReplaceError('Enter your current 6-digit PIN.');
      return;
    }

    setReplaceError(undefined);
    setReplacingKey(true);
    try {
      const client = createGitHubClient(trimmed, activeConfig);
      const repoInfo = await client.testRepoAccess();
      const outcome = await replaceDeviceKey({
        currentPin: replacePin,
        newToken: trimmed,
        expiresAt: repoInfo.expiresAt,
      });
      if (!outcome.ok) {
        setReplaceError(outcome.error);
        return;
      }
      setMetadata(outcome.metadata);
      setReplacePin('');
      setReplaceKeyValue('');
      setReplaceModalOpen(false);
      showToast({ title: 'GitHub key replaced on this device', variant: 'success' });
    } catch (error) {
      setReplaceError(toPlainEnglishGitHubError(error));
    } finally {
      setReplacingKey(false);
    }
  };

  const handleSaveConfig = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = savePublishingConfigOverride(configDraft);
    if (!res.ok) {
      setConfigErrors(res.errors ?? {});
      showToast({ title: 'Please fix publishing settings errors', variant: 'error' });
      return;
    }
    setConfigErrors({});
    setConfigDraft(validatePublishingConfig(configDraft).normalized);
    showToast({ title: 'Device publishing settings saved', variant: 'success' });
  };

  return (
    <EditorPage
      title="Publishing Access"
      description="Manage this device's encrypted GitHub key, PIN, and repository publishing settings."
    >
      {expiry.isExpired ? (
        <div className={styles.alertBox} role="alert">
          <Icon icon={ShieldAlert} size="sm" />
          <div>
            <strong>This GitHub key has expired.</strong> Ask the developer for a new key and
            click Replace key below.
          </div>
        </div>
      ) : expiry.isExpiringSoon ? (
        <div className={styles.alertBox} role="status">
          <Icon icon={AlertTriangle} size="sm" />
          <div>
            <strong>
              GitHub key expires in {String(expiry.daysRemaining ?? 0)} day(s).
            </strong>{' '}
            Ask the developer for a replacement key before it stops working.
          </div>
        </div>
      ) : null}

      <EditorSection title="Connected Key on This Device">
        <div className={styles.gridCards}>
          <div className={styles.statCard}>
            <Text size="xs" tone="muted" measure={false}>
              Key label
            </Text>
            <Text size="base" weight="semibold" measure={false}>
              {metadata?.label ?? 'Not configured'}
            </Text>
            <Text size="xs" tone="muted" measure={false}>
              Ends in: {metadata ? `••••${metadata.last4}` : '—'}
            </Text>
          </div>

          <div className={styles.statCard}>
            <Text size="xs" tone="muted" measure={false}>
              Connected repository &amp; host
            </Text>
            <Text size="base" weight="semibold" measure={false}>
              {activeConfig.owner}/{activeConfig.repo}
            </Text>
            <Text size="xs" tone="muted" measure={false}>
              Host: {activeConfig.host === 'cloudflare' ? 'Cloudflare Workers' : 'Vercel'} | Live
              branch: {activeConfig.liveBranch}
            </Text>
            <Text size="xs" tone="muted" measure={false}>
              Live URL: {getActiveLiveSiteUrl(activeConfig)}
            </Text>
          </div>

          <div className={styles.statCard}>
            <Text size="xs" tone="muted" measure={false}>
              Key expiry date
            </Text>
            {expiry.parsedDate ? (
              <Tag tone={expiry.isExpired || expiry.isExpiringSoon ? 'warning' : 'leaf'} size="sm">
                {expiry.parsedDate.toLocaleDateString()}
              </Tag>
            ) : (
              <Text size="sm" tone="muted" measure={false}>
                Not reported by GitHub
              </Text>
            )}
          </div>

          <div className={styles.statCard}>
            <Text size="xs" tone="muted" measure={false}>
              Last successful publish (this device)
            </Text>
            {lastPublish ? (
              <>
                <Text size="sm" weight="semibold" measure={false}>
                  {new Date(lastPublish.publishedAt).toLocaleString()}
                </Text>
                <Text size="xs" tone="muted" measure={false}>
                  {lastPublish.commitSha.slice(0, 7)} — {lastPublish.note || 'Published update'}
                </Text>
              </>
            ) : (
              <Text size="sm" tone="muted" measure={false}>
                No publishes recorded on this device yet.
              </Text>
            )}
          </div>
        </div>

        <FormActions>
          <Button
            variant="secondary"
            leftIcon={KeyRound}
            onClick={() => {
              setReplaceError(undefined);
              setReplaceModalOpen(true);
            }}
          >
            Replace key
          </Button>
          <Button
            variant="quiet"
            leftIcon={Trash2}
            onClick={() => setRemoveModalOpen(true)}
          >
            Remove key from this device
          </Button>
        </FormActions>
      </EditorSection>

      <EditorSection title="Change PIN">
        <form className={styles.stack} onSubmit={(e) => void handleChangePin(e)}>
          <div className={styles.gridTwo}>
            <Field label="Current 6-digit PIN" required>
              <TextInput
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={oldPin}
                onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Current PIN"
              />
            </Field>
            <Field label="New 6-digit PIN" required>
              <TextInput
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit PIN"
              />
            </Field>
            <Field label="Confirm new PIN" required error={pinError}>
              <TextInput
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={confirmNewPin}
                onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Re-enter new PIN"
              />
            </Field>
          </div>
          <FormActions>
            <Button type="submit" variant="primary" loading={changingPin}>
              Update PIN
            </Button>
          </FormActions>
        </form>
      </EditorSection>

      <EditorSection
        title="Publishing Settings"
        description="Defaults come from src/config/publishing.ts. Turn on Advanced only if the developer asks you to override settings for this device."
      >
        <div className={styles.stack}>
          <Switch
            checked={advancedOpen}
            onCheckedChange={setAdvancedOpen}
            label="Advanced (edit per-device repository and branch overrides)"
          />

          <form className={styles.stack} onSubmit={handleSaveConfig}>
            <div className={styles.gridTwo}>
              <Field label="Hosting provider" error={configErrors.host}>
                <Select
                  disabled={!advancedOpen}
                  value={configDraft.host}
                  options={[
                    { value: 'vercel', label: 'Vercel' },
                    { value: 'cloudflare', label: 'Cloudflare Workers' },
                  ]}
                  onChange={(e) => {
                    const nextHost = (
                      e.target.value === 'cloudflare' ? 'cloudflare' : 'vercel'
                    ) satisfies PublishingHost;
                    setConfigDraft({
                      ...configDraft,
                      host: nextHost,
                      liveSiteUrl: configDraft.liveSiteUrls[nextHost],
                    });
                  }}
                />
              </Field>
              <Field label="GitHub owner" error={configErrors.owner}>
                <TextInput
                  disabled={!advancedOpen}
                  value={configDraft.owner}
                  onChange={(e) => setConfigDraft({ ...configDraft, owner: e.target.value })}
                />
              </Field>
              <Field label="Repository name" error={configErrors.repo}>
                <TextInput
                  disabled={!advancedOpen}
                  value={configDraft.repo}
                  onChange={(e) => setConfigDraft({ ...configDraft, repo: e.target.value })}
                />
              </Field>
              <Field label="Code branch" error={configErrors.codeBranch}>
                <TextInput
                  disabled={!advancedOpen}
                  value={configDraft.codeBranch}
                  onChange={(e) => setConfigDraft({ ...configDraft, codeBranch: e.target.value })}
                />
              </Field>
              <Field label="Live branch" error={configErrors.liveBranch}>
                <TextInput
                  disabled={!advancedOpen}
                  value={configDraft.liveBranch}
                  onChange={(e) => setConfigDraft({ ...configDraft, liveBranch: e.target.value })}
                />
              </Field>
              <Field label="Publish branch prefix" error={configErrors.publishPrefix}>
                <TextInput
                  disabled={!advancedOpen}
                  value={configDraft.publishPrefix}
                  onChange={(e) =>
                    setConfigDraft({ ...configDraft, publishPrefix: e.target.value })
                  }
                />
              </Field>
              <Field label="Vercel live website URL" error={configErrors.vercelSiteUrl}>
                <TextInput
                  disabled={!advancedOpen}
                  value={configDraft.liveSiteUrls.vercel}
                  onChange={(e) => {
                    const nextUrls = { ...configDraft.liveSiteUrls, vercel: e.target.value };
                    setConfigDraft({
                      ...configDraft,
                      liveSiteUrls: nextUrls,
                      liveSiteUrl: nextUrls[configDraft.host],
                    });
                  }}
                />
              </Field>
              <Field label="Cloudflare live website URL" error={configErrors.cloudflareSiteUrl}>
                <TextInput
                  disabled={!advancedOpen}
                  value={configDraft.liveSiteUrls.cloudflare}
                  onChange={(e) => {
                    const nextUrls = { ...configDraft.liveSiteUrls, cloudflare: e.target.value };
                    setConfigDraft({
                      ...configDraft,
                      liveSiteUrls: nextUrls,
                      liveSiteUrl: nextUrls[configDraft.host],
                    });
                  }}
                />
              </Field>
            </div>

            {advancedOpen ? (
              <FormActions>
                <Button
                  type="button"
                  variant="quiet"
                  leftIcon={RotateCcw}
                  onClick={() => {
                    resetPublishingConfigOverride();
                    setConfigDraft(DEFAULT_PUBLISHING_CONFIG);
                    setConfigErrors({});
                    showToast({ title: 'Reset to default publishing settings', variant: 'info' });
                  }}
                >
                  Reset to defaults
                </Button>
                <Button type="submit" variant="primary">
                  Save settings on this device
                </Button>
              </FormActions>
            ) : null}
          </form>
        </div>
      </EditorSection>

      <EditorSection title="Help">
        <div className={styles.stack}>
          <div className={styles.alertBox}>
            <Icon icon={HelpCircle} size="sm" />
            <div className={styles.stack}>
              <div>
                <strong>Forgot your PIN:</strong> Click <em>Remove key from this device</em> above,
                then set up this device again using your GitHub key and a new 6-digit PIN.
              </div>
              <div>
                <strong>Lost or stolen device:</strong> Ask the developer right away to delete that
                key in GitHub so no one can publish from it.
              </div>
              <div>
                <strong>Key expiring soon:</strong> Ask the developer for a new fine-grained GitHub
                key, then click <em>Replace key</em> above.
              </div>
            </div>
          </div>
        </div>
      </EditorSection>

      <Modal
        open={replaceModalOpen}
        onClose={() => setReplaceModalOpen(false)}
        title="Replace GitHub key"
        description="Tests the new key against GitHub and encrypts it with your current PIN."
        size="sm"
      >
        <form className={styles.stack} onSubmit={(e) => void handleReplaceKey(e)}>
          <Field label="New GitHub key" required>
            <div className={styles.whatsappTestRow}>
              <TextInput
                type={showReplaceKey ? 'text' : 'password'}
                value={replaceKeyValue}
                onChange={(e) => setReplaceKeyValue(e.target.value)}
                placeholder="github_pat_..."
              />
              <IconButton
                icon={showReplaceKey ? EyeOff : Eye}
                aria-label={showReplaceKey ? 'Hide key' : 'Show key'}
                variant="secondary"
                size="md"
                onClick={() => setShowReplaceKey((prev) => !prev)}
              />
            </div>
          </Field>

          {replaceKeyValue.trim().length > 0 && !isFineGrainedPatFormat(replaceKeyValue) ? (
            <div className={styles.alertBox} role="status">
              <Icon icon={AlertTriangle} size="sm" />
              <span>
                This key does not start with &quot;github_pat_&quot;. Use a fine-grained GitHub
                key if possible.
              </span>
            </div>
          ) : null}

          <Field label="Current 6-digit PIN" required error={replaceError}>
            <TextInput
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={replacePin}
              onChange={(e) => setReplacePin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter current PIN"
            />
          </Field>

          <div className={styles.row}>
            <Button variant="secondary" onClick={() => setReplaceModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={replacingKey}>
              Test &amp; replace key
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={removeModalOpen}
        onClose={() => setRemoveModalOpen(false)}
        title="Remove GitHub key from this device?"
        description="This deletes the encrypted key from this browser and locks the admin console. Your published website and GitHub repository are not affected."
        size="sm"
      >
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setRemoveModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              void removeDeviceKey().then(() => {
                setRemoveModalOpen(false);
                showToast({ title: 'Key removed from this device', variant: 'info' });
              });
            }}
          >
            Remove key
          </Button>
        </div>
      </Modal>
    </EditorPage>
  );
}
