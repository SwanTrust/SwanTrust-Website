import { Field, Select, TextInput } from '@/components/ui';
import type { HeroContent, SectionId } from '@/content/schema';
import { isNonEmptyText } from '@/lib/validation';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, ImageField, RichTextLite } from '../components';
import styles from './AdminPages.module.css';

const TARGET_OPTIONS: Array<{ value: SectionId; label: string }> = [
  { value: 'camps', label: 'Medical Camps' },
  { value: 'contact', label: 'Contact' },
  { value: 'about', label: 'About' },
  { value: 'services', label: 'Services' },
  { value: 'getInvolved', label: 'Get Involved' },
  { value: 'swanUpi', label: 'Swan UPI (Donate)' },
];

export function AdminHeroPage() {
  const hero = useContentStore((s) => s.draft.hero);
  const settings = useContentStore((s) => s.draft.settings);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const patchHero = (patch: Partial<HeroContent>) => {
    updateDraft((cur) => ({ ...cur, hero: { ...cur.hero, ...patch } }), 'hero');
  };

  return (
    <EditorPage
      title="Hero Section"
      description="Edit the opening headline, trust tagline, registration tag, primary actions, and brand emblem."
    >
      <EditorSection title="Headline & Copy">
        <Field
          label="Hero headline (H1)"
          required
          error={!isNonEmptyText(hero.headline, 3) ? 'Headline is required.' : undefined}
        >
          <TextInput
            value={hero.headline}
            onChange={(e) => patchHero({ headline: e.target.value })}
          />
        </Field>

        <Field label="Tagline" hint="Displayed below the hero headline.">
          <TextInput
            value={settings.tagline}
            onChange={(e) =>
              updateDraft(
                (cur) => ({ ...cur, settings: { ...cur.settings, tagline: e.target.value } }),
                'hero',
              )
            }
          />
        </Field>

        <RichTextLite
          label="Introductory subheadline"
          rows={3}
          value={hero.subheadline}
          onChange={(subheadline) => patchHero({ subheadline })}
        />

        <div className={styles.gridTwo}>
          <Field label="Registration tag text" hint="Displayed as a seal tag above the headline.">
            <TextInput
              value={hero.highlightNote}
              onChange={(e) => patchHero({ highlightNote: e.target.value })}
            />
          </Field>
          <Field label="Scroll cue label">
            <TextInput
              value={hero.scrollCueLabel}
              onChange={(e) => patchHero({ scrollCueLabel: e.target.value })}
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection title="Action Buttons">
        <div className={styles.gridTwo}>
          <Field label="Primary button label" required>
            <TextInput
              value={hero.primaryCtaLabel}
              onChange={(e) => patchHero({ primaryCtaLabel: e.target.value })}
            />
          </Field>
          <Field label="Primary button target">
            <Select
              value={hero.primaryCtaTarget}
              options={TARGET_OPTIONS}
              onChange={(e) => patchHero({ primaryCtaTarget: e.target.value as SectionId })}
            />
          </Field>
          <Field label="Secondary button label" required>
            <TextInput
              value={hero.secondaryCtaLabel}
              onChange={(e) => patchHero({ secondaryCtaLabel: e.target.value })}
            />
          </Field>
          <Field label="Secondary button target">
            <Select
              value={hero.secondaryCtaTarget}
              options={TARGET_OPTIONS}
              onChange={(e) => patchHero({ secondaryCtaTarget: e.target.value as SectionId })}
            />
          </Field>
        </div>
      </EditorSection>

      <EditorSection
        title="Trust Logo Emblem"
        description="Used across the navbar, hero brand plate, footer, and generated favicon."
      >
        <ImageField
          label="Trust emblem"
          aspectRatio="1 / 1"
          value={settings.logoImage}
          onChange={(logoImage) =>
            updateDraft((cur) => ({ ...cur, settings: { ...cur.settings, logoImage } }), 'hero')
          }
        />
      </EditorSection>
    </EditorPage>
  );
}
