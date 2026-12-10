import { useEffect, useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { Button, Field, Heading, SmartImage, Tag, TextInput } from '@/components/ui';
import type { ImageAsset } from '@/content/schema';
import styles from '../AdminShell.module.css';
import { getLockoutStatus, verifyAdminPasscode } from './adminAuth';

interface AdminPasscodeGateProps {
  trustName: string;
  logoImage: ImageAsset;
  onAuthenticated: () => void;
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(1, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins)}m ${String(secs).padStart(2, '0')}s`;
}

export function AdminPasscodeGate({
  trustName,
  logoImage,
  onAuthenticated,
}: AdminPasscodeGateProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [lockout, setLockout] = useState(() => getLockoutStatus());

  useEffect(() => {
    if (!lockout.isLocked) return undefined;
    const timer = window.setInterval(() => setLockout(getLockoutStatus()), 1000);
    return () => window.clearInterval(timer);
  }, [lockout.isLocked]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || lockout.isLocked) return;

    if (passcode.trim().length === 0) {
      setError('Please enter the admin passcode.');
      return;
    }

    setSubmitting(true);
    const result = await verifyAdminPasscode(passcode);
    setSubmitting(false);

    if (result.ok) {
      setPasscode('');
      onAuthenticated();
      return;
    }

    setLockout(getLockoutStatus());
    if (result.locked) {
      setError(`Too many failed attempts. Locked for ${formatRemaining(result.remainingMs)}.`);
    } else {
      setError(`Incorrect passcode. ${String(result.attemptsLeft)} attempt(s) remaining.`);
    }
  };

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
        </div>

        <form className={styles.gateForm} onSubmit={(e) => void handleSubmit(e)}>
          <Field
            label="Admin passcode"
            error={lockout.isLocked ? `Locked for ${formatRemaining(lockout.remainingMs)}.` : error}
            required
          >
            <TextInput
              type="password"
              autoComplete="current-password"
              value={passcode}
              disabled={lockout.isLocked}
              onChange={(event) => {
                setPasscode(event.target.value);
                if (error) setError(undefined);
              }}
              placeholder="Enter passcode"
            />
          </Field>

          <Button type="submit" variant="primary" loading={submitting} disabled={lockout.isLocked}>
            Unlock workspace
          </Button>
        </form>
      </div>
    </div>
  );
}
