import {
  BookOpen,
  CloudSnow,
  Droplets,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Pill,
  ShieldPlus,
  Stethoscope,
  Sun,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { Field, Icon, Select, TextArea, TextInput } from '@/components/ui';
import type { ServiceCategory, ServiceIconName, ServiceItem } from '@/content/schema';
import { cn } from '@/lib/cn';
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

const CURATED_ICONS: Array<{ name: ServiceIconName; label: string; icon: LucideIcon }> = [
  { name: 'stethoscope', label: 'Stethoscope', icon: Stethoscope },
  { name: 'heart-pulse', label: 'Heart Pulse', icon: HeartPulse },
  { name: 'pill', label: 'Medicines', icon: Pill },
  { name: 'heart-handshake', label: 'Relief', icon: HeartHandshake },
  { name: 'book-open', label: 'Awareness', icon: BookOpen },
  { name: 'graduation-cap', label: 'Schools', icon: GraduationCap },
  { name: 'sun', label: 'Summer', icon: Sun },
  { name: 'cloud-snow', label: 'Winter', icon: CloudSnow },
  { name: 'droplets', label: 'Hydration', icon: Droplets },
  { name: 'utensils', label: 'Nutrition', icon: Utensils },
  { name: 'shield-plus', label: 'Prevention', icon: ShieldPlus },
  { name: 'users', label: 'Community', icon: Users },
];

export function AdminServicesPage() {
  const servicesSection = useContentStore((s) => s.draft.servicesSection);
  const services = useContentStore((s) => s.draft.services);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const setServices = (next: ServiceItem[]) => {
    updateDraft((cur) => ({ ...cur, services: next }), 'services');
  };

  return (
    <EditorPage
      title="Services"
      description="Manage the trust's core service lines, descriptions, and curated Lucide icons."
    >
      <EditorSection title="Section Header">
        <Field label="Heading" required>
          <TextInput
            value={servicesSection.heading}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  servicesSection: { ...cur.servicesSection, heading: e.target.value },
                }),
                'services',
              )
            }
          />
        </Field>
        <Field label="Introductory text">
          <TextArea
            rows={2}
            value={servicesSection.intro}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  servicesSection: { ...cur.servicesSection, intro: e.target.value },
                }),
                'services',
              )
            }
          />
        </Field>
      </EditorSection>

      <EditorSection title="Service Items">
        <RepeaterList<ServiceItem>
          items={services}
          addLabel="Add service"
          getItemTitle={(item) => item.title || 'Untitled service'}
          onAdd={() =>
            setServices([
              ...services,
              {
                id: makeStableId('svc'),
                title: 'New Community Programme',
                category: 'medical',
                iconName: 'stethoscope',
                summary: 'Short summary displayed on the site.',
                details: '',
              },
            ])
          }
          onDelete={(id) => setServices(removeArrayItemById(services, id))}
          onMove={(from, to) => setServices(moveArrayItem(services, from, to))}
          onDuplicate={(item) =>
            setServices(
              duplicateArrayItem(services, item, 'svc', (copy) => ({
                ...copy,
                title: `${copy.title} (Copy)`,
              })),
            )
          }
          renderItem={(item) => (
            <div className={styles.stack}>
              <div className={styles.gridTwo}>
                <Field
                  label="Service title"
                  required
                  error={!isNonEmptyText(item.title) ? 'Title is required.' : undefined}
                >
                  <TextInput
                    value={item.title}
                    onChange={(e) =>
                      setServices(
                        updateArrayItemById(services, item.id, (row) => ({
                          ...row,
                          title: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>

                <Field label="Category">
                  <Select
                    value={item.category}
                    onChange={(e) =>
                      setServices(
                        updateArrayItemById(services, item.id, (row) => ({
                          ...row,
                          category: e.target.value as ServiceCategory,
                        })),
                      )
                    }
                    options={[
                      { value: 'medical', label: 'Medical' },
                      { value: 'awareness', label: 'Awareness' },
                      { value: 'relief', label: 'Disaster Relief' },
                      { value: 'seasonal', label: 'Seasonal Support' },
                      { value: 'education', label: 'Education' },
                    ]}
                  />
                </Field>
              </div>

              <Field label="Short description">
                <TextArea
                  rows={2}
                  value={item.summary}
                  onChange={(e) =>
                    setServices(
                      updateArrayItemById(services, item.id, (row) => ({
                        ...row,
                        summary: e.target.value,
                      })),
                    )
                  }
                />
              </Field>

              <Field
                label="Highlight tag (optional)"
                hint="e.g. Active response during the 2024 Vijayawada floods."
              >
                <TextInput
                  value={item.featuredNote ?? ''}
                  onChange={(e) =>
                    setServices(
                      updateArrayItemById(services, item.id, (row) => ({
                        ...row,
                        featuredNote: e.target.value.trim() ? e.target.value : undefined,
                      })),
                    )
                  }
                />
              </Field>

              <Field label="Service icon">
                <div className={styles.iconPickerGrid} role="radiogroup" aria-label="Service icon">
                  {CURATED_ICONS.map((opt) => {
                    const active = item.iconName === opt.name;
                    return (
                      <button
                        key={opt.name}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={cn(styles.iconOption, active && styles.iconOptionActive)}
                        onClick={() =>
                          setServices(
                            updateArrayItemById(services, item.id, (row) => ({
                              ...row,
                              iconName: opt.name,
                            })),
                          )
                        }
                      >
                        <Icon icon={opt.icon} size="xs" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </Field>
            </div>
          )}
        />
      </EditorSection>
    </EditorPage>
  );
}
