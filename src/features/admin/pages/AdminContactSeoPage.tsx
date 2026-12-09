import { Field, TextArea, TextInput } from '@/components/ui';
import type { ContactContent, FooterContent, SeoSettings } from '@/content/schema';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, ImageField } from '../components';
import styles from './AdminPages.module.css';

export function AdminContactSeoPage() {
  const { contact, footer, seo } = useContentStore((s) => s.draft);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const patchContact = (patch: Partial<ContactContent>) => {
    updateDraft((cur) => ({ ...cur, contact: { ...cur.contact, ...patch } }), 'contact');
  };

  const patchFooter = (patch: Partial<FooterContent>) => {
    updateDraft((cur) => ({ ...cur, footer: { ...cur.footer, ...patch } }), 'contact');
  };

  const patchSeo = (patch: Partial<SeoSettings>) => {
    updateDraft((cur) => ({ ...cur, seo: { ...cur.seo, ...patch } }), 'contact');
  };

  return (
    <EditorPage
      title="Contact, Footer & SEO"
      description="Edit contact section labels, WhatsApp enquiry confirmation text, footer copy, and SEO/Open Graph tags."
    >
      <EditorSection title="Contact Section & Enquiry Form Copy">
        <div className={styles.gridTwo}>
          <Field label="Contact heading">
            <TextInput
              value={contact.heading}
              onChange={(e) => patchContact({ heading: e.target.value })}
            />
          </Field>
          <Field label="Office hours">
            <TextInput
              value={contact.officeHours}
              onChange={(e) => patchContact({ officeHours: e.target.value })}
            />
          </Field>
          <Field label="Maps link label">
            <TextInput
              value={contact.mapsLabel}
              onChange={(e) => patchContact({ mapsLabel: e.target.value })}
            />
          </Field>
          <Field label="Telephone label">
            <TextInput
              value={contact.enquiryPrompt}
              onChange={(e) => patchContact({ enquiryPrompt: e.target.value })}
            />
          </Field>
          <Field label="Form heading">
            <TextInput
              value={contact.formHeading}
              onChange={(e) => patchContact({ formHeading: e.target.value })}
            />
          </Field>
          <Field label="Submit button label">
            <TextInput
              value={contact.formSubmitLabel}
              onChange={(e) => patchContact({ formSubmitLabel: e.target.value })}
            />
          </Field>
        </div>

        <Field label="Introductory copy">
          <TextArea
            rows={2}
            value={contact.intro}
            onChange={(e) => patchContact({ intro: e.target.value })}
          />
        </Field>
        <Field label="Friendly supporting line">
          <TextInput
            value={contact.friendlyLine}
            onChange={(e) => patchContact({ friendlyLine: e.target.value })}
          />
        </Field>
        <div className={styles.gridTwo}>
          <Field label="Confirmation title">
            <TextInput
              value={contact.confirmationTitle}
              onChange={(e) => patchContact({ confirmationTitle: e.target.value })}
            />
          </Field>
          <Field label="Popup blocked fallback button label">
            <TextInput
              value={contact.popupFallbackLabel}
              onChange={(e) => patchContact({ popupFallbackLabel: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Confirmation message">
          <TextArea
            rows={2}
            value={contact.confirmationBody}
            onChange={(e) => patchContact({ confirmationBody: e.target.value })}
          />
        </Field>
      </EditorSection>

      <EditorSection title="Footer Text">
        <Field label="Footer summary">
          <TextArea
            rows={2}
            value={footer.summary}
            onChange={(e) => patchFooter({ summary: e.target.value })}
          />
        </Field>
        <div className={styles.gridTwo}>
          <Field label="Registration line">
            <TextInput
              value={footer.registrationLine}
              onChange={(e) => patchFooter({ registrationLine: e.target.value })}
            />
          </Field>
          <Field label="Copyright line">
            <TextInput
              value={footer.copyrightLine}
              onChange={(e) => patchFooter({ copyrightLine: e.target.value })}
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title="SEO & Open Graph Metadata">
        <Field label="Browser page title">
          <TextInput value={seo.title} onChange={(e) => patchSeo({ title: e.target.value })} />
        </Field>
        <Field label="Meta description">
          <TextArea
            rows={2}
            value={seo.description}
            onChange={(e) => patchSeo({ description: e.target.value })}
          />
        </Field>
        <Field label="Open Graph title">
          <TextInput value={seo.ogTitle} onChange={(e) => patchSeo({ ogTitle: e.target.value })} />
        </Field>
        <Field label="Open Graph description">
          <TextArea
            rows={2}
            value={seo.ogDescription}
            onChange={(e) => patchSeo({ ogDescription: e.target.value })}
          />
        </Field>
        <ImageField
          label="Open Graph social share image"
          value={seo.ogImage}
          onChange={(ogImage) => patchSeo({ ogImage })}
        />
      </EditorSection>
    </EditorPage>
  );
}
