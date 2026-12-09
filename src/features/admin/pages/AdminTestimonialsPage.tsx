import { ShieldAlert } from 'lucide-react';
import { Field, Icon, Switch, Tag, TextArea, TextInput } from '@/components/ui';
import type { TestimonialItem } from '@/content/schema';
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

export function AdminTestimonialsPage() {
  const section = useContentStore((s) => s.draft.testimonialsSection);
  const testimonials = useContentStore((s) => s.draft.testimonials);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const setTestimonials = (next: TestimonialItem[]) => {
    updateDraft((cur) => ({ ...cur, testimonials: next }), 'testimonials');
  };

  const sampleCount = testimonials.filter((item) => item.isSample).length;

  return (
    <EditorPage
      title="Testimonials"
      description="Manage community quotes and consent flags. Sample flags remain hidden on the public website."
    >
      {sampleCount > 0 ? (
        <div className={styles.alertBox} role="status">
          <Icon icon={ShieldAlert} size="sm" />
          <div>
            <strong>
              {sampleCount} testimonial(s) flagged as &quot;sample, needs consent&quot;.
            </strong>{' '}
            Replace placeholder quotes with consented community feedback and clear the sample flag
            when approved.
          </div>
        </div>
      ) : null}

      <EditorSection title="Section Header">
        <div className={styles.gridTwo}>
          <Field label="Heading">
            <TextInput
              value={section.heading}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    testimonialsSection: { ...cur.testimonialsSection, heading: e.target.value },
                  }),
                  'testimonials',
                )
              }
            />
          </Field>
          <Field label="Introductory text">
            <TextInput
              value={section.intro}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    testimonialsSection: { ...cur.testimonialsSection, intro: e.target.value },
                  }),
                  'testimonials',
                )
              }
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title="Community Quotes">
        <RepeaterList<TestimonialItem>
          items={testimonials}
          addLabel="Add testimonial"
          getItemTitle={(item) =>
            `${item.attribution} — ${item.context}${item.isSample ? ' [Sample: needs consent]' : ''}`
          }
          onAdd={() =>
            setTestimonials([
              ...testimonials,
              {
                id: makeStableId('test'),
                quote: 'Quote from a camp participant.',
                attribution: 'Community member',
                context: 'Medical camp feedback',
                isSample: true,
                consentNote: 'Sample placeholder: obtain consent before final publication.',
              },
            ])
          }
          onDelete={(id) => setTestimonials(removeArrayItemById(testimonials, id))}
          onMove={(from, to) => setTestimonials(moveArrayItem(testimonials, from, to))}
          onDuplicate={(item) => setTestimonials(duplicateArrayItem(testimonials, item, 'test'))}
          renderItem={(item) => (
            <div className={styles.stack}>
              {item.isSample ? (
                <Tag tone="warning" size="sm" icon={ShieldAlert}>
                  Sample entry — needs real consent
                </Tag>
              ) : null}

              <Field
                label="Quote"
                required
                error={!isNonEmptyText(item.quote, 5) ? 'Quote is required.' : undefined}
              >
                <TextArea
                  rows={3}
                  value={item.quote}
                  onChange={(e) =>
                    setTestimonials(
                      updateArrayItemById(testimonials, item.id, (row) => ({
                        ...row,
                        quote: e.target.value,
                      })),
                    )
                  }
                />
              </Field>

              <div className={styles.gridTwo}>
                <Field
                  label="Attribution (public)"
                  required
                  error={!isNonEmptyText(item.attribution) ? 'Attribution is required.' : undefined}
                >
                  <TextInput
                    value={item.attribution}
                    onChange={(e) =>
                      setTestimonials(
                        updateArrayItemById(testimonials, item.id, (row) => ({
                          ...row,
                          attribution: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
                <Field label="Camp / event reference">
                  <TextInput
                    value={item.context}
                    onChange={(e) =>
                      setTestimonials(
                        updateArrayItemById(testimonials, item.id, (row) => ({
                          ...row,
                          context: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>
              </div>

              <Switch
                checked={item.isSample}
                label="Flag as sample (needs consent)"
                onCheckedChange={(isSample) =>
                  setTestimonials(
                    updateArrayItemById(testimonials, item.id, (row) => ({ ...row, isSample })),
                  )
                }
              />

              <Field label="Internal consent note (admin only)">
                <TextInput
                  value={item.consentNote}
                  onChange={(e) =>
                    setTestimonials(
                      updateArrayItemById(testimonials, item.id, (row) => ({
                        ...row,
                        consentNote: e.target.value,
                      })),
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
