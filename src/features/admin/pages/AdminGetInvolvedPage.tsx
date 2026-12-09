import { Field, TextArea, TextInput } from '@/components/ui';
import type { InvolvementWay } from '@/content/schema';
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

export function AdminGetInvolvedPage() {
  const getInvolved = useContentStore((s) => s.draft.getInvolved);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const patchGetInvolved = (patch: Partial<typeof getInvolved>) => {
    updateDraft(
      (cur) => ({ ...cur, getInvolved: { ...cur.getInvolved, ...patch } }),
      'getInvolved',
    );
  };

  return (
    <EditorPage
      title="Get Involved"
      description="Edit the three involvement rows, their contact prefill messages, and the online giving notice."
    >
      <EditorSection title="Section Header & Giving Note">
        <Field label="Heading" required>
          <TextInput
            value={getInvolved.heading}
            onChange={(e) => patchGetInvolved({ heading: e.target.value })}
          />
        </Field>
        <Field label="Introductory text">
          <TextArea
            rows={2}
            value={getInvolved.intro}
            onChange={(e) => patchGetInvolved({ intro: e.target.value })}
          />
        </Field>
        <Field label="Quiet giving notice" hint="Displayed below the three rows (no payment UI).">
          <TextInput
            value={getInvolved.onlineGivingNote}
            onChange={(e) => patchGetInvolved({ onlineGivingNote: e.target.value })}
          />
        </Field>
      </EditorSection>

      <EditorSection title="Involvement Rows">
        <RepeaterList<InvolvementWay>
          items={getInvolved.ways}
          addLabel="Add involvement row"
          getItemTitle={(item) => item.title || 'Untitled row'}
          onAdd={() =>
            patchGetInvolved({
              ways: [
                ...getInvolved.ways,
                {
                  id: makeStableId('involve'),
                  title: 'Support an initiative',
                  description: 'Describe how supporters can participate.',
                  actionLabel: 'Enquire now',
                  whatsappPrefill: 'Hello SWAN Trust, I would like to connect regarding your work.',
                },
              ],
            })
          }
          onDelete={(id) => patchGetInvolved({ ways: removeArrayItemById(getInvolved.ways, id) })}
          onMove={(from, to) =>
            patchGetInvolved({ ways: moveArrayItem(getInvolved.ways, from, to) })
          }
          onDuplicate={(item) =>
            patchGetInvolved({ ways: duplicateArrayItem(getInvolved.ways, item, 'involve') })
          }
          renderItem={(item) => (
            <div className={styles.stack}>
              <div className={styles.gridTwo}>
                <Field
                  label="Row title"
                  required
                  error={!isNonEmptyText(item.title) ? 'Title required.' : undefined}
                >
                  <TextInput
                    value={item.title}
                    onChange={(e) =>
                      patchGetInvolved({
                        ways: updateArrayItemById(getInvolved.ways, item.id, (row) => ({
                          ...row,
                          title: e.target.value,
                        })),
                      })
                    }
                  />
                </Field>
                <Field
                  label="Action button label"
                  required
                  error={!isNonEmptyText(item.actionLabel) ? 'Button label required.' : undefined}
                >
                  <TextInput
                    value={item.actionLabel}
                    onChange={(e) =>
                      patchGetInvolved({
                        ways: updateArrayItemById(getInvolved.ways, item.id, (row) => ({
                          ...row,
                          actionLabel: e.target.value,
                        })),
                      })
                    }
                  />
                </Field>
              </div>
              <Field label="Description">
                <TextArea
                  rows={2}
                  value={item.description}
                  onChange={(e) =>
                    patchGetInvolved({
                      ways: updateArrayItemById(getInvolved.ways, item.id, (row) => ({
                        ...row,
                        description: e.target.value,
                      })),
                    })
                  }
                />
              </Field>
              <Field
                label="Prefilled starter message"
                hint="Copied into the Contact query field when the visitor clicks this action button."
              >
                <TextArea
                  rows={2}
                  value={item.whatsappPrefill}
                  onChange={(e) =>
                    patchGetInvolved({
                      ways: updateArrayItemById(getInvolved.ways, item.id, (row) => ({
                        ...row,
                        whatsappPrefill: e.target.value,
                      })),
                    })
                  }
                />
              </Field>
            </div>
          )}
        />
      </EditorSection>
    </EditorPage>
  );
}
