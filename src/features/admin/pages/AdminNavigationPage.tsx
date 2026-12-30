import { ArrowDown, ArrowUp } from 'lucide-react';
import { Field, IconButton, Select, Switch, Tag, Text, TextInput } from '@/components/ui';
import type { NavItem, SectionId } from '@/content/schema';
import {
  duplicateArrayItem,
  makeStableId,
  moveArrayItem,
  removeArrayItemById,
  updateArrayItemById,
} from '@/lib/repeater';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, RepeaterList } from '../components';
import styles from './AdminPages.module.css';

const SECTION_TARGET_OPTIONS: Array<{ value: SectionId; label: string }> = [
  { value: 'hero', label: 'Hero' },
  { value: 'moments', label: 'Moments of Care' },
  { value: 'stats', label: 'Impact Stats' },
  { value: 'about', label: 'About, Mission & Vision' },
  { value: 'founders', label: 'Founders' },
  { value: 'services', label: 'Services' },
  { value: 'camps', label: 'Medical Camps' },
  { value: 'outreach', label: 'Community Outreach' },
  { value: 'testimonials', label: 'Testimonials' },
  { value: 'gallery', label: 'Photo Gallery' },
  { value: 'getInvolved', label: 'Get Involved' },
  { value: 'swanUpi', label: 'Swan UPI (Donate)' },
  { value: 'contact', label: 'Contact' },
];

