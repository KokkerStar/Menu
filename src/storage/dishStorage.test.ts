import { describe, expect, it } from 'vitest';
import { type Dish, sampleDishes } from '../domain/dish';
import { loadDishes, saveDishes, STORAGE_KEY } from './dishStorage';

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

describe('dishStorage', () => {
  it('returns sample dishes when storage has no data under STORAGE_KEY', () => {
    const storage = createMemoryStorage();

    expect(loadDishes(storage)).toEqual(sampleDishes());
  });

  it('saves dishes under STORAGE_KEY and loads back the same dishes', () => {
    const storage = createMemoryStorage();
    const dishes: Dish[] = [
      { id: '1', name: 'Tosty', ingredients: ['chleb', 'ser', 'masło'] },
      { id: '2', name: 'Owsianka', ingredients: ['płatki owsiane', 'mleko', 'banan'] },
    ];

    saveDishes(storage, dishes);

    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(loadDishes(storage)).toEqual(dishes);
  });

  it('loads empty array when empty list was explicitly saved', () => {
    const storage = createMemoryStorage();

    saveDishes(storage, []);

    expect(loadDishes(storage)).toEqual([]);
  });

  it('returns empty array without throwing when JSON is corrupted', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, '{uszkodzony json');

    expect(loadDishes(storage)).toEqual([]);
  });

  it('returns empty array when stored JSON has invalid shape', () => {
    const storage = createMemoryStorage();

    storage.setItem(STORAGE_KEY, JSON.stringify({ name: 'nie tablica' }));
    expect(loadDishes(storage)).toEqual([]);

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: '1', name: 'Bez składników' }]),
    );
    expect(loadDishes(storage)).toEqual([]);

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: 123, name: 'Złe id', ingredients: ['sól'] }]),
    );
    expect(loadDishes(storage)).toEqual([]);

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: '1', name: 'Zły składnik', ingredients: [42] }]),
    );
    expect(loadDishes(storage)).toEqual([]);
  });

  it('keeps valid servings and drops only the broken value', () => {
    const storage = createMemoryStorage();
    const dish = { id: '1', name: 'Zupa', ingredients: ['woda'] };

    saveDishes(storage, [{ ...dish, servings: 4 }]);
    expect(loadDishes(storage)).toEqual([{ ...dish, servings: 4 }]);

    for (const servings of [0, 2.5, 51, '4', null]) {
      storage.setItem(STORAGE_KEY, JSON.stringify([{ ...dish, servings }]));
      const [loaded] = loadDishes(storage);
      expect(loaded).toEqual(dish);
      expect('servings' in loaded).toBe(false);
    }
  });
});
