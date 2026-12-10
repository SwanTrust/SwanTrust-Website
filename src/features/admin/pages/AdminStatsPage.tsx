import { Field, Switch, TextArea, TextInput } from '@/components/ui';
import type { ImpactStat } from '@/content/schema';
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

export function AdminStatsPage() {
  const statsSection = useContentStore((s) => s.draft.statsSection);
  const stats = useContentStore((s) => s.draft.stats);
  const sections = useContentStore((s) => s.draft.sections);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const statsVisible = sections.find((sec) => sec.id === 'stats')?.visible ?? false;

  return (
    <EditorPage
      title="Impact Stats"
      description="Edit the animated counters and the non-numeric relief statement on the impact strip."
    >
      <EditorSection title="Section Visibility">
        <Switch
          checked={statsVisible}
          label="Show Community reach to date section on public website"
          onCheckedChange={(visible) =>
            updateDraft(
              (cur) => ({
                ...cur,
                sectionOrder:
                  visible && !cur.sectionOrder.includes('stats')
                    ? [
                        cur.sectionOrder[0] ?? 'hero',
                        'stats',
                        ...cur.sectionOrder.slice(1).filter((id) => id !== 'stats'),
                      ]
                    : cur.sectionOrder,
                sections: cur.sections.map((sec) =>
                  sec.id === 'stats' ? { ...sec, visible } : sec,
                ),
              }),
              'stats',
            )
          }
        />
      </EditorSection>

      <EditorSection title="Section Heading & Non-Numeric Statement">
        <Field label="Strip heading">
          <TextInput
            value={statsSection.heading}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  statsSection: { ...cur.statsSection, heading: e.target.value },
                }),
                'stats',
              )
            }
          />
        </Field>
        <Field label="Statement title">
          <TextInput
            value={statsSection.statementTitle}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  statsSection: { ...cur.statsSection, statementTitle: e.target.value },
                }),
                'stats',
              )
            }
          />
        </Field>
        <Field label="Statement description">
          <TextArea
            rows={3}
            value={statsSection.statementBody}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  statsSection: { ...cur.statsSection, statementBody: e.target.value },
                }),
                'stats',
              )
            }
          />
        </Field>
      </EditorSection>

      <EditorSection title="Animated Counter Items">
        <RepeaterList<ImpactStat>
          items={stats}
          addLabel="Add stat item"
          getItemTitle={(item) => `${item.value}${item.suffix ?? ''} — ${item.label}`}
          onAdd={() =>
            updateDraft(
              (cur) => ({
                ...cur,
                stats: [
                  ...cur.stats,
                  {
                    id: makeStableId('stat'),
                    value: '10',
                    numericValue: 10,
                    suffix: '+',
                    label: 'New metric',
                    detail: 'Describe this community milestone.',
                  },
                ],
              }),
              'stats',
            )
          }
          onDelete={(id) =>
            updateDraft((cur) => ({ ...cur, stats: removeArrayItemById(cur.stats, id) }), 'stats')
          }
          onMove={(from, to) =>
            updateDraft((cur) => ({ ...cur, stats: moveArrayItem(cur.stats, from, to) }), 'stats')
          }
          onDuplicate={(item) =>
            updateDraft(
              (cur) => ({ ...cur, stats: duplicateArrayItem(cur.stats, item, 'stat') }),
              'stats',
            )
          }
          renderItem={(item) => (
            <div className={styles.stack}>
              <div className={styles.gridTwo}>
                <Field
                  label="Number value"
                  hint="Integer used for CountUp animation."
                  required
                  error={!isNonEmptyText(item.value) ? 'Required.' : undefined}
                >
                  <TextInput
                    value={item.value}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const parsed = /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : undefined;
                      updateDraft(
                        (cur) => ({
                          ...cur,
                          stats: updateArrayItemById(cur.stats, item.id, (row) => ({
                            ...row,
                            value: raw,
                            numericValue: parsed,
                          })),
                        }),
                        'stats',
                      );
                    }}
                  />
                </Field>

                <Field label="Suffix (optional)" hint='Example: "+" or "k"'>
                  <TextInput
                    value={item.suffix ?? ''}
                    onChange={(e) =>
                      updateDraft(
                        (cur) => ({
                          ...cur,
                          stats: updateArrayItemById(cur.stats, item.id, (row) => ({
                            ...row,
                            suffix: e.target.value || undefined,
                          })),
                        }),
                        'stats',
                      )
                    }
                  />
                </Field>
              </div>

              <Field
                label="Label"
                required
                error={!isNonEmptyText(item.label) ? 'Label is required.' : undefined}
              >
                <TextInput
                  value={item.label}
                  onChange={(e) =>
                    updateDraft(
                      (cur) => ({
                        ...cur,
                        stats: updateArrayItemById(cur.stats, item.id, (row) => ({
                          ...row,
                          label: e.target.value,
                        })),
                      }),
                      'stats',
                    )
                  }
                />
              </Field>

              <Field label="Supporting detail">
                <TextInput
                  value={item.detail}
                  onChange={(e) =>
                    updateDraft(
                      (cur) => ({
                        ...cur,
                        stats: updateArrayItemById(cur.stats, item.id, (row) => ({
                          ...row,
                          detail: e.target.value,
                        })),
                      }),
                      'stats',
                    )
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
