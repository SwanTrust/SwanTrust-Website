import { RotateCcw } from 'lucide-react';
import { Button, Field, Select, Tag, Text, useToast } from '@/components/ui';
import { DEFAULT_SITE_CONTENT } from '@/content/defaults';
import type { BodyFontChoice, HeadingFontChoice, ThemeSettings } from '@/content/schema';
import { resolveDerivedThemeTokens, THEME_PRESETS } from '@/lib/themePresets';
import { useContentStore } from '@/store/contentStore';
import { ColorField, EditorPage, EditorSection } from '../components';
import styles from './AdminPages.module.css';

export function AdminThemePage() {
  const theme = useContentStore((s) => s.draft.theme);
  const updateDraft = useContentStore((s) => s.updateDraft);
  const { showToast } = useToast();

  const patchTheme = (patch: Partial<ThemeSettings>) => {
    updateDraft((cur) => ({ ...cur, theme: { ...cur.theme, ...patch } }));
  };

  const derived = resolveDerivedThemeTokens(theme);

  return (
    <EditorPage
      title="Theme & Bundled Fonts"
      description="Switch between the five logo-matched presets or customise palette tokens. Contrast ratios and readability rules are checked automatically."
      actions={
        <Button
          size="sm"
          variant="secondary"
          leftIcon={RotateCcw}
          onClick={() => {
            patchTheme(DEFAULT_SITE_CONTENT.theme);
            showToast({ title: 'Theme reset to Premium defaults', variant: 'info' });
          }}
        >
          Reset theme
        </Button>
      }
    >
      <EditorSection
        title="Logo-Matched Presets (5)"
        description="Every preset enforces WCAG AA readability rules so accent colours are only placed where contrast passes."
      >
        <div className={styles.presetGrid}>
          {THEME_PRESETS.map((preset) => {
            const isActive =
              theme.navy.toUpperCase() === preset.colors.navy.toUpperCase() &&
              theme.paper.toUpperCase() === preset.colors.paper.toUpperCase() &&
              theme.sky.toUpperCase() === preset.colors.sky.toUpperCase();
            return (
              <button
                key={preset.id}
                type="button"
                className={styles.presetBtn}
                aria-pressed={isActive}
                onClick={() => {
                  patchTheme(preset.colors);
                  showToast({ title: `Applied "${preset.name}" preset`, variant: 'success' });
                }}
              >
                <div className={styles.swatchStrip}>
                  {[
                    preset.colors.midnight ?? preset.colors.navy,
                    preset.colors.navy,
                    preset.colors.sky,
                    preset.colors.leaf,
                    preset.colors.mist,
                    preset.colors.paper,
                  ].map((hex, i) => (
                    <span
                      key={`${preset.id}-${String(i)}-${hex}`}
                      className={styles.swatchDot}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className={styles.checkRow}>
                  <Text as="span" size="sm" weight="semibold" measure={false}>
                    {preset.name}
                  </Text>
                  {isActive ? (
                    <Tag tone="navy" size="sm">
                      Active
                    </Tag>
                  ) : null}
                </div>
                <Text as="span" size="xs" tone="muted" measure={false}>
                  {preset.description}
                </Text>
                <Text as="span" size="xs" tone="leaf" measure={false}>
                  {preset.readabilityNote}
                </Text>
              </button>
            );
          })}
        </div>
      </EditorSection>

      <EditorSection title="Custom Colour Tokens">
        <div className={styles.gridTwo}>
          <ColorField
            label="Midnight / Dark Section Surface"
            value={derived.midnight}
            againstBackground={theme.paper}
            onChange={(midnight) => patchTheme({ midnight })}
          />
          <ColorField
            label="Logo Navy (Secondary Headings & Links)"
            value={theme.navy}
            againstBackground={theme.paper}
            onChange={(navy) => patchTheme({ navy })}
          />
          <ColorField
            label="Primary Button Background"
            value={theme.sky}
            againstBackground={derived.ctaText}
            onChange={(sky) => patchTheme({ sky })}
          />
          <ColorField
            label="Dark-Section Accent (Gold / Highlight)"
            value={theme.leaf}
            againstBackground={derived.midnight}
            onChange={(leaf) => patchTheme({ leaf })}
          />
          <ColorField
            label="Light-Section Accent (Dark Gold)"
            value={derived.darkGold}
            againstBackground={theme.paper}
            onChange={(darkGold) => patchTheme({ darkGold })}
          />
          <ColorField
            label="Body Text on Light (Slate)"
            value={theme.ink}
            againstBackground={theme.paper}
            onChange={(ink) => patchTheme({ ink })}
          />
          <ColorField
            label="Alternate Surface (Linen)"
            value={theme.mist}
            againstBackground={theme.ink}
            onChange={(mist) => patchTheme({ mist })}
          />
          <ColorField
            label="Main Canvas Background (Ivory)"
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
        title="Self-Hosted Bundled Fonts & Live Contrast Specimen"
        description="Preview both light Ivory/Linen and dark Midnight readability pairs live."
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

        <div className={styles.gridTwo}>
          <div
            className={styles.themeSpecimen}
            style={{
              backgroundColor: theme.paper,
              borderColor: theme.line,
              color: theme.ink,
            }}
          >
            <span
              style={{
                fontSize: 'var(--text-xs)',
                fontWeight: 600,
                color: derived.darkGold,
              }}
            >
              Light Surface Accent (4.6:1+ AA)
            </span>
            <h3
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                color: theme.navy,
                fontSize: 'var(--text-xl)',
              }}
            >
              Ivory & Linen Readability
            </h3>
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)' }}>
              Slate body copy over warm Ivory canvas keeps contrast high without pure white glare.
            </p>
            <div className={styles.themeSpecimenMeta}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: theme.sky,
                  color: derived.ctaText,
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                }}
              >
                Primary CTA
              </span>
              <span
                style={{
                  display: 'inline-block',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: theme.mist,
                  border: `1px solid ${theme.line}`,
                  color: theme.navy,
                  fontSize: 'var(--text-xs)',
                  fontWeight: 500,
                }}
              >
                Linen Card
              </span>
            </div>
          </div>

          <div
            className={styles.themeSpecimen}
            style={{
              backgroundColor: derived.midnight,
              borderColor: theme.leaf,
              color: theme.paper,
            }}
          >
            <span
              style={{
                fontSize: 'var(--text-xs)',
                fontWeight: 600,
                color: theme.leaf,
              }}
            >
              Dark Section Accent ({theme.leaf})
            </span>
            <h3
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                color: theme.paper,
                fontSize: 'var(--text-xl)',
              }}
            >
              147+ Beneficiaries
            </h3>
            <p
              style={{
                margin: 0,
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-sm)',
                color: '#B9C0D0',
              }}
            >
              Ivory and soft grey-blue secondary text paired with luminous dark-surface accents.
            </p>
            <div className={styles.themeSpecimenMeta}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${theme.leaf}`,
                  color: theme.leaf,
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                }}
              >
                Dark Secondary Button
              </span>
            </div>
          </div>
        </div>
      </EditorSection>
    </EditorPage>
  );
}
