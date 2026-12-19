import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME } from '../domain/theme';
import { loadTheme, saveTheme, THEME_STORAGE_KEY } from './themeStorage';

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();

  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

describe('themeStorage', () => {
  it('uses menu.theme.v1 and returns default theme when absent without writing', () => {
    const storage = createMemoryStorage();
    const setItemSpy = vi.spyOn(storage, 'setItem');

    expect(THEME_STORAGE_KEY).toBe('menu.theme.v1');
    expect(loadTheme(storage)).toEqual(DEFAULT_THEME);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('saves and loads valid theme settings', () => {
    const storage = createMemoryStorage();

    saveTheme(storage, { mode: 'dark', accent: 'burgundy' });

    expect(storage.getItem(THEME_STORAGE_KEY)).toBe(
      JSON.stringify({ mode: 'dark', accent: 'burgundy' }),
    );
    expect(loadTheme(storage)).toEqual({ mode: 'dark', accent: 'burgundy' });
  });

  it('falls back per field for partially invalid stored values without writing', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ mode: 'dark', accent: 'neon' }),
    );
    const setItemSpy = vi.spyOn(storage, 'setItem');

    expect(loadTheme(storage)).toEqual({ mode: 'dark', accent: 'brown' });
    expect(setItemSpy).not.toHaveBeenCalled();

    storage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ mode: 'toString', accent: 'green' }),
    );
    expect(loadTheme(storage)).toEqual({ mode: 'system', accent: 'green' });
  });

  it('returns default without throwing for corrupted JSON or invalid shapes', () => {
    const storage = createMemoryStorage();

    storage.setItem(THEME_STORAGE_KEY, '{broken');
    expect(loadTheme(storage)).toEqual(DEFAULT_THEME);

    storage.setItem(THEME_STORAGE_KEY, 'null');
    expect(loadTheme(storage)).toEqual(DEFAULT_THEME);

    storage.setItem(THEME_STORAGE_KEY, JSON.stringify(['dark']));
    expect(loadTheme(storage)).toEqual(DEFAULT_THEME);
  });

  it('returns default without throwing when storage.getItem throws', () => {
    const storage = createMemoryStorage();
    vi.spyOn(storage, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(loadTheme(storage)).toEqual(DEFAULT_THEME);
  });

  it('propagates storage.setItem errors from saveTheme', () => {
    const storage = createMemoryStorage();
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() =>
      saveTheme(storage, { mode: 'dark', accent: 'blue' }),
    ).toThrow('QuotaExceededError');
  });
});
