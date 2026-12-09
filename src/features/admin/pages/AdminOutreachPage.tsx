import { Field, Select, TextArea, TextInput } from '@/components/ui';
import type { OutreachCategory, OutreachPartner } from '@/content/schema';
import {
  duplicateArrayItem,
  makeStableId,
  moveArrayItem,
  removeArrayItemById,
  updateArrayItemById,
} from '@/lib/repeater';
import { isNonEmptyText } from '@/lib/validation';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, RepeaterList } from '../components';
import styles from './AdminPages.module.css';

export function AdminOutreachPage() {
  const outreachSection = useContentStore((s) => s.draft.outreachSection);
  const outreach = useContentStore((s) => s.draft.outreach);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const setOutreach = (next: OutreachPartner[]) => {
    updateDraft((cur) => ({ ...cur, outreach: next }), 'outreach');
  };

  return (
    <EditorPage
      title="Community Outreach"
      description="Manage the schools, colleges, and civic or walkers associations reached by the trust."
    >
      <EditorSection title="Section Header & Tier Labels">
        <Field label="Heading" required>
          <TextInput
            value={outreachSection.heading}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  outreachSection: { ...cur.outreachSection, heading: e.target.value },
                }),
                'outreach',
              )
            }
          />
        </Field>
        <Field label="Introductory text">
          <TextArea
            rows={2}
            value={outreachSection.intro}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  outreachSection: { ...cur.outreachSection, intro: e.target.value },
                }),
                'outreach',
              )
            }
          />
        </Field>
        <div className={styles.gridTwo}>
          <Field label="Institutions tier heading">
            <TextInput
              value={outreachSection.institutionsHeading}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    outreachSection: {
                      ...cur.outreachSection,
                      institutionsHeading: e.target.value,
                    },
                  }),
                  'outreach',
                )
              }
            />
          </Field>
          <Field label="Associations tier heading">
            <TextInput
              value={outreachSection.associationsHeading}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    outreachSection: {
                      ...cur.outreachSection,
                      associationsHeading: e.target.value,
                    },
                  }),
                  'outreach',
                )
              }
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title="Partner Institutions & Associations">
        <RepeaterList<OutreachPartner>
          items={outreach}
          addLabel="Add outreach partner"
          getItemTitle={(item) => `${item.name} (${item.location})`}
          onAdd={() =>
            setOutreach([
              ...outreach,
              {
                id: makeStableId('outreach'),
                name: 'New Institution or Association',
                location: 'Vijayawada',
                category: 'school',
                focus: 'Health awareness and preventive care session',
              },
            ])
          }
          onDelete={(id) => setOutreach(removeArrayItemById(outreach, id))}
          onMove={(from, to) => setOutreach(moveArrayItem(outreach, from, to))}
          onDuplicate={(item) => setOutreach(duplicateArrayItem(outreach, item, 'outreach'))}
          renderItem={(item) => (
            <div className={styles.stack}>
              <div className={styles.gridTwo}>
                <Field
                  label="Name"
                  required
                  error={!isNonEmptyText(item.name) ? 'Name is required.' : undefined}
                >
                  <TextInput
                    value={item.name}
                    onChange={(e) =>
                      setOutreach(
                        updateArrayItemById(outreach, item.id, (row) => ({
                          ...row,
                          name: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
                <Field label="Location">
                  <TextInput
                    value={item.location}
                    onChange={(e) =>
                      setOutreach(
                        updateArrayItemById(outreach, item.id, (row) => ({
                          ...row,
                          location: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
              </div>
              <div className={styles.gridTwo}>
                <Field label="Tier category">
                  <Select
                    value={item.category}
                    onChange={(e) =>
                      setOutreach(
                        updateArrayItemById(outreach, item.id, (row) => ({
                          ...row,
                          category: e.target.value as OutreachCategory,
                        })),
                      )
                    }
                    options={[
                      { value: 'school', label: 'School' },
                      { value: 'college', label: 'College' },
                      { value: 'association', label: 'Civic / Walkers Association' },
                    ]}
                  />
                </Field>
                <Field label="Programme focus">
                  <TextInput
                    value={item.focus}
                    onChange={(e) =>
                      setOutreach(
                        updateArrayItemById(outreach, item.id, (row) => ({
                          ...row,
                          focus: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
              </div>
            </div>
          )}
        />
      </EditorSection>
    </EditorPage>
  );
}
