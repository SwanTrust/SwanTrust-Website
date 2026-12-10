import type { ThemeSettings } from '@/content/schema';

export interface ThemePresetDefinition {
  id: string;
  name: string;
  description: string;
  readabilityNote: string;
  colors: Pick<
    ThemeSettings,
    | 'ink'
    | 'navy'
    | 'leaf'
    | 'sky'
    | 'mist'
    | 'paper'
    | 'line'
    | 'midnight'
    | 'darkGold'
    | 'ctaText'
    | 'ctaHoverBg'
    | 'ctaHoverText'
  >;
}

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'premium',
    name: 'Premium (Default)',
    description:
      'Midnight #081A3D, Logo Navy #0B2D6B, Gold #E0B341 on dark, Linen #EFE5CF, and Ivory #F7F3EA.',
    readabilityNote:
      'Gold (#E0B341) appears on dark Midnight/Navy only (8.7:1). Light-surface accents use Dark Gold (#8A6A12, 4.6:1).',
    colors: {
      ink: '#3A4258',
      navy: '#0B2D6B',
      midnight: '#081A3D',
      leaf: '#E0B341',
      darkGold: '#8A6A12',
      sky: '#081A3D',
      ctaText: '#F7F3EA',
      ctaHoverBg: '#E0B341',
      ctaHoverText: '#081A3D',
      mist: '#EFE5CF',
      paper: '#F7F3EA',
      line: '#D8CEB8',
    },
  },
  {
    id: 'sunrise',
    name: 'Sunrise',
    description: 'Logo Navy #0B2D6B, Marigold #F5A524 (navy text), Green #3E8E1F, Sand, and Cream.',
    readabilityNote:
      'Marigold buttons always carry dark Navy text (#0B2D6B), never white; light-surface accents use readable green (#2E7015).',
    colors: {
      ink: '#2A3347',
      navy: '#0B2D6B',
      midnight: '#0B2D6B',
      leaf: '#3E8E1F',
      darkGold: '#2E7015',
      sky: '#F5A524',
      ctaText: '#0B2D6B',
      ctaHoverBg: '#0B2D6B',
      ctaHoverText: '#F5A524',
      mist: '#F3E6D0',
      paper: '#FBF6EE',
      line: '#DFD0B7',
    },
  },
  {
    id: 'warm-care',
    name: 'Warm Care',
    description:
      'Logo Navy #0B2D6B, Coral #C8442F buttons, Peach #FF9F7A on navy, Blush, and Shell.',
    readabilityNote:
      'Peach (#FF9F7A) is used strictly on dark Navy surfaces; buttons use rich Coral (#C8442F) with Shell white text.',
    colors: {
      ink: '#3A2E33',
      navy: '#0B2D6B',
      midnight: '#0B2D6B',
      leaf: '#FF9F7A',
      darkGold: '#A3301E',
      sky: '#C8442F',
      ctaText: '#FFF7F2',
      ctaHoverBg: '#0B2D6B',
      ctaHoverText: '#FF9F7A',
      mist: '#FCE3D6',
      paper: '#FFF7F2',
      line: '#EAD0C2',
    },
  },
  {
    id: 'fresh-health',
    name: 'Fresh Health',
    description: 'Logo Navy #0B2D6B, Forest #2F7A1F buttons, Leaf #7BC043 on dark, Mint, and Dew.',
    readabilityNote:
      'Bright Leaf (#7BC043) is restricted to dark Navy panels and visual fills; light-background accents use Forest (#2F7A1F).',
    colors: {
      ink: '#24352C',
      navy: '#0B2D6B',
      midnight: '#0B2D6B',
      leaf: '#7BC043',
      darkGold: '#2F7A1F',
      sky: '#2F7A1F',
      ctaText: '#F2F8EC',
      ctaHoverBg: '#0B2D6B',
      ctaHoverText: '#7BC043',
      mist: '#DDEFCF',
      paper: '#F2F8EC',
      line: '#C5DCB4',
    },
  },
  {
    id: 'bold-modern',
    name: 'Bold Modern',
    description: 'Logo Navy #0B2D6B, Berry #B8325F buttons, Pink #F28CB1 on navy, Rose, and Blush.',
    readabilityNote:
      'Soft Pink (#F28CB1) accents appear on dark Navy surfaces only; buttons use Berry (#B8325F) with crisp light text.',
    colors: {
      ink: '#3A2A35',
      navy: '#0B2D6B',
      midnight: '#0B2D6B',
      leaf: '#F28CB1',
      darkGold: '#98214B',
      sky: '#B8325F',
      ctaText: '#FDF3F6',
      ctaHoverBg: '#0B2D6B',
      ctaHoverText: '#F28CB1',
      mist: '#F8DCE6',
      paper: '#FDF3F6',
      line: '#E6C6D3',
    },
  },
];

function parseHex(hex: string): [number, number, number] | null {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return null;
  const clean = hex.slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function relativeLuminanceFromHex(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const ch = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2]);
}

export function contrastRatioHex(hexA: string, hexB: string): number | null {
  const lumA = relativeLuminanceFromHex(hexA);
  const lumB = relativeLuminanceFromHex(hexB);
  const rgbA = parseHex(hexA);
  const rgbB = parseHex(hexB);
  if (!rgbA || !rgbB) return null;
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Pick Ivory/paper light text or Navy/ink dark text automatically for custom colors. */
export function pickReadableTextOn(bgHex: string, lightHex: string, darkHex: string): string {
  const ratioLight = contrastRatioHex(bgHex, lightHex) ?? 0;
  const ratioDark = contrastRatioHex(bgHex, darkHex) ?? 0;
  return ratioLight >= ratioDark ? lightHex : darkHex;
}

export function resolveDerivedThemeTokens(theme: ThemeSettings) {
  const midnight =
    theme.midnight ??
    (theme.navy.toUpperCase() === '#0B2D6B' && theme.paper.toUpperCase() === '#F7F3EA'
      ? '#081A3D'
      : theme.navy);
  const darkGold = theme.darkGold ?? '#8A6A12';
  const ctaText = theme.ctaText ?? pickReadableTextOn(theme.sky, theme.paper, theme.navy);
  const ctaHoverBg = theme.ctaHoverBg ?? theme.leaf;
  const ctaHoverText = theme.ctaHoverText ?? pickReadableTextOn(ctaHoverBg, theme.paper, midnight);

  return {
    midnight,
    darkGold,
    ctaText,
    ctaHoverBg,
    ctaHoverText,
  };
}
