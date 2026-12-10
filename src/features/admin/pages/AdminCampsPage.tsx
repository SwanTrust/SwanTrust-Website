import { useEffect, useState } from 'react';
import { Field, Select, Switch, TextArea, TextInput } from '@/components/ui';
import type { CampRecord, CampStatus } from '@/content/schema';
import { MAX_HOME_CAMP_LIMIT, MIN_HOME_CAMP_LIMIT, normalizeHomeCampLimit } from '@/lib/camps';
import {
  duplicateArrayItem,
  makeStableId,
  moveArrayItem,
  removeArrayItemById,
  updateArrayItemById,
} from '@/lib/repeater';
import { isNonEmptyText } from '@/lib/validation';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, RepeaterList, RichTextLite } from '../components';
import styles from './AdminPages.module.css';
import { CampPhotosEditor } from './CampPhotosEditor';

export function AdminCampsPage() {
  const campsSection = useContentStore((s) => s.draft.campsSection);
  const camps = useContentStore((s) => s.draft.camps);
  const updateDraft = useContentStore((s) => s.updateDraft);
  const [homeLimitInput, setHomeLimitInput] = useState(String(campsSection.homeLimit));

  useEffect(() => {
    setHomeLimitInput(String(campsSection.homeLimit));
  }, [campsSection.homeLimit]);

  const parsedLimit = Number(homeLimitInput);
  const homeLimitValid =
    Number.isInteger(parsedLimit) &&
    parsedLimit >= MIN_HOME_CAMP_LIMIT &&
    parsedLimit <= MAX_HOME_CAMP_LIMIT;

  const setCamps = (next: CampRecord[]) => {
    updateDraft((cur) => ({ ...cur, camps: next }), 'camps');
  };

  return (
    <EditorPage
      title="Medical Camps"
      description="Add or edit medical camps, schedules, beneficiary counts, clinical write-ups, and multiple camp photos."
    >
      <EditorSection title="Section Header">
        <div className={styles.gridTwo}>
          <Field label="Heading" required>
            <TextInput
              value={campsSection.heading}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    campsSection: { ...cur.campsSection, heading: e.target.value },
                  }),
                  'camps',
                )
              }
            />
          </Field>
          <Field label="Story button label">
            <TextInput
              value={campsSection.readStoryLabel}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    campsSection: { ...cur.campsSection, readStoryLabel: e.target.value },
                  }),
                  'camps',
                )
              }
            />
          </Field>
        </div>
        <Field label="Introductory text">
          <TextArea
            rows={2}
            value={campsSection.intro}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  campsSection: { ...cur.campsSection, intro: e.target.value },
                }),
                'camps',
              )
            }
          />
        </Field>
        <div className={styles.gridTwo}>
          <Field
            label="Number of camps on home page"
            hint="Latest published camps shown on the home timeline (1 to 6)."
            error={!homeLimitValid ? 'Enter a whole number from 1 to 6.' : undefined}
            required
          >
            <TextInput
              type="number"
              min={MIN_HOME_CAMP_LIMIT}
              max={MAX_HOME_CAMP_LIMIT}
              value={homeLimitInput}
              onChange={(e) => {
                const raw = e.target.value;
                setHomeLimitInput(raw);
                const nextNum = Number(raw);
                if (
                  raw.trim().length > 0 &&
                  Number.isInteger(nextNum) &&
                  nextNum >= MIN_HOME_CAMP_LIMIT &&
                  nextNum <= MAX_HOME_CAMP_LIMIT
                ) {
                  updateDraft(
                    (cur) => ({
                      ...cur,
                      campsSection: { ...cur.campsSection, homeLimit: nextNum },
                    }),
                    'camps',
                  );
                }
              }}
              onBlur={() => {
                const clamped = normalizeHomeCampLimit(Number(homeLimitInput));
                setHomeLimitInput(String(clamped));
                if (clamped !== campsSection.homeLimit) {
                  updateDraft(
                    (cur) => ({
                      ...cur,
                      campsSection: { ...cur.campsSection, homeLimit: clamped },
                    }),
                    'camps',
                  );
                }
              }}
            />
          </Field>
          <Field
            label="View all button label"
            hint="Shown below the home timeline with total count when more camps exist."
            error={
              !isNonEmptyText(campsSection.viewAllLabel) ? 'Button label required.' : undefined
            }
            required
          >
            <TextInput
              value={campsSection.viewAllLabel}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    campsSection: { ...cur.campsSection, viewAllLabel: e.target.value },
                  }),
                  'camps',
                )
              }
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title="Camp Records">
        <RepeaterList<CampRecord>
          items={camps}
          defaultCollapsed
          addLabel="Add medical camp"
          emptyMessage="No medical camps recorded yet. Add your first camp record below."
          getItemTitle={(item) =>
            `${item.venue} — ${item.dateDisplay || 'To be announced'} (${item.published ? 'Published' : 'Hidden'})`
          }
          onAdd={() =>
            setCamps([
              ...camps,
              {
                id: makeStableId('camp'),
                title: 'New Medical Camp',
                venue: 'Community Venue',
                location: 'Vijayawada',
                dateDisplay: 'To be announced',
                isoDate: null,
                timeWindow: '9:00 AM to 4:00 PM',
                beneficiariesCount: null,
                beneficiariesDisplay: 'To be announced',
                status: 'tba',
                servicesProvided: ['General medicine consultation', 'Free medicines'],
                clinicalNotes: 'Details will be updated once the camp schedule is finalised.',
                published: true,
                photos: [],
              },
            ])
          }
          onDelete={(id) => setCamps(removeArrayItemById(camps, id))}
          onMove={(from, to) => setCamps(moveArrayItem(camps, from, to))}
          onDuplicate={(item) =>
            setCamps(
              duplicateArrayItem(camps, item, 'camp', (copy) => ({
                ...copy,
                title: `${copy.title} (Copy)`,
              })),
            )
          }
          renderItem={(item) => (
            <div className={styles.stack}>
              <Switch
                checked={item.published}
                label="Published on public website"
                onCheckedChange={(published) =>
                  setCamps(updateArrayItemById(camps, item.id, (row) => ({ ...row, published })))
                }
              />

              <div className={styles.gridTwo}>
                <Field
                  label="Camp title (modal)"
                  required
                  error={!isNonEmptyText(item.title) ? 'Title required.' : undefined}
                >
                  <TextInput
                    value={item.title}
                    onChange={(e) =>
                      setCamps(
                        updateArrayItemById(camps, item.id, (row) => ({
                          ...row,
                          title: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
                <Field
                  label="Venue"
                  required
                  error={!isNonEmptyText(item.venue) ? 'Venue required.' : undefined}
                >
                  <TextInput
                    value={item.venue}
                    onChange={(e) =>
                      setCamps(
                        updateArrayItemById(camps, item.id, (row) => ({
                          ...row,
                          venue: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
                <Field label="Location">
                  <TextInput
                    value={item.location}
                    onChange={(e) =>
                      setCamps(
                        updateArrayItemById(camps, item.id, (row) => ({
                          ...row,
                          location: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
                <Field label="Status">
                  <Select
                    value={item.status}
                    onChange={(e) =>
                      setCamps(
                        updateArrayItemById(camps, item.id, (row) => ({
                          ...row,
                          status: e.target.value as CampStatus,
                        })),
                      )
                    }
                    options={[
                      { value: 'completed', label: 'Completed' },
                      { value: 'upcoming', label: 'Scheduled' },
                      { value: 'tba', label: 'To be announced' },
                    ]}
                  />
                </Field>
                <Field label="Date display" hint='Use e.g. "21 June 2026" or "To be announced".'>
                  <TextInput
                    value={item.dateDisplay}
                    onChange={(e) =>
                      setCamps(
                        updateArrayItemById(camps, item.id, (row) => ({
                          ...row,
                          dateDisplay: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
                <Field
                  label="Sort date (YYYY-MM-DD)"
                  hint="Leave empty for undated TBA camps (sorted last)."
                >
                  <TextInput
                    type="date"
                    value={item.isoDate ?? ''}
                    onChange={(e) =>
                      setCamps(
                        updateArrayItemById(camps, item.id, (row) => ({
                          ...row,
                          isoDate: e.target.value.trim() ? e.target.value.trim() : null,
                        })),
                      )
                    }
                  />
                </Field>
                <Field label="Time window">
                  <TextInput
                    value={item.timeWindow}
                    onChange={(e) =>
                      setCamps(
                        updateArrayItemById(camps, item.id, (row) => ({
                          ...row,
                          timeWindow: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
                <Field
                  label="Beneficiaries count"
                  hint="Leave blank if not yet known (shows To be announced)."
                >
                  <TextInput
                    type="number"
                    min={0}
                    value={item.beneficiariesCount ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      const count = raw.length > 0 ? Number(raw) : null;
                      setCamps(
                        updateArrayItemById(camps, item.id, (row) => ({
                          ...row,
                          beneficiariesCount: Number.isFinite(count) ? count : null,
                          beneficiariesDisplay:
                            count !== null && Number.isFinite(count)
                              ? `${String(count)} beneficiaries`
                              : 'To be announced',
                        })),
                      );
                    }}
                  />
                </Field>
              </div>

              <Field label="Services provided (one per line)">
                <TextArea
                  rows={3}
                  value={item.servicesProvided.join('\n')}
                  onChange={(e) =>
                    setCamps(
                      updateArrayItemById(camps, item.id, (row) => ({
                        ...row,
                        servicesProvided: e.target.value
                          .split(/\r?\n/)
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })),
                    )
                  }
                />
              </Field>

              <RichTextLite
                label="Summary & Full Story"
                rows={4}
                value={item.clinicalNotes}
                onChange={(clinicalNotes) =>
                  setCamps(
                    updateArrayItemById(camps, item.id, (row) => ({ ...row, clinicalNotes })),
                  )
                }
              />

              <CampPhotosEditor
                photos={item.photos}
                onChange={(photos) =>
                  setCamps(updateArrayItemById(camps, item.id, (row) => ({ ...row, photos })))
                }
              />
            </div>
          )}
        />
      </EditorSection>
    </EditorPage>
  );
}
