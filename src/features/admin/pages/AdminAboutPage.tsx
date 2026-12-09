import { Field, TextArea, TextInput } from '@/components/ui';
import type { AboutContent, AboutPillar } from '@/content/schema';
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

export function AdminAboutPage() {
  const about = useContentStore((s) => s.draft.about);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const patchAbout = (patch: Partial<AboutContent>) => {
    updateDraft((cur) => ({ ...cur, about: { ...cur.about, ...patch } }), 'about');
  };

  return (
    <EditorPage
      title="About, Mission & Vision"
      description="Edit the introductory narrative, core belief, mission statement, vision quote, and pillars."
    >
      <EditorSection title="Introduction & Core Belief">
        <Field
          label="Section heading"
          required
          error={!isNonEmptyText(about.heading, 3) ? 'Heading is required.' : undefined}
        >
          <TextInput
            value={about.heading}
            onChange={(e) => patchAbout({ heading: e.target.value })}
          />
        </Field>
        <RichTextLite
          label="Introductory summary"
          rows={4}
          value={about.summary}
          onChange={(summary) => patchAbout({ summary })}
        />
        <RichTextLite
          label="Foundational belief"
          rows={3}
          value={about.belief}
          onChange={(belief) => patchAbout({ belief })}
        />
      </EditorSection>

      <EditorSection title="Mission & Vision Statement">
        <Field label="Mission heading">
          <TextInput
            value={about.missionHeading}
            onChange={(e) => patchAbout({ missionHeading: e.target.value })}
          />
        </Field>
        <RichTextLite
          label="Mission statement"
          rows={3}
          value={about.missionStatement}
          onChange={(missionStatement) => patchAbout({ missionStatement })}
        />
        <Field label="Vision heading">
          <TextInput
            value={about.visionHeading}
            onChange={(e) => patchAbout({ visionHeading: e.target.value })}
          />
        </Field>
        <RichTextLite
          label="Vision quote"
          hint="Displayed with typographic quotation marks."
          rows={3}
          value={about.visionQuote}
          onChange={(visionQuote) => patchAbout({ visionQuote })}
        />
      </EditorSection>

      <EditorSection title="Core Pillars">
        <RepeaterList<AboutPillar>
          items={about.pillars}
          addLabel="Add pillar"
          getItemTitle={(item) => item.title || 'Untitled pillar'}
          onAdd={() =>
            patchAbout({
              pillars: [
                ...about.pillars,
                {
                  id: makeStableId('pillar'),
                  title: 'New pillar',
                  description: 'Describe how this pillar serves the community.',
                },
              ],
            })
          }
          onDelete={(id) => patchAbout({ pillars: removeArrayItemById(about.pillars, id) })}
          onMove={(from, to) => patchAbout({ pillars: moveArrayItem(about.pillars, from, to) })}
          onDuplicate={(item) =>
            patchAbout({ pillars: duplicateArrayItem(about.pillars, item, 'pillar') })
          }
          renderItem={(item) => (
            <>
              <Field label="Pillar title">
                <TextInput
                  value={item.title}
                  onChange={(e) =>
                    patchAbout({
                      pillars: updateArrayItemById(about.pillars, item.id, (row) => ({
                        ...row,
                        title: e.target.value,
                      })),
                    })
                  }
                />
              </Field>
              <Field label="Description">
                <TextArea
                  rows={2}
                  value={item.description}
                  onChange={(e) =>
                    patchAbout({
                      pillars: updateArrayItemById(about.pillars, item.id, (row) => ({
                        ...row,
                        description: e.target.value,
                      })),
                    })
                  }
                />
              </Field>
            </>
          )}
        />
      </EditorSection>
    </EditorPage>
  );
}
