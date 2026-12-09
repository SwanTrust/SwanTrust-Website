import { RotateCcw } from 'lucide-react';
import { Button, Field, Select, Text, useToast } from '@/components/ui';
import { DEFAULT_SITE_CONTENT } from '@/content/defaults';
import type { BodyFontChoice, HeadingFontChoice, ThemeSettings } from '@/content/schema';
import { useContentStore } from '@/store/contentStore';
import { ColorField, EditorPage, EditorSection } from '../components';
import styles from './AdminPages.module.css';

interface ThemePreset {
  id: string;
  name: string;
  description: string;
  colors: Pick<ThemeSettings, 'ink' | 'navy' | 'leaf' | 'sky' | 'mist' | 'paper' | 'line'>;
}

const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'swan-default',
    name: 'SWAN Emblem Classic',
    description: 'Softened navy, leaf green, and sky over mist and paper.',
    colors: {
      ink: '#10233F',
      navy: '#0B2D6B',
      leaf: '#4A8F2A',
      sky: '#2F80C4',
      mist: '#EEF4F8',
      paper: '#FBFCFD',
      line: '#D8E2EA',
    },
  },
  {
    id: 'botanical-calm',
    name: 'Botanical Calm',
    description: 'Deep forest slate with warm ivory paper and sage accents.',
    colors: {
      ink: '#152923',
      navy: '#1B4332',
      leaf: '#3E7B27',
      sky: '#2C6E7A',
      mist: '#EEF4F1',
      paper: '#FCFDFB',
      line: '#D5E0D9',
    },
  },
  {
    id: 'coastal-trust',
    name: 'Coastal Trust',
    description: 'Crisp maritime ink and muted teal-blue accents.',
    colors: {
      ink: '#0F2236',
      navy: '#123C69',
      leaf: '#3B7D4E',
      sky: '#247BA0',
      mist: '#EDF3F7',
      paper: '#FAFCFE',
      line: '#D3DFE8',
    },
  },
];

export function AdminThemePage() {
  const theme = useContentStore((s) => s.draft.theme);
  const updateDraft = useContentStore((s) => s.updateDraft);
  const { showToast } = useToast();

  const patchTheme = (patch: Partial<ThemeSettings>) => {
    updateDraft((cur) => ({ ...cur, theme: { ...cur.theme, ...patch } }));
  };

  return (
    <EditorPage
      title="Theme & Bundled Fonts"
      description="Adjust colours and self-hosted typography. Contrast ratios are checked against the paper background."
      actions={
        <Button
          size="sm"
          variant="secondary"
          leftIcon={RotateCcw}
          onClick={() => {
            patchTheme(DEFAULT_SITE_CONTENT.theme);
            showToast({ title: 'Theme reset to defaults', variant: 'info' });
          }}
        >
          Reset theme
        </Button>
      }
    >
      <EditorSection title="Curated Presets">
        <div className={styles.presetGrid}>
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={styles.presetBtn}
              onClick={() => {
                patchTheme(preset.colors);
                showToast({ title: `Applied "${preset.name}"`, variant: 'success' });
              }}
            >
              <div className={styles.swatchStrip}>
                {[
                  preset.colors.navy,
                  preset.colors.leaf,
                  preset.colors.sky,
                  preset.colors.mist,
                ].map((hex) => (
                  <span key={hex} className={styles.swatchDot} style={{ backgroundColor: hex }} />
                ))}
              </div>
              <Text as="span" size="sm" weight="semibold" measure={false}>
                {preset.name}
              </Text>
              <Text as="span" size="xs" tone="muted" measure={false}>
                {preset.description}
              </Text>
            </button>
          ))}
        </div>
      </EditorSection>

      <EditorSection title="Custom Colour Tokens">
        <div className={styles.gridTwo}>
          <ColorField
            label="Primary Ink (Body Text)"
            value={theme.ink}
            againstBackground={theme.paper}
            onChange={(ink) => patchTheme({ ink })}
          />
          <ColorField
            label="Primary Navy (Headings & Buttons)"
            value={theme.navy}
            againstBackground={theme.paper}
            onChange={(navy) => patchTheme({ navy })}
          />
          <ColorField
            label="Leaf Green Accent"
            value={theme.leaf}
            againstBackground={theme.paper}
            onChange={(leaf) => patchTheme({ leaf })}
          />
          <ColorField
            label="Sky Accent & Focus"
            value={theme.sky}
            againstBackground={theme.paper}
            onChange={(sky) => patchTheme({ sky })}
          />
          <ColorField
            label="Mist Band Background"
            value={theme.mist}
            againstBackground={theme.ink}
            onChange={(mist) => patchTheme({ mist })}
          />
          <ColorField
            label="Paper Background"
            value={theme.paper}
            againstBackground={theme.ink}
            onChange={(paper) => patchTheme({ paper })}
          />
          <ColorField
            label="Hairline Divider"
            value={theme.line}
            againstBackground={theme.paper}
            onChange={(line) => patchTheme({ line })}
          />
        </div>
      </EditorSection>

      <EditorSection
        title="Self-Hosted Bundled Fonts"
        description="Applied live across headings and body copy via CSS variables with zero external requests."
      >
        <div className={styles.gridTwo}>
          <Field label="Heading Font" hint="Uses optical sizing where supported.">
            <Select
              value={theme.headingFont}
              onChange={(e) => patchTheme({ headingFont: e.target.value as HeadingFontChoice })}
              options={[
                { value: 'fraunces', label: 'Fraunces Variable (Editorial Serif)' },
                { value: 'lora', label: 'Lora Variable (Classic Book Serif)' },
                { value: 'serif', label: 'System Georgia Serif' },
              ]}
            />
          </Field>
          <Field label="Body Font">
            <Select
              value={theme.bodyFont}
              onChange={(e) => patchTheme({ bodyFont: e.target.value as BodyFontChoice })}
              options={[
                { value: 'public-sans', label: 'Public Sans Variable (Civic Sans)' },
                { value: 'inter', label: 'Inter Variable (Clean UI Sans)' },
                { value: 'system-sans', label: 'System Sans-Serif' },
              ]}
            />
          </Field>
        </div>
      </EditorSection>
    </EditorPage>
  );
}
