import { describe, expect, it, vi } from 'vitest';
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
  it('uses menu.shopping.v1 as storage key and returns empty state when absent without writing', () => {
    const storage = createMemoryStorage();
    const setItemSpy = vi.spyOn(storage, 'setItem');

    expect(SHOPPING_STORAGE_KEY).toBe('menu.shopping.v1');
    expect(loadShopping(storage)).toEqual({
      dishIds: [],
      bought: [],
      custom: [],
    });
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('saves and loads state in { dishIds, bought, custom } format without duplicates', () => {
    const storage = createMemoryStorage();

    saveShopping(storage, {
      dishIds: ['dish-1', 'dish-2', 'dish-1'],
      bought: ['jajka', 'masło', 'jajka'],
      custom: ['papier toaletowy', 'kawa', 'kawa'],
    });

    expect(storage.getItem(SHOPPING_STORAGE_KEY)).toBe(
      JSON.stringify({
        dishIds: ['dish-1', 'dish-2'],
        bought: ['jajka', 'masło'],
        custom: ['papier toaletowy', 'kawa'],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1', 'dish-2'],
      bought: ['jajka', 'masło'],
      custom: ['papier toaletowy', 'kawa'],
    });
  });

  it('saves and loads an empty state', () => {
    const storage = createMemoryStorage();

    saveShopping(storage, { dishIds: [], bought: [], custom: [] });

    expect(storage.getItem(SHOPPING_STORAGE_KEY)).toBe(
      JSON.stringify({ dishIds: [], bought: [], custom: [] }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: [],
      bought: [],
      custom: [],
    });
  });

  it('loads legacy T09 data without bought and custom fields without writing', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-1', 'dish-2'] }),
    );
    const setItemSpy = vi.spyOn(storage, 'setItem');

    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1', 'dish-2'],
      bought: [],
      custom: [],
    });
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('loads legacy T10 data without custom field without writing', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-1', 'dish-2'],
        bought: ['jajka', 'masło'],
      }),
    );
    const setItemSpy = vi.spyOn(storage, 'setItem');

    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1', 'dish-2'],
      bought: ['jajka', 'masło'],
      custom: [],
    });
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('reads each field independently so corrupted dishIds does not erase bought or custom', () => {
    const storage = createMemoryStorage();

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: 'dish-1',
        bought: ['kawa'],
        custom: ['kawa', 'papier toaletowy'],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: [],
      bought: ['kawa'],
      custom: ['kawa', 'papier toaletowy'],
    });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-1', null],
        bought: ['jajka'],
        custom: ['mydło'],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: [],
      bought: ['jajka'],
      custom: ['mydło'],
    });
  });

  it('keeps dishIds and custom when only bought is corrupted', () => {
    const storage = createMemoryStorage();

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-1'],
        bought: 'jajka',
        custom: ['kawa'],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1'],
      bought: [],
      custom: ['kawa'],
    });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-1', 'dish-2'],
        bought: [1, 2],
        custom: ['kawa'],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1', 'dish-2'],
      bought: [],
      custom: ['kawa'],
    });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-1'],
        bought: null,
        custom: ['kawa'],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1'],
      bought: [],
      custom: ['kawa'],
    });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-1'],
        bought: ['jajka', null],
        custom: ['kawa'],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1'],
      bought: [],
      custom: ['kawa'],
    });
  });

  it('keeps dishIds and bought when only custom is corrupted', () => {
    const storage = createMemoryStorage();

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-1'],
        bought: ['jajka'],
        custom: 'kawa',
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1'],
      bought: ['jajka'],
      custom: [],
    });

    storage.setItem(
      SHOPPING_STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-1'],
        bought: ['jajka'],
        custom: ['kawa', 123],
      }),
    );
    expect(loadShopping(storage)).toEqual({
      dishIds: ['dish-1'],
      bought: ['jajka'],
      custom: [],
    });
  });

  it('returns empty state without throwing when JSON is corrupted', () => {
    const storage = createMemoryStorage();
    storage.setItem(SHOPPING_STORAGE_KEY, '{uszkodzony json');

    expect(loadShopping(storage)).toEqual({
      dishIds: [],
      bought: [],
      custom: [],
    });
  });

  it('returns empty state without throwing when stored JSON has invalid root shape', () => {
    const storage = createMemoryStorage();

    storage.setItem(SHOPPING_STORAGE_KEY, 'null');
    expect(loadShopping(storage)).toEqual({
      dishIds: [],
      bought: [],
      custom: [],
    });

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(['dish-1']));
    expect(loadShopping(storage)).toEqual({
      dishIds: [],
      bought: [],
      custom: [],
    });

    storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({}));
    expect(loadShopping(storage)).toEqual({
      dishIds: [],
      bought: [],
      custom: [],
    });
  });
});
