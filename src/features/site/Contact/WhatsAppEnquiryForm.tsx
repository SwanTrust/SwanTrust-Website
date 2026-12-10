import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Send } from 'lucide-react';
import { Button, Field, Heading, Icon, Text, TextArea, TextInput } from '@/components/ui';
import type { ContactContent } from '@/content/schema';
import { cn } from '@/lib/cn';
import {
  buildEnquiryMessage,
  buildTelUrl,
  buildWhatsAppUrl,
  ENQUIRY_LIMITS,
  formatPhoneDisplay,
  hasValidWhatsAppRecipient,
  validateEnquiryForm,
  type EnquiryValidationResult,
} from '@/lib/whatsapp';
import { useEnquiryStore } from '@/store/enquiryStore';
import styles from './Contact.module.css';

interface WhatsAppEnquiryFormProps {
  contact: ContactContent;
  whatsappNumber: string;
  fallbackPhone: string;
}

export function WhatsAppEnquiryForm({
  contact,
  whatsappNumber,
  fallbackPhone,
}: WhatsAppEnquiryFormProps) {
  const prefillMessage = useEnquiryStore((state) => state.prefillMessage);
  const prefillSource = useEnquiryStore((state) => state.prefillSource);
  const prefillNonce = useEnquiryStore((state) => state.prefillNonce);
  const clearPrefill = useEnquiryStore((state) => state.clearPrefill);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [query, setQuery] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<EnquiryValidationResult['errors']>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedState, setSubmittedState] = useState<{
    url: string;
    popupBlocked: boolean;
  } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const mobileRef = useRef<HTMLInputElement>(null);
  const queryRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (prefillNonce > 0 && prefillMessage.trim().length > 0) {
      setQuery(prefillMessage);
      setSubmittedState(null);
      setErrors((prev) => ({ ...prev, query: undefined }));
      const timer = window.setTimeout(() => nameRef.current?.focus(), 250);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [prefillMessage, prefillNonce]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    // Silent no-op for automated honeypot submissions.
    if (honeypot.trim().length > 0) {
      return;
    }

    setIsSubmitting(true);
    const result = validateEnquiryForm({ name, mobile, query });

    if (!result.valid) {
      setErrors(result.errors);
      setIsSubmitting(false);
      if (result.errors.name) nameRef.current?.focus();
      else if (result.errors.mobile) mobileRef.current?.focus();
      else if (result.errors.query) queryRef.current?.focus();
      return;
    }

    setErrors({});
    const message = buildEnquiryMessage(result.normalized);
    const url = buildWhatsAppUrl(whatsappNumber, message);
    const popup = window.open(url, '_blank', 'noopener,noreferrer');

    setSubmittedState({ url, popupBlocked: popup === null });
    setName('');
    setMobile('');
    setQuery('');
    clearPrefill();
    setIsSubmitting(false);
  };

  const queryLength = query.trim().length;
  const overQueryLimit = queryLength > ENQUIRY_LIMITS.queryMax;
  const whatsappAvailable = hasValidWhatsAppRecipient(whatsappNumber);

  return (
    <div className={styles.formPanel}>
      <Heading as="h3" size="xl" tone="navy">
        {contact.formHeading}
      </Heading>

      {prefillSource ? (
        <div role="status" className={styles.prefillNotice}>
          <span>
            Enquiry pre-filled for <strong>{prefillSource}</strong>
          </span>
          <Button
            variant="link"
            onClick={() => {
              clearPrefill();
              setQuery('');
            }}
          >
            Clear
          </Button>
        </div>
      ) : null}

      {!whatsappAvailable ? (
        <div role="status" className={styles.confirmation}>
          <Text size="sm" tone="default" measure={false}>
            The WhatsApp enquiry desk number is currently unavailable. Please call the trust
            telephone directly at{' '}
            <a href={buildTelUrl(fallbackPhone)}>{formatPhoneDisplay(fallbackPhone)}</a>.
          </Text>
        </div>
      ) : null}

      {submittedState ? (
        <div role="status" className={styles.confirmation}>
          <div className={styles.confirmationHeader}>
            <Icon icon={CheckCircle2} size="sm" />
            <span>{contact.confirmationTitle}</span>
          </div>
          <Text size="sm" tone="default" measure={false}>
            {contact.confirmationBody}
          </Text>
          {submittedState.popupBlocked ? (
            <div>
              <Button
                as="a"
                href={submittedState.url}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                rightIcon={ExternalLink}
              >
                {contact.popupFallbackLabel}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <div className={styles.honeypot} aria-hidden="true">
          <label htmlFor="enquiry-company-website">Website</label>
          <input
            id="enquiry-company-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </div>

        <Field label="Full name" error={errors.name} required>
          <TextInput
            ref={nameRef}
            name="fullName"
            autoComplete="name"
            placeholder="Your full name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
          />
        </Field>

        <Field
          label="Mobile number"
          hint="10-digit Indian mobile number (spaces, hyphens, or +91 accepted)."
          error={errors.mobile}
          required
        >
          <TextInput
            ref={mobileRef}
            name="mobile"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            value={mobile}
            onChange={(event) => {
              setMobile(event.target.value);
              if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: undefined }));
            }}
          />
        </Field>

        <Field
          label="Query"
          hint="Please share your enquiry, camp venue suggestion, or how you would like to volunteer."
          error={errors.query}
          required
        >
          <TextArea
            ref={queryRef}
            name="query"
            rows={4}
            placeholder="Write your enquiry here (10 to 600 characters)"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (errors.query) setErrors((prev) => ({ ...prev, query: undefined }));
            }}
          />
        </Field>

        <div
          aria-live="polite"
          className={cn(styles.queryMeta, overQueryLimit && styles.queryMetaWarn)}
        >
          {queryLength} / {ENQUIRY_LIMITS.queryMax} characters
        </div>

        <div className={styles.submitRow}>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            disabled={!whatsappAvailable}
            rightIcon={Send}
          >
            {contact.formSubmitLabel}
          </Button>
        </div>
      </form>
    </div>
  );
}
