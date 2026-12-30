import { useEffect, useState } from 'react';
import { ArrowRight, ShieldAlert, UploadCloud } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Heading, Icon, Tag, Text } from '@/components/ui';
import { getLastSuccessfulPublish } from '@/config/publishing';
import type { SectionId } from '@/content/schema';
import { listStoredImages } from '@/lib/imageDb';
import { getLocalStorageBytesUsed } from '@/lib/storage';
import { useContentStore } from '@/store/contentStore';
import { usePublishing } from '../publishingContextDef';
import { EditorPage, EditorSection } from '../components';
import styles from './AdminPages.module.css';

const SECTION_ROUTES: Record<SectionId, string> = {
  hero: '/admin/hero',
  moments: '/admin/moments',
  stats: '/admin/stats',
  about: '/admin/about',
  founders: '/admin/founders',
  services: '/admin/services',
  camps: '/admin/camps',
  outreach: '/admin/outreach',
  testimonials: '/admin/testimonials',
  gallery: '/admin/gallery',
  getInvolved: '/admin/get-involved',
  swanUpi: '/admin/swan-upi',
  contact: '/admin/contact-seo',
};

function formatDateTime(iso: string | undefined): string {
  if (!iso) return 'Not yet';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Not yet';
  return date.toLocaleString();
}

export function AdminOverviewPage() {
  const { draft, published, hasUnsavedChanges, sectionEditedAt } = useContentStore();
  const { isPublishing, openPublishModal } = usePublishing();
  const [mediaStats, setMediaStats] = useState({ count: 0, bytes: 0 });
  const localBytes = getLocalStorageBytesUsed();
  const lastPublish = getLastSuccessfulPublish();

  useEffect(() => {
    void listStoredImages()
      .then((items) => {
        const bytes = items.reduce((acc, item) => acc + item.bytes, 0);
        setMediaStats({ count: items.length, bytes });
      })
      .catch(() => undefined);
  }, []);

  const sampleTestimonials = draft.testimonials.filter((item) => item.isSample);
  const visibilityMap = new Map(draft.sections.map((s) => [s.id, s]));

  return (
    <EditorPage
      title="Workspace Overview"
      description="Monitor draft status, section edit history, consent flags, and pending media uploads."
      actions={
        hasUnsavedChanges ? (
          <Button
            size="sm"
            variant="primary"
            leftIcon={UploadCloud}
            disabled={isPublishing}
            onClick={openPublishModal}
          >
            Publish changes
          </Button>
        ) : undefined
      }
    >
      {sampleTestimonials.length > 0 ? (
        <div className={styles.alertBox} role="status">
          <Icon icon={ShieldAlert} size="sm" />
          <div>
            <strong>
              {sampleTestimonials.length} sample testimonial(s) require recorded consent:
            </strong>{' '}
            {sampleTestimonials.map((item) => item.context).join(', ')}. Update or remove the flag
            in <Link to="/admin/testimonials">Testimonials</Link> once consent is obtained.
          </div>
        </div>
      ) : null}

      <EditorSection title="Publishing & Storage Status">
        <div className={styles.gridCards}>
          <div className={styles.statCard}>
            <Text size="xs" tone="muted" measure={false}>
              Draft status
            </Text>
            <Tag tone={hasUnsavedChanges ? 'warning' : 'leaf'} size="md">
              {hasUnsavedChanges ? 'Unpublished edits' : 'In sync with live site'}
            </Tag>
            <Text size="xs" tone="muted" measure={false}>
              Live content updated: {formatDateTime(published.updatedAt)}
            </Text>
            {lastPublish ? (
              <Text size="xs" tone="muted" measure={false}>
                Last device publish: {formatDateTime(lastPublish.publishedAt)}
              </Text>
            ) : null}
          </div>

          <div className={styles.statCard}>
            <Text size="xs" tone="muted" measure={false}>
              LocalStorage draft
            </Text>
            <Heading as="h3" size="xl" tone="navy">
              {(localBytes / 1024).toFixed(1)} KB
            </Heading>
            <Text size="xs" tone="muted" measure={false}>
              Autosaved in this browser
            </Text>
          </div>

          <div className={styles.statCard}>
            <Text size="xs" tone="muted" measure={false}>
              Browser media (IndexedDB)
            </Text>
            <Heading as="h3" size="xl" tone="navy">
              {mediaStats.count} file(s)
            </Heading>
            <Text size="xs" tone="muted" measure={false}>
              {(mediaStats.bytes / 1024).toFixed(1)} KB compressed (uploaded on Publish)
            </Text>
          </div>
        </div>
      </EditorSection>

      <EditorSection
        title="Public Page Sections Checklist"
        description="Listed in your active sectionOrder with visibility, last edit time, and direct links."
      >
        <div className={styles.checklist}>
          {draft.sectionOrder.map((id) => {
            const section = visibilityMap.get(id);
            if (!section) return null;
            return (
              <div key={id} className={styles.checkRow}>
                <div className={styles.checkMeta}>
                  <Text as="span" size="sm" weight="semibold" measure={false}>
                    {section.label}
                  </Text>
                  <Tag tone={section.visible ? 'leaf' : 'neutral'} size="sm">
                    {section.visible ? 'Visible' : 'Hidden'}
                  </Tag>
                </div>
                <div className={styles.checkMeta}>
                  <Text as="span" size="xs" tone="muted" measure={false}>
                    Edited: {formatDateTime(sectionEditedAt[id])}
                  </Text>
                  <Link to={SECTION_ROUTES[id]} className={styles.quickLink}>
                    Edit <Icon icon={ArrowRight} size="xs" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </EditorSection>
    </EditorPage>
  );
}
