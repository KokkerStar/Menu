import { normalizeTheme, type ThemeSettings } from '../domain/theme';

export const THEME_STORAGE_KEY = 'menu.theme.v1';

export function loadTheme(storage: Storage): ThemeSettings {
  try {
    const raw = storage.getItem(THEME_STORAGE_KEY);
    if (raw === null) {
      return normalizeTheme(undefined);
    }

    const parsed: unknown = JSON.parse(raw);
    return normalizeTheme(parsed);
  } catch {
    return normalizeTheme(undefined);
  }
}

export function saveTheme(storage: Storage, settings: ThemeSettings): void {
  const normalized = normalizeTheme(settings);
  storage.setItem(THEME_STORAGE_KEY, JSON.stringify(normalized));
}
