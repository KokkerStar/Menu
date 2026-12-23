import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import {
  ALL_SLOT_KEYS,
  clearSlot,
  countDishSlots,
  DAYS,
  formatSlotTitle,
  hasPlannedDishes,
  isSlotKey,
  keepExistingDishes,
  makeSlotKey,
  MEALS,
  setSlotDish,
  type WeekPlan,
} from './weekPlan';

const DISHES: Dish[] = [
  { id: 'dish-1', name: 'Zupa pomidorowa', ingredients: ['pomidory'] },
  { id: 'dish-2', name: 'Jajecznica', ingredients: ['jajka'] },
  { id: 'dish-3', name: 'Naleśniki', ingredients: ['mąka', 'mleko'] },
];

describe('weekPlan domain', () => {
  it('defines 7 Polish days, 3 Polish meals, and 21 unique slot keys', () => {
    expect(DAYS).toEqual([
      { id: 'mon', label: 'Poniedziałek' },
      { id: 'tue', label: 'Wtorek' },
      { id: 'wed', label: 'Środa' },
      { id: 'thu', label: 'Czwartek' },
      { id: 'fri', label: 'Piątek' },
      { id: 'sat', label: 'Sobota' },
      { id: 'sun', label: 'Niedziela' },
    ]);
    expect(MEALS).toEqual([
      { id: 'breakfast', label: 'Śniadanie' },
      { id: 'lunch', label: 'Obiad' },
      { id: 'dinner', label: 'Kolacja' },
    ]);
    expect(ALL_SLOT_KEYS).toHaveLength(21);
    expect(new Set(ALL_SLOT_KEYS).size).toBe(21);
    expect(makeSlotKey('mon', 'lunch')).toBe('mon-lunch');
    expect(formatSlotTitle('mon-lunch')).toBe('Poniedziałek, Obiad');
  });

  it('validates known slot keys and rejects unknown or prototype keys', () => {
    expect(isSlotKey('mon-breakfast')).toBe(true);
    expect(isSlotKey('sun-dinner')).toBe(true);
    expect(isSlotKey('mon-snack')).toBe(false);
    expect(isSlotKey('__proto__')).toBe(false);
    expect(isSlotKey('constructor')).toBe(false);
    expect(isSlotKey('toString')).toBe(false);
  });

  it('sets a dish in a slot, replaces previous value, allows duplicates across slots, and does not mutate input', () => {
    const initial: WeekPlan = { 'mon-lunch': 'dish-1' };

    const withSecond = setSlotDish(initial, 'tue-dinner', 'dish-1');
    expect(withSecond).toEqual({
      'mon-lunch': 'dish-1',
      'tue-dinner': 'dish-1',
    });
    expect(initial).toEqual({ 'mon-lunch': 'dish-1' });

    const replaced = setSlotDish(withSecond, 'mon-lunch', 'dish-2');
    expect(replaced).toEqual({
      'mon-lunch': 'dish-2',
      'tue-dinner': 'dish-1',
    });
    expect(withSecond).toEqual({
      'mon-lunch': 'dish-1',
      'tue-dinner': 'dish-1',
    });
  });

  it('clears a single slot without affecting other slots or mutating input', () => {
    const initial: WeekPlan = {
      'mon-lunch': 'dish-1',
      'wed-lunch': 'dish-1',
      'fri-breakfast': 'dish-2',
    };

    const next = clearSlot(initial, 'mon-lunch');
    expect(next).toEqual({
      'wed-lunch': 'dish-1',
      'fri-breakfast': 'dish-2',
    });
    expect('mon-lunch' in next).toBe(false);
    expect(initial).toEqual({
      'mon-lunch': 'dish-1',
      'wed-lunch': 'dish-1',
      'fri-breakfast': 'dish-2',
    });

    expect(clearSlot(next, 'sun-dinner')).toEqual(next);
  });

  it('keeps only slots pointing to existing dishes without mutating input', () => {
    const plan: WeekPlan = {
      'mon-lunch': 'dish-1',
      'tue-breakfast': 'missing-dish',
      'thu-dinner': 'dish-3',
      'sun-lunch': 'also-missing',
    };

    const filtered = keepExistingDishes(plan, DISHES);
    expect(filtered).toEqual({
      'mon-lunch': 'dish-1',
      'thu-dinner': 'dish-3',
    });
    expect(plan).toEqual({
      'mon-lunch': 'dish-1',
      'tue-breakfast': 'missing-dish',
      'thu-dinner': 'dish-3',
      'sun-lunch': 'also-missing',
    });
  });

  it('counts how many slots use a given dish id and checks whether plan has dishes', () => {
    const empty: WeekPlan = {};
    expect(countDishSlots(empty, 'dish-1')).toBe(0);
    expect(hasPlannedDishes(empty)).toBe(false);

    const plan: WeekPlan = {
      'mon-lunch': 'dish-1',
      'wed-lunch': 'dish-1',
      'fri-dinner': 'dish-1',
      'sat-breakfast': 'dish-2',
    };
    expect(countDishSlots(plan, 'dish-1')).toBe(3);
    expect(countDishSlots(plan, 'dish-2')).toBe(1);
    expect(countDishSlots(plan, 'dish-3')).toBe(0);
    expect(hasPlannedDishes(plan)).toBe(true);
  });
});
