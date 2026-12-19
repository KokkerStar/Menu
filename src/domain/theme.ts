export type ThemeMode = 'system' | 'light' | 'dark';

export type ResolvedThemeMode = 'light' | 'dark';

export type AccentId = 'brown' | 'green' | 'blue' | 'burgundy' | 'terracotta';

export type ThemeSettings = {
  mode: ThemeMode;
  accent: AccentId;
};

export type AccentPalette = {
  accent: string;
  hover: string;
  onAccent: string;
};

export type AccentDefinition = {
  name: string;
  light: AccentPalette;
  dark: AccentPalette;
};

export const DEFAULT_THEME: Readonly<ThemeSettings> = Object.freeze({
  mode: 'system',
  accent: 'brown',
});

export const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

export const THEME_MODE_LABELS: Readonly<Record<ThemeMode, string>> =
  Object.freeze({
    system: 'Systemowy',
    light: 'Jasny',
    dark: 'Ciemny',
  });

export const ACCENT_IDS: readonly AccentId[] = [
  'brown',
  'green',
  'blue',
  'burgundy',
  'terracotta',
];

export const ACCENTS: Readonly<Record<AccentId, AccentDefinition>> =
  Object.freeze({
    brown: {
      name: 'Brązowy',
      light: { accent: '#2c2620', hover: '#423930', onAccent: '#fffdf9' },
      dark: { accent: '#e0cfb4', hover: '#efe2cd', onAccent: '#1a1512' },
    },
    green: {
      name: 'Zielony',
      light: { accent: '#2f5d3a', hover: '#24492d', onAccent: '#fffdf9' },
      dark: { accent: '#8fcf9f', hover: '#aedfba', onAccent: '#1a1512' },
    },
    blue: {
      name: 'Niebieski',
      light: { accent: '#1d4e89', hover: '#163c6a', onAccent: '#fffdf9' },
      dark: { accent: '#8ab8ee', hover: '#b0d0f5', onAccent: '#1a1512' },
    },
    burgundy: {
      name: 'Bordowy',
      light: { accent: '#8a2a3c', hover: '#6d1f2e', onAccent: '#fffdf9' },
      dark: { accent: '#f0a0ae', hover: '#f6bfc8', onAccent: '#1a1512' },
    },
    terracotta: {
      name: 'Ceglasty',
      light: { accent: '#a3471b', hover: '#823713', onAccent: '#fffdf9' },
      dark: { accent: '#f0a878', hover: '#f6c4a2', onAccent: '#1a1512' },
    },
  });

export const THEME_COLOR_BY_MODE: Readonly<Record<ResolvedThemeMode, string>> =
  Object.freeze({
    light: '#f5f1e8',
    dark: '#17140f',
  });

const VALID_THEME_MODES = new Set<string>(THEME_MODES);
const VALID_ACCENT_IDS = new Set<string>(ACCENT_IDS);

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && VALID_THEME_MODES.has(value);
}

function isAccentId(value: unknown): value is AccentId {
  return typeof value === 'string' && VALID_ACCENT_IDS.has(value);
}

export function normalizeTheme(value: unknown): ThemeSettings {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ...DEFAULT_THEME };
  }

  const record = value as Record<string, unknown>;
  const rawMode = Object.prototype.hasOwnProperty.call(record, 'mode')
    ? record.mode
    : undefined;
  const rawAccent = Object.prototype.hasOwnProperty.call(record, 'accent')
    ? record.accent
    : undefined;

  return {
    mode: isThemeMode(rawMode) ? rawMode : DEFAULT_THEME.mode,
    accent: isAccentId(rawAccent) ? rawAccent : DEFAULT_THEME.accent,
  };
}

export function resolveMode(
  mode: ThemeMode,
  prefersDark: boolean,
): ResolvedThemeMode {
  if (mode === 'system') {
    return prefersDark ? 'dark' : 'light';
  }
  return mode;
}
