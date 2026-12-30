import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, RefreshCw } from 'lucide-react';
import { Button, Field, Icon, Text, TextArea, TextInput, useToast } from '@/components/ui';
import type { SwanUpiContent } from '@/content/schema';
import { buildUpiPaymentLinkFromId, isValidUpiId, isValidUpiPaymentLink } from '@/lib/upi';
import { isNonEmptyText } from '@/lib/validation';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, ImageField } from '../components';
import styles from './AdminPages.module.css';

export function AdminSwanUpiPage() {
  const swanUpi = useContentStore((s) => s.draft.swanUpi);
  const publishedSwanUpi = useContentStore((s) => s.published.swanUpi);
  const updateDraft = useContentStore((s) => s.updateDraft);
  const { showToast } = useToast();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [identityEdited, setIdentityEdited] = useState(false);

  const patchSwanUpi = (patch: Partial<SwanUpiContent>) => {
    updateDraft((cur) => ({ ...cur, swanUpi: { ...cur.swanUpi, ...patch } }), 'swanUpi');
  };

  const upiIdError = !isValidUpiId(swanUpi.upiId)
    ? 'Enter a valid UPI ID in the format name@bank (for example swan1@indianbk).'
    : undefined;

  const upiPaymentLinkError = !isValidUpiPaymentLink(swanUpi.upiPaymentLink)
    ? 'Payment link must start with "upi://pay?".'
    : undefined;

  const showRebuildButton =
    identityEdited ||
    swanUpi.upiId !== publishedSwanUpi.upiId ||
    swanUpi.payeeName !== publishedSwanUpi.payeeName;

  const handleRebuildLink = () => {
    const nextLink = buildUpiPaymentLinkFromId(swanUpi.upiId, swanUpi.payeeName);
    patchSwanUpi({ upiPaymentLink: nextLink });
    showToast({
      title: 'Payment link rebuilt',
      description: 'Updated upiPaymentLink using the current UPI ID and payee name.',
      variant: 'success',
    });
  };

  return (
    <EditorPage
      title="Swan UPI"
      description="Edit the UPI QR code, trust UPI ID, button text, and mobile payment link for the Swan UPI donation section."
    >
      <div className={styles.alertBox} role="note">
        <Icon icon={AlertTriangle} size="sm" aria-hidden="true" />
        <Text size="sm" measure={false}>
          After changing the UPI ID or QR image, test it with a {'\u20B9'}1 payment before telling
          donors.
        </Text>
      </div>

      <EditorSection title="Section Copy">
        <Field
          label="Heading"
          required
          error={!isNonEmptyText(swanUpi.heading) ? 'Heading is required.' : undefined}
        >
          <TextInput
            value={swanUpi.heading}
            onChange={(e) => patchSwanUpi({ heading: e.target.value })}
          />
        </Field>

        <Field label="Description">
          <TextArea
            rows={3}
            value={swanUpi.description}
            onChange={(e) => patchSwanUpi({ description: e.target.value })}
          />
        </Field>

        <Field
          label="Button label"
          required
          error={!isNonEmptyText(swanUpi.buttonLabel) ? 'Button label is required.' : undefined}
        >
          <TextInput
            value={swanUpi.buttonLabel}
            onChange={(e) => patchSwanUpi({ buttonLabel: e.target.value })}
          />
        </Field>
      </EditorSection>

      <EditorSection title="QR Code & UPI ID">
        <ImageField
          label="UPI QR Code Image"
          value={swanUpi.qrImage}
          onChange={(qrImage) => patchSwanUpi({ qrImage })}
          aspectRatio="1 / 1"
          sizeHint="PNG or WebP, max 2 MB. Processed lossless (at least 600px) so the QR code stays sharp."
          pipelineOptions={{ lossless: true, minThumbLongEdge: 600 }}
        />

        <div className={styles.gridTwo}>
          <Field label="UPI ID" required error={upiIdError}>
            <TextInput
              value={swanUpi.upiId}
              onChange={(e) => {
                setIdentityEdited(true);
                patchSwanUpi({ upiId: e.target.value });
              }}
              placeholder="swan1@indianbk"
            />
          </Field>

          <Field
            label="Payee name"
            required
            error={!isNonEmptyText(swanUpi.payeeName) ? 'Payee name is required.' : undefined}
          >
            <TextInput
              value={swanUpi.payeeName}
              onChange={(e) => {
                setIdentityEdited(true);
                patchSwanUpi({ payeeName: e.target.value });
              }}
            />
          </Field>
        </div>

        {showRebuildButton ? (
          <div className={styles.row}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={RefreshCw}
              onClick={handleRebuildLink}
            >
              Rebuild payment link from UPI ID
            </Button>
          </div>
        ) : null}
      </EditorSection>

      <EditorSection title="Advanced">
        <div className={styles.stack}>
          <div className={styles.row}>
            <Button
              type="button"
              variant="quiet"
              size="sm"
              leftIcon={advancedOpen ? ChevronDown : ChevronRight}
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpen((prev) => !prev)}
            >
              {advancedOpen ? 'Hide Advanced' : 'Show Advanced'}
            </Button>
          </div>

          {advancedOpen ? (
            <Field
              label="UPI payment link"
              hint="The link inside the bank QR code. Change it only if the bank gives you a new QR."
              error={upiPaymentLinkError}
            >
              <TextArea
                rows={3}
                value={swanUpi.upiPaymentLink}
                onChange={(e) => patchSwanUpi({ upiPaymentLink: e.target.value })}
              />
            </Field>
          ) : null}
        </div>
      </EditorSection>
    </EditorPage>
  );
}
