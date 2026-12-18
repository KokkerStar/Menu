import { describe, expect, it } from 'vitest';
import {
  loadSelectedIds,
  saveSelectedIds,
  SHOPPING_STORAGE_KEY,
} from './shoppingStorage';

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

describe('shoppingStorage', () => {
  it('uses menu.shopping.v1 as storage key and returns empty array when absent', () => {
    const storage = createMemoryStorage();

    expect(SHOPPING_STORAGE_KEY).toBe('menu.shopping.v1');
    expect(loadSelectedIds(storage)).toEqual([]);
  });

  it('saves ids in { dishIds: string[] } format and loads them back', () => {
    const storage = createMemoryStorage();

    saveSelectedIds(storage, ['dish-1', 'dish-2']);

    expect(storage.getItem(SHOPPING_STORAGE_KEY)).toBe(
      JSON.stringify({ dishIds: ['dish-1', 'dish-2'] }),
    );
    expect(loadSelectedIds(storage)).toEqual(['dish-1', 'dish-2']);
  });

  it('saves and loads an empty selection', () => {
    const storage = createMemoryStorage();

    saveSelectedIds(storage, []);

    expect(storage.getItem(SHOPPING_STORAGE_KEY)).toBe(JSON.stringify({ dishIds: [] }));
    expect(loadSelectedIds(storage)).toEqual([]);
  });

  it('returns empty array without throwing when JSON is corrupted', () => {
    const storage = createMemoryStorage();
    storage.setItem(SHOPPING_STORAGE_KEY, '{uszkodzony json');

    expect(loadSelectedIds(storage)).toEqual([]);
  });

  it('returns empty array without throwing when stored JSON has invalid shape', () => {
    const storage = createMemoryStorage();

    storage.setItem(SHOPPING_STORAGE_KEY, 'null');
    expect(loadSelectedIds(storage)).toEqual([]);

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(['dish-1']));
    expect(loadSelectedIds(storage)).toEqual([]);

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({}));
    expect(loadSelectedIds(storage)).toEqual([]);

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({ dishIds: 'dish-1' }));
    expect(loadSelectedIds(storage)).toEqual([]);

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({ dishIds: [1, 2] }));
    expect(loadSelectedIds(storage)).toEqual([]);

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({ dishIds: ['dish-1', null] }));
    expect(loadSelectedIds(storage)).toEqual([]);
  });
});
