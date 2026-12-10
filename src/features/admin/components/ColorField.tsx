import { Field, Tag, TextInput } from '@/components/ui';
import { isValidHexColor } from '@/lib/validation';
import styles from './AdminBlocks.module.css';

export interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (nextHex: string) => void;
  againstBackground?: string;
}

function hexToRgb(hex: string): [number, number, number] | null {
  if (!isValidHexColor(hex)) return null;
  const clean = hex.slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function getContrastRatio(hexA: string, hexB: string): number | null {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return null;
  const lumA = relativeLuminance(rgbA);
  const lumB = relativeLuminance(rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function ColorField({
  label,
  value,
  onChange,
  againstBackground = '#FBFCFD',
}: ColorFieldProps) {
  const ratio = getContrastRatio(value, againstBackground);
  const valid = isValidHexColor(value);
  const passesAa = ratio !== null && ratio >= 4.5;

  return (
    <Field
      label={label}
      error={valid ? undefined : 'Enter a 6-digit hex color (e.g. #0B2D6B).'}
      hint={`Measured against ${againstBackground}.`}
    >
      <div className={styles.colorRow}>
        <input
          type="color"
          aria-label={`${label} color picker`}
          className={styles.colorSwatch}
          value={valid ? value : '#0B2D6B'}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
        />
        <TextInput
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="#0B2D6B"
        />
        {ratio !== null ? (
          <Tag tone={passesAa ? 'leaf' : 'warning'} size="sm">
            {ratio.toFixed(1)}:1 {passesAa ? 'AA' : 'Low contrast'}
          </Tag>
        ) : null}
      </div>
    </Field>
  );
}
