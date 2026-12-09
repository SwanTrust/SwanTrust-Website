import { Field, TextArea, TextInput } from '@/components/ui';
import type { FounderProfile } from '@/content/schema';
import {
  duplicateArrayItem,
  makeStableId,
  moveArrayItem,
  removeArrayItemById,
  updateArrayItemById,
} from '@/lib/repeater';
import { isNonEmptyText } from '@/lib/validation';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, ImageField, RepeaterList, RichTextLite } from '../components';
import styles from './AdminPages.module.css';

export function AdminFoundersPage() {
  const foundersSection = useContentStore((s) => s.draft.foundersSection);
  const founders = useContentStore((s) => s.draft.founders);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const setFounders = (next: FounderProfile[]) => {
    updateDraft((cur) => ({ ...cur, founders: next }), 'founders');
  };

  return (
    <EditorPage
      title="Founders & Trustees"
      description="Edit leadership profiles, biographies, portraits, highlights, and vision pull quotes."
    >
      <EditorSection title="Section Header">
        <div className={styles.gridTwo}>
          <Field label="Section heading">
            <TextInput
              value={foundersSection.heading}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    foundersSection: { ...cur.foundersSection, heading: e.target.value },
                  }),
                  'founders',
                )
              }
            />
          </Field>
          <Field label="Section intro">
            <TextInput
              value={foundersSection.intro}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    foundersSection: { ...cur.foundersSection, intro: e.target.value },
                  }),
                  'founders',
                )
              }
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title="Profiles">
        <RepeaterList<FounderProfile>
          items={founders}
          addLabel="Add founder or trustee"
          getItemTitle={(item) => `${item.name} — ${item.role}`}
          onAdd={() =>
            setFounders([
              ...founders,
              {
                id: makeStableId('founder'),
                name: 'New Trustee',
                role: 'Trustee',
                credentials: '',
                bio: 'Short biography.',
                highlights: [],
                image: { src: '', alt: 'Portrait placeholder' },
              },
            ])
          }
          onDelete={(id) => setFounders(removeArrayItemById(founders, id))}
          onMove={(from, to) => setFounders(moveArrayItem(founders, from, to))}
          onDuplicate={(item) =>
            setFounders(
              duplicateArrayItem(founders, item, 'founder', (copy) => ({
                ...copy,
                name: `${copy.name} (Copy)`,
              })),
            )
          }
          renderItem={(item) => (
            <div className={styles.stack}>
              <div className={styles.gridTwo}>
                <Field
                  label="Full name"
                  required
                  error={!isNonEmptyText(item.name) ? 'Name is required.' : undefined}
                >
                  <TextInput
                    value={item.name}
                    onChange={(e) =>
                      setFounders(
                        updateArrayItemById(founders, item.id, (row) => ({
                          ...row,
                          name: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
                <Field label="Role">
                  <TextInput
                    value={item.role}
                    onChange={(e) =>
                      setFounders(
                        updateArrayItemById(founders, item.id, (row) => ({
                          ...row,
                          role: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
              </div>

              <Field label="Credentials / Experience line">
                <TextInput
                  value={item.credentials}
                  onChange={(e) =>
                    setFounders(
                      updateArrayItemById(founders, item.id, (row) => ({
                        ...row,
                        credentials: e.target.value,
                      })),
                    )
                  }
                />
              </Field>

              <RichTextLite
                label="Biography"
                rows={4}
                value={item.bio}
                onChange={(bio) =>
                  setFounders(updateArrayItemById(founders, item.id, (row) => ({ ...row, bio })))
                }
              />

              <Field label="Highlights (one per line)">
                <TextArea
                  rows={3}
                  value={item.highlights.join('\n')}
                  onChange={(e) =>
                    setFounders(
                      updateArrayItemById(founders, item.id, (row) => ({
                        ...row,
                        highlights: e.target.value
                          .split(/\r?\n/)
                          .map((line) => line.trim())
                          .filter(Boolean),
                      })),
                    )
                  }
                />
              </Field>

              <Field label="Pull quote (optional)" hint="Rendered as a large editorial pull quote.">
                <TextArea
                  rows={2}
                  value={item.visionQuote ?? ''}
                  onChange={(e) =>
                    setFounders(
                      updateArrayItemById(founders, item.id, (row) => ({
                        ...row,
                        visionQuote: e.target.value.trim() ? e.target.value : undefined,
                      })),
                    )
                  }
                />
              </Field>

              <ImageField
                label="Portrait photograph"
                aspectRatio="4 / 5"
                value={item.image}
                onChange={(image) =>
                  setFounders(updateArrayItemById(founders, item.id, (row) => ({ ...row, image })))
                }
              />
            </div>
          )}
        />
      </EditorSection>
    </EditorPage>
  );
}
