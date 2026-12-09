import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { Container, Heading, Icon, Reveal, Section, Text } from '@/components/ui';
import type { ContactContent, SiteSettings } from '@/content/schema';
import { buildGoogleMapsUrl, buildTelUrl, formatPhoneDisplay } from '@/lib/whatsapp';
import { WhatsAppEnquiryForm } from './WhatsAppEnquiryForm';
import styles from './Contact.module.css';

export interface ContactProps {
  contact: ContactContent;
  settings: SiteSettings;
}

export function Contact({ contact, settings }: ContactProps) {
  const { address } = settings;
  const fullAddress = `${address.line1}, ${address.city} - ${address.postalCode}, ${address.state}, ${address.country}`;
  const mapsUrl =
    settings.googleMapsUrl.trim().length > 0
      ? settings.googleMapsUrl.trim()
      : buildGoogleMapsUrl(address);

  return (
    <Section
      id="contact"
      surface="mist"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="contact-heading"
    >
      <Container>
        <div className={styles.layout}>
          <Reveal className={styles.infoCol}>
            <Heading as="h2" id="contact-heading">
              {contact.heading}
            </Heading>
            <Text size="lg">{contact.intro}</Text>
            <Text size="sm" tone="muted">
              {contact.friendlyLine}
            </Text>

            <div className={styles.detailsList}>
              <div className={styles.detailItem}>
                <Icon icon={MapPin} size="md" className={styles.detailIcon} />
                <div className={styles.detailBody}>
                  <Text as="div" size="sm" weight="semibold" measure={false}>
                    Trust office
                  </Text>
                  <Text size="sm" tone="muted" measure={false}>
                    {fullAddress}
                  </Text>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.inlineLink}
                  >
                    <span>{contact.mapsLabel}</span>
                    <Icon icon={ExternalLink} size="xs" />
                  </a>
                </div>
              </div>

              <div className={styles.detailItem}>
                <Icon icon={Phone} size="md" className={styles.detailIcon} />
                <div className={styles.detailBody}>
                  <Text as="div" size="sm" weight="semibold" measure={false}>
                    {contact.enquiryPrompt}
                  </Text>
                  <a href={buildTelUrl(settings.phone)} className={styles.inlineLink}>
                    {formatPhoneDisplay(settings.phone)}
                  </a>
                </div>
              </div>

              <div className={styles.detailItem}>
                <Icon icon={Clock} size="md" className={styles.detailIcon} />
                <div className={styles.detailBody}>
                  <Text as="div" size="sm" weight="semibold" measure={false}>
                    Office hours
                  </Text>
                  <Text size="sm" tone="muted" measure={false}>
                    {contact.officeHours}
                  </Text>
                </div>
              </div>

              {settings.email.trim().length > 0 ? (
                <div className={styles.detailItem}>
                  <Icon icon={Mail} size="md" className={styles.detailIcon} />
                  <div className={styles.detailBody}>
                    <Text as="div" size="sm" weight="semibold" measure={false}>
                      Email
                    </Text>
                    <a href={`mailto:${settings.email.trim()}`} className={styles.inlineLink}>
                      {settings.email.trim()}
                    </a>
                  </div>
                </div>
              ) : null}
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <WhatsAppEnquiryForm
              contact={contact}
              whatsappNumber={settings.whatsappNumber}
              fallbackPhone={settings.phone}
            />
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}