export function AdminNavigationPage() {
  const { navigation, sectionOrder, sections, settings } = useContentStore((s) => s.draft);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const sectionMap = new Map(sections.map((sec) => [sec.id, sec]));

  const syncNavigationOrder = (items: NavItem[]) =>
    items.map((item, idx) => ({ ...item, order: idx + 1 }));

  return (
    <EditorPage
      title="Navigation & Page Layout"
      description="Rename navbar links, edit the primary button, and reorder or hide sections on the public page."
    >
      <EditorSection title="Navbar Primary Button">
        <div className={styles.gridTwo}>
          <Field label="Button label" required>
            <TextInput
              value={settings.navCtaLabel}
              onChange={(e) =>
                updateDraft((cur) => ({
                  ...cur,
                  settings: { ...cur.settings, navCtaLabel: e.target.value },
                }))
              }
            />
          </Field>
          <Field label="Scroll target section">
            <Select
              value={settings.navCtaTarget}
              options={SECTION_TARGET_OPTIONS}
              onChange={(e) =>
                updateDraft((cur) => ({
                  ...cur,
                  settings: { ...cur.settings, navCtaTarget: e.target.value as SectionId },
                }))
              }
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection
        title="Navigation Links"
        description="Links are displayed in this order across the header and footer."
      >
        <RepeaterList<NavItem>
          items={[...navigation].sort((a, b) => a.order - b.order)}
          addLabel="Add nav link"
          getItemTitle={(item) => `${item.label} (${item.visible ? 'Visible' : 'Hidden'})`}
          onAdd={() =>
            updateDraft((cur) => ({
              ...cur,
              navigation: syncNavigationOrder([
                ...cur.navigation,
                {
                  id: makeStableId('nav'),
                  label: 'New Link',
                  targetSectionId: 'about',
                  visible: true,
                  order: cur.navigation.length + 1,
                },
              ]),
            }))
          }
          onDelete={(id) =>
            updateDraft((cur) => ({
              ...cur,
              navigation: syncNavigationOrder(removeArrayItemById(cur.navigation, id)),
            }))
          }
          onMove={(from, to) =>
            updateDraft((cur) => {
              const sorted = [...cur.navigation].sort((a, b) => a.order - b.order);
              return { ...cur, navigation: syncNavigationOrder(moveArrayItem(sorted, from, to)) };
            })
          }
          onDuplicate={(item) =>
            updateDraft((cur) => ({
              ...cur,
              navigation: syncNavigationOrder(
                duplicateArrayItem(cur.navigation, item, 'nav', (copy) => ({
                  ...copy,
                  label: `${copy.label} (Copy)`,
                })),
              ),
            }))
          }
          renderItem={(item) => (
            <div className={styles.gridTwo}>
              <Field label="Link label" required>
                <TextInput
                  value={item.label}
                  onChange={(e) =>
                    updateDraft((cur) => ({
                      ...cur,
                      navigation: updateArrayItemById(cur.navigation, item.id, (row) => ({
                        ...row,
                        label: e.target.value,
                      })),
                    }))
                  }
                />
              </Field>
              <Field label="Target section">
                <Select
                  value={item.targetSectionId}
                  options={SECTION_TARGET_OPTIONS}
                  onChange={(e) =>
                    updateDraft((cur) => ({
                      ...cur,
                      navigation: updateArrayItemById(cur.navigation, item.id, (row) => ({
                        ...row,
                        targetSectionId: e.target.value as SectionId,
                      })),
                    }))
                  }
                />
              </Field>
              <Switch
                checked={item.visible}
                label="Show link in navigation"
                onCheckedChange={(visible) =>
                  updateDraft((cur) => ({
                    ...cur,
                    navigation: updateArrayItemById(cur.navigation, item.id, (row) => ({
                      ...row,
                      visible,
                    })),
                  }))
                }
              />
            </div>
          )}
        />
      </EditorSection>

      <EditorSection
        title="Section Order & Visibility"
        description="Drives the vertical order (sectionOrder) and visibility of sections on the public site."
      >
        <div className={styles.checklist}>
          {sectionOrder.map((secId, index) => {
            const config = sectionMap.get(secId);
            if (!config) return null;
            return (
              <div key={secId} className={styles.checkRow}>
                <div className={styles.checkMeta}>
                  <Text as="span" size="sm" weight="semibold" measure={false}>
                    {config.label}
                  </Text>
                  <Tag tone={config.visible ? 'leaf' : 'neutral'} size="sm">
                    {config.visible ? 'Visible' : 'Hidden'}
                  </Tag>
                </div>
                <div className={styles.row}>
                  <Switch
                    checked={config.visible}
                    aria-describedby={undefined}
                    label="Visible"
                    onCheckedChange={(visible) =>
                      updateDraft(
                        (cur) => ({
                          ...cur,
                          sections: cur.sections.map((s) =>
                            s.id === secId ? { ...s, visible } : s,
                          ),
                        }),
                        secId,
                      )
                    }
                  />
                  <IconButton
                    icon={ArrowUp}
                    size="sm"
                    variant="quiet"
                    aria-label={`Move ${config.label} up`}
                    disabled={index === 0}
                    onClick={() =>
                      updateDraft((cur) => ({
                        ...cur,
                        sectionOrder: moveArrayItem(cur.sectionOrder, index, index - 1),
                      }))
                    }
                  />
                  <IconButton
                    icon={ArrowDown}
                    size="sm"
                    variant="quiet"
                    aria-label={`Move ${config.label} down`}
                    disabled={index === sectionOrder.length - 1}
                    onClick={() =>
                      updateDraft((cur) => ({
                        ...cur,
                        sectionOrder: moveArrayItem(cur.sectionOrder, index, index + 1),
                      }))
                    }
                  />
                </div>
              </div>
            );
          })}

          {sections
            .filter((sec) => !sectionOrder.includes(sec.id))
            .map((config) => (
              <div key={config.id} className={styles.checkRow}>
                <div className={styles.checkMeta}>
                  <Text as="span" size="sm" weight="semibold" measure={false}>
                    {config.label}
                  </Text>
                  <Tag tone={config.visible ? 'leaf' : 'neutral'} size="sm">
                    {config.visible ? 'Visible' : 'Hidden'}
                  </Tag>
                </div>
                <div className={styles.row}>
                  <Switch
                    checked={config.visible}
                    aria-describedby={undefined}
                    label="Visible"
                    onCheckedChange={(visible) =>
                      updateDraft(
                        (cur) => ({
                          ...cur,
                          sectionOrder:
                            visible && !cur.sectionOrder.includes(config.id)
                              ? [...cur.sectionOrder, config.id]
                              : cur.sectionOrder,
                          sections: cur.sections.map((s) =>
                            s.id === config.id ? { ...s, visible } : s,
                          ),
                        }),
                        config.id,
                      )
                    }
                  />
                </div>
              </div>
            ))}
        </div>
      </EditorSection>
    </EditorPage>
  );
}
