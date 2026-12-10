import { ExternalLink } from 'lucide-react';
import { Button, Field, TextInput } from '@/components/ui';
import type { SiteSettings, SocialLink } from '@/content/schema';
import {
  duplicateArrayItem,
  makeStableId,
  moveArrayItem,
  removeArrayItemById,
  updateArrayItemById,
} from '@/lib/repeater';
import { isNonEmptyText, isValidEmailOrEmpty, isValidPhoneNumber } from '@/lib/validation';
import { buildGoogleMapsUrl, buildWhatsAppUrl, normalizeWhatsAppRecipient } from '@/lib/whatsapp';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, RepeaterList } from '../components';
import styles from './AdminPages.module.css';

export function AdminSiteSettingsPage() {
  const settings = useContentStore((s) => s.draft.settings);
  const copyrightLine = useContentStore((s) => s.draft.footer.copyrightLine);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const patchSettings = (patch: Partial<SiteSettings>) => {
    updateDraft((cur) => ({ ...cur, settings: { ...cur.settings, ...patch } }), 'contact');
  };

  const whatsappDigits = settings.whatsappNumber.replace(/\D/g, '');
  const whatsappValid = /^91[6-9]\d{9}$/.test(whatsappDigits);
  const effectiveMapsUrl = settings.googleMapsUrl.trim() || buildGoogleMapsUrl(settings.address);

  return (
    <EditorPage
      title="Site Settings"
      description="Core trust identity, address, phone numbers, WhatsApp desk, and footer copyright."
    >
      <EditorSection title="Trust Identity">
        <div className={styles.gridTwo}>
          <Field
            label="Trust full name"
            required
            error={!isNonEmptyText(settings.trustName, 3) ? 'Enter full trust name.' : undefined}
          >
            <TextInput
              value={settings.trustName}
              onChange={(e) => patchSettings({ trustName: e.target.value })}
            />
          </Field>
          <Field
            label="Short name (navbar)"
            required
            error={!isNonEmptyText(settings.shortName, 2) ? 'Enter short name.' : undefined}
          >
            <TextInput
              value={settings.shortName}
              onChange={(e) => patchSettings({ shortName: e.target.value })}
            />
          </Field>
          <Field
            label="Registration number"
            required
            error={!isNonEmptyText(settings.registrationNumber) ? 'Required.' : undefined}
          >
            <TextInput
              value={settings.registrationNumber}
              onChange={(e) => patchSettings({ registrationNumber: e.target.value })}
            />
          </Field>
          <Field label="Tagline" hint="Displayed beneath the headline in Hero.">
            <TextInput
              value={settings.tagline}
              onChange={(e) => patchSettings({ tagline: e.target.value })}
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title="Phone, WhatsApp & Email">
        <div className={styles.gridTwo}>
          <Field
            label="Trust telephone"
            hint="10-digit telephone shown on the site and tel: link."
            error={!isValidPhoneNumber(settings.phone) ? 'Enter 10 to 13 digits.' : undefined}
            required
          >
            <TextInput
              value={settings.phone}
              onChange={(e) => patchSettings({ phone: e.target.value })}
            />
          </Field>

          <Field
            label="WhatsApp enquiry number (with country code)"
            hint="Stored with country code and no + sign (e.g. 917995979999)."
            error={!whatsappValid ? 'Must start with 91 followed by 10 digits (6-9).' : undefined}
            required
          >
            <div className={styles.whatsappTestRow}>
              <TextInput
                value={settings.whatsappNumber}
                onChange={(e) =>
                  patchSettings({ whatsappNumber: e.target.value.replace(/\D/g, '') })
                }
                onBlur={() => {
                  const normalized = normalizeWhatsAppRecipient(settings.whatsappNumber);
                  if (normalized !== settings.whatsappNumber) {
                    patchSettings({ whatsappNumber: normalized });
                  }
                }}
              />
              <Button
                as="a"
                href={buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappDefaultMessage)}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                variant="secondary"
                rightIcon={ExternalLink}
                disabled={!whatsappValid}
              >
                Test link
              </Button>
            </div>
          </Field>

          <Field
            label="Email address (optional)"
            hint="Leave blank if the trust does not display a public email."
            error={
              !isValidEmailOrEmpty(settings.email) ? 'Enter a valid email address.' : undefined
            }
          >
            <TextInput
              type="email"
              value={settings.email}
              onChange={(e) => patchSettings({ email: e.target.value })}
              placeholder="contact@example.org"
            />
          </Field>

          <Field label="Default WhatsApp starter message">
            <TextInput
              value={settings.whatsappDefaultMessage}
              onChange={(e) => patchSettings({ whatsappDefaultMessage: e.target.value })}
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title="Office Address & Maps Link">
        <div className={styles.gridTwo}>
          <Field label="Street / Locality">
            <TextInput
              value={settings.address.line1}
              onChange={(e) =>
                patchSettings({ address: { ...settings.address, line1: e.target.value } })
              }
            />
          </Field>
          <Field label="City">
            <TextInput
              value={settings.address.city}
              onChange={(e) =>
                patchSettings({ address: { ...settings.address, city: e.target.value } })
              }
            />
          </Field>
          <Field label="Postal code">
            <TextInput
              value={settings.address.postalCode}
              onChange={(e) =>
                patchSettings({ address: { ...settings.address, postalCode: e.target.value } })
              }
            />
          </Field>
          <Field label="State">
            <TextInput
              value={settings.address.state}
              onChange={(e) =>
                patchSettings({ address: { ...settings.address, state: e.target.value } })
              }
            />
          </Field>
        </div>
        <Field
          label="Custom Google Maps link (optional)"
          hint="Leave blank to generate automatically from the address above."
        >
          <div className={styles.row}>
            <TextInput
              value={settings.googleMapsUrl}
              onChange={(e) => patchSettings({ googleMapsUrl: e.target.value })}
              placeholder={effectiveMapsUrl}
            />
            <Button
              as="a"
              href={effectiveMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="sm"
              variant="secondary"
              rightIcon={ExternalLink}
            >
              Test map
            </Button>
          </div>
        </Field>
      </EditorSection>

      <EditorSection title="Social Links & Copyright">
        <RepeaterList<SocialLink>
          items={settings.socialLinks}
          addLabel="Add social link"
          getItemTitle={(item) => item.label || 'Untitled link'}
          onAdd={() =>
            patchSettings({
              socialLinks: [
                ...settings.socialLinks,
                { id: makeStableId('social'), label: 'Community Page', url: 'https://' },
              ],
            })
          }
          onDelete={(id) =>
            patchSettings({ socialLinks: removeArrayItemById(settings.socialLinks, id) })
          }
          onMove={(from, to) =>
            patchSettings({ socialLinks: moveArrayItem(settings.socialLinks, from, to) })
          }
          onDuplicate={(item) =>
            patchSettings({
              socialLinks: duplicateArrayItem(settings.socialLinks, item, 'social'),
            })
          }
          renderItem={(item) => (
            <div className={styles.gridTwo}>
              <Field label="Label">
                <TextInput
                  value={item.label}
                  onChange={(e) =>
                    patchSettings({
                      socialLinks: updateArrayItemById(settings.socialLinks, item.id, (cur) => ({
                        ...cur,
                        label: e.target.value,
                      })),
                    })
                  }
                />
              </Field>
              <Field label="URL">
                <TextInput
                  value={item.url}
                  onChange={(e) =>
                    patchSettings({
                      socialLinks: updateArrayItemById(settings.socialLinks, item.id, (cur) => ({
                        ...cur,
                        url: e.target.value,
                      })),
                    })
                  }
                />
              </Field>
            </div>
          )}
        />

        <Field label="Footer copyright line" required>
          <TextInput
            value={copyrightLine}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  footer: { ...cur.footer, copyrightLine: e.target.value },
                }),
                'contact',
              )
            }
          />
        </Field>
      </EditorSection>
    </EditorPage>
  );
}
