import { describe, expect, it, vi } from 'vitest';
import {
  loadWeekPlan,
  saveWeekPlan,
  WEEK_PLAN_STORAGE_KEY,
} from './weekPlanStorage';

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

describe('weekPlanStorage', () => {
  it('uses menu.weekPlan.v1 as key and returns empty plan when absent without writing', () => {
    const storage = createMemoryStorage();
    const setItemSpy = vi.spyOn(storage, 'setItem');

    expect(WEEK_PLAN_STORAGE_KEY).toBe('menu.weekPlan.v1');
    expect(loadWeekPlan(storage)).toEqual({});
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('saves and loads slots in { slots } format including duplicate dish ids across slots', () => {
    const storage = createMemoryStorage();

    saveWeekPlan(storage, {
      'mon-lunch': 'dish-1',
      'wed-dinner': 'dish-1',
      'sun-breakfast': 'dish-2',
    });

    expect(storage.getItem(WEEK_PLAN_STORAGE_KEY)).toBe(
      JSON.stringify({
        slots: {
          'mon-lunch': 'dish-1',
          'wed-dinner': 'dish-1',
          'sun-breakfast': 'dish-2',
        },
      }),
    );

    expect(loadWeekPlan(storage)).toEqual({
      'mon-lunch': 'dish-1',
      'wed-dinner': 'dish-1',
      'sun-breakfast': 'dish-2',
    });
  });

  it('saves and loads an empty plan', () => {
    const storage = createMemoryStorage();

    saveWeekPlan(storage, {});

    expect(storage.getItem(WEEK_PLAN_STORAGE_KEY)).toBe(
      JSON.stringify({ slots: {} }),
    );
    expect(loadWeekPlan(storage)).toEqual({});
  });

  it('skips unknown slot keys, prototype-related keys, and non-string values without writing', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      WEEK_PLAN_STORAGE_KEY,
      '{"slots":{"__proto__":"dish-proto","constructor":"dish-ctor","toString":"dish-str","mon-snack":"dish-x","unknown":"dish-y","mon-breakfast":123,"mon-lunch":"dish-1","tue-lunch":null,"wed-lunch":true,"thu-lunch":["dish-2"],"fri-lunch":{"id":"dish-3"},"sat-lunch":"","sun-dinner":"dish-4"}}',
    );
    const setItemSpy = vi.spyOn(storage, 'setItem');

    const loaded = loadWeekPlan(storage);

    expect(loaded).toEqual({
      'mon-lunch': 'dish-1',
      'sun-dinner': 'dish-4',
    });
    expect(Object.keys(loaded)).toEqual(['mon-lunch', 'sun-dinner']);
    expect(Object.getPrototypeOf(loaded)).toBe(Object.prototype);
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('returns empty plan without throwing on corrupted JSON or invalid shapes', () => {
    const storage = createMemoryStorage();

    storage.setItem(WEEK_PLAN_STORAGE_KEY, '{broken json');
    expect(loadWeekPlan(storage)).toEqual({});

    storage.setItem(WEEK_PLAN_STORAGE_KEY, 'null');
    expect(loadWeekPlan(storage)).toEqual({});

    storage.setItem(WEEK_PLAN_STORAGE_KEY, JSON.stringify(['mon-lunch']));
    expect(loadWeekPlan(storage)).toEqual({});

    storage.setItem(WEEK_PLAN_STORAGE_KEY, JSON.stringify({}));
    expect(loadWeekPlan(storage)).toEqual({});

    storage.setItem(
      WEEK_PLAN_STORAGE_KEY,
      JSON.stringify({ slots: ['dish-1'] }),
    );
    expect(loadWeekPlan(storage)).toEqual({});

    storage.setItem(WEEK_PLAN_STORAGE_KEY, JSON.stringify({ slots: null }));
    expect(loadWeekPlan(storage)).toEqual({});
  });

  it('returns empty plan without throwing if storage.getItem throws', () => {
    const brokenStorage = {
      ...createMemoryStorage(),
      getItem() {
        throw new Error('Storage blocked');
      },
    };

    expect(loadWeekPlan(brokenStorage)).toEqual({});
  });

  it('propagates storage error on saveWeekPlan', () => {
    const blockedStorage = {
      ...createMemoryStorage(),
      setItem() {
        throw new Error('QuotaExceededError');
      },
    };

    expect(() => saveWeekPlan(blockedStorage, { 'mon-lunch': 'dish-1' })).toThrow(
      'QuotaExceededError',
    );
  });
});
