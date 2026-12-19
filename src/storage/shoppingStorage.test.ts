import { describe, expect, it } from 'vitest';
import {
  loadShopping,
  saveShopping,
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
  it('uses menu.shopping.v1 as storage key and returns empty state when absent', () => {
    const storage = createMemoryStorage();

    expect(SHOPPING_STORAGE_KEY).toBe('menu.shopping.v1');
    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });
  });

  it('saves and loads state in { dishIds, bought } format without duplicates', () => {
    const storage = createMemoryStorage();

    saveShopping(storage, {
      dishIds: ['dish-1', 'dish-2', 'dish-1'],
      bought: ['jajka', 'masło', 'jajka'],
    });

    expect(storage.getItem(SHOPPING_STORAGE_KEY)).toBe(
      JSON.stringify({
        dishIds: ['dish-1', 'dish-2'],
        bought: ['jajka', 'masło'],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1', 'dish-2'],
      bought: ['jajka', 'masło'],
    });
  });

  it('saves and loads an empty state', () => {
    const storage = createMemoryStorage();

    saveShopping(storage, { dishIds: [], bought: [] });

    expect(storage.getItem(SHOPPING_STORAGE_KEY)).toBe(
      JSON.stringify({ dishIds: [], bought: [] }),
    );
    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });
  });

  it('loads legacy T09 data without bought field as empty bought', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-1', 'dish-2'] }),
    );

    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1', 'dish-2'],
      bought: [],
    });
  });

  it('keeps dishIds when only bought is corrupted', () => {
    const storage = createMemoryStorage();

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-1'], bought: 'jajka' }),
    );
    expect(loadShopping(storage)).toEqual({ dishIds: ['dish-1'], bought: [] });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-1', 'dish-2'], bought: [1, 2] }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1', 'dish-2'],
      bought: [],
    });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-1'], bought: null }),
    );
    expect(loadShopping(storage)).toEqual({ dishIds: ['dish-1'], bought: [] });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-1'], bought: ['jajka', null] }),
    );
    expect(loadShopping(storage)).toEqual({ dishIds: ['dish-1'], bought: [] });
  });

  it('returns empty state without throwing when JSON is corrupted', () => {
    const storage = createMemoryStorage();
    storage.setItem(SHOPPING_STORAGE_KEY, '{uszkodzony json');

    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });
  });

  it('returns empty state without throwing when stored JSON has invalid shape', () => {
    const storage = createMemoryStorage();

    storage.setItem(SHOPPING_STORAGE_KEY, 'null');
    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(['dish-1']));
    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({}));
    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({ dishIds: 'dish-1' }));
    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({ dishIds: [1, 2] }));
    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-1', null], bought: ['jajka'] }),
    );
    expect(loadShopping(storage)).toEqual({ dishIds: [], bought: [] });
  });
});
