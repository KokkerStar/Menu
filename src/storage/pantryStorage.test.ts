import { describe, expect, it, vi } from 'vitest';
import {
  loadPantry,
  PANTRY_STORAGE_KEY,
  savePantry,
} from './pantryStorage';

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

describe('pantryStorage', () => {
  it('uses menu.pantry.v1 as storage key and returns [] when absent without writing', () => {
    const storage = createMemoryStorage();
    const setItemSpy = vi.spyOn(storage, 'setItem');

    expect(PANTRY_STORAGE_KEY).toBe('menu.pantry.v1');
    expect(loadPantry(storage)).toEqual([]);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('saves and loads items in { items: string[] } format without exact duplicates', () => {
    const storage = createMemoryStorage();

    savePantry(storage, ['jajka', 'mąka 500 g', 'jajka']);

    expect(storage.getItem(PANTRY_STORAGE_KEY)).toBe(
      JSON.stringify({ items: ['jajka', 'mąka 500 g'] }),
    );
    expect(loadPantry(storage)).toEqual(['jajka', 'mąka 500 g']);
  });

  it('saves and loads an empty list', () => {
    const storage = createMemoryStorage();

    savePantry(storage, []);

    expect(storage.getItem(PANTRY_STORAGE_KEY)).toBe(
      JSON.stringify({ items: [] }),
    );
    expect(loadPantry(storage)).toEqual([]);
  });

  it('returns [] without throwing or writing when JSON is corrupted', () => {
    const storage = createMemoryStorage();
    storage.setItem(PANTRY_STORAGE_KEY, '{uszkodzony json');
    const setItemSpy = vi.spyOn(storage, 'setItem');

    expect(loadPantry(storage)).toEqual([]);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('returns [] without throwing when stored JSON has invalid shape or non-string items', () => {
    const storage = createMemoryStorage();

    storage.setItem(PANTRY_STORAGE_KEY, 'null');
    expect(loadPantry(storage)).toEqual([]);

    storage.setItem(PANTRY_STORAGE_KEY, JSON.stringify(['jajka']));
    expect(loadPantry(storage)).toEqual([]);

    storage.setItem(PANTRY_STORAGE_KEY, JSON.stringify({}));
    expect(loadPantry(storage)).toEqual([]);

    storage.setItem(PANTRY_STORAGE_KEY, JSON.stringify({ items: 'jajka' }));
    expect(loadPantry(storage)).toEqual([]);

    storage.setItem(PANTRY_STORAGE_KEY, JSON.stringify({ items: ['jajka', 42] }));
    expect(loadPantry(storage)).toEqual([]);

    storage.setItem(
      PANTRY_STORAGE_KEY,
      JSON.stringify({ items: ['jajka', null] }),
    );
    expect(loadPantry(storage)).toEqual([]);
  });

  it('returns [] without throwing when storage.getItem throws', () => {
    const storage = createMemoryStorage();
    vi.spyOn(storage, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(loadPantry(storage)).toEqual([]);
  });
});
