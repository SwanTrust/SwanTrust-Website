import { AlertTriangle } from 'lucide-react';
import { Field, Select, Switch, Tag, TextArea, TextInput } from '@/components/ui';
import type { MomentStripItem, MomentsDirection, MomentsSpeed, SectionId } from '@/content/schema';
import {
  duplicateArrayItem,
  makeStableId,
  moveArrayItem,
  removeArrayItemById,
  updateArrayItemById,
} from '@/lib/repeater';
import { isNonEmptyText } from '@/lib/validation';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, ImageField, RepeaterList } from '../components';
import styles from './AdminPages.module.css';

export function AdminMomentsPage() {
  const moments = useContentStore((s) => s.draft.moments);
  const sections = useContentStore((s) => s.draft.sections);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const momentsSectionConfig = sections.find((sec) => sec.id === 'moments');
  const isVisible = momentsSectionConfig?.visible ?? true;
  const missingAltCount = moments.items.filter((item) => item.image.alt.trim().length === 0).length;

  const setItems = (items: MomentStripItem[]) => {
    updateDraft((cur) => ({ ...cur, moments: { ...cur.moments, items } }), 'moments');
  };

  return (
    <EditorPage
      title="Moments of Care"
      description="Manage the continuous horizontal image strip, scroll speed, direction, captions, and alt text."
    >
      {missingAltCount > 0 ? (
        <div className={styles.alertBox} role="status">
          <AlertTriangle size={18} />
          <div>
            <strong>{missingAltCount} strip image(s) missing alt text.</strong> Descriptive alt text
            is required for keyboard users, screen readers, and image placeholders.
          </div>
        </div>
      ) : null}

      <EditorSection title="Strip Settings & Copy">
        <Switch
          checked={isVisible}
          label="Show Moments of care section on public website"
          onCheckedChange={(visible) =>
            updateDraft((cur) => {
              const nextOrder: SectionId[] =
                visible && !cur.sectionOrder.includes('moments')
                  ? [
                      cur.sectionOrder[0] ?? 'hero',
                      'moments',
                      ...cur.sectionOrder.slice(1).filter((id) => id !== 'moments'),
                    ]
                  : cur.sectionOrder;
              return {
                ...cur,
                sectionOrder: nextOrder,
                sections: cur.sections.map((sec) =>
                  sec.id === 'moments' ? { ...sec, visible } : sec,
                ),
              };
            }, 'moments')
          }
        />

        <div className={styles.gridTwo}>
          <Field
            label="Section heading"
            error={!isNonEmptyText(moments.heading) ? 'Heading is required.' : undefined}
            required
          >
            <TextInput
              value={moments.heading}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    moments: { ...cur.moments, heading: e.target.value },
                  }),
                  'moments',
                )
              }
            />
          </Field>

          <Field label="Scroll speed">
            <Select
              value={moments.speed}
              options={[
                { value: 'slow', label: 'Slow (56s loop)' },
                { value: 'normal', label: 'Normal (40s loop)' },
                { value: 'fast', label: 'Fast (26s loop)' },
              ]}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    moments: { ...cur.moments, speed: e.target.value as MomentsSpeed },
                  }),
                  'moments',
                )
              }
            />
          </Field>
        </div>

        <div className={styles.gridTwo}>
          <Field label="Optional subtitle">
            <TextArea
              rows={2}
              value={moments.subtitle}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    moments: { ...cur.moments, subtitle: e.target.value },
                  }),
                  'moments',
                )
              }
            />
          </Field>

          <Field label="Scroll direction">
            <Select
              value={moments.direction}
              options={[
                { value: 'left', label: 'Right to left (Left)' },
                { value: 'right', label: 'Left to right (Right)' },
              ]}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    moments: { ...cur.moments, direction: e.target.value as MomentsDirection },
                  }),
                  'moments',
                )
              }
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title={`Strip Images (${String(moments.items.length)})`}>
        <RepeaterList<MomentStripItem>
          items={moments.items}
          defaultCollapsed
          addLabel="Add strip photo"
          emptyMessage="No strip photos yet. Add photos below using /images/... paths or browser uploads."
          getItemTitle={(item) =>
            `${item.caption || item.image.alt || 'Untitled strip photo'}${item.image.alt.trim().length === 0 ? ' [Alt text missing]' : ''}`
          }
          onAdd={() =>
            setItems([
              ...moments.items,
              {
                id: makeStableId('moment'),
                caption: 'Community health initiative in Vijayawada',
                image: { src: '', alt: '' },
              },
            ])
          }
          onDelete={(id) => setItems(removeArrayItemById(moments.items, id))}
          onMove={(from, to) => setItems(moveArrayItem(moments.items, from, to))}
          onDuplicate={(item) => setItems(duplicateArrayItem(moments.items, item, 'moment'))}
          renderItem={(item) => {
            const altMissing = !isNonEmptyText(item.image.alt);
            return (
              <div className={styles.stack}>
                {altMissing ? (
                  <Tag tone="warning" size="sm" icon={AlertTriangle}>
                    Alt text is missing for this image
                  </Tag>
                ) : null}

                <Field
                  label="Caption"
                  hint="Displayed over the bottom edge of the photo and in the full-screen lightbox."
                >
                  <TextInput
                    value={item.caption}
                    onChange={(e) =>
                      setItems(
                        updateArrayItemById(moments.items, item.id, (row) => ({
                          ...row,
                          caption: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>

                <ImageField
                  label="Strip photograph"
                  aspectRatio="16 / 9"
                  value={item.image}
                  onChange={(image) =>
                    setItems(
                      updateArrayItemById(moments.items, item.id, (row) => ({ ...row, image })),
                    )
                  }
                />
              </div>
            );
          }}
        />
      </EditorSection>
    </EditorPage>
  );
}
