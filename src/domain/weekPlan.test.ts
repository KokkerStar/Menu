import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import {
  ALL_SLOT_KEYS,
  areWeekPlansEqual,
  clearSlot,
  countDishSlots,
  countPlannedSlots,
  countShoppingDishes,
  DAYS,
  findFirstDishSlot,
  formatSlotLabel,
  formatSlotTitle,
  hasPlannedDishes,
  isSlotKey,
  keepExistingDishes,
  makeSlotKey,
  MEALS,
  moveOrSwapSlot,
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
    expect(countPlannedSlots(empty)).toBe(0);
    expect(countPlannedSlots(plan)).toBe(4);
  });

  it('formats lowercase Polish slot labels for notices', () => {
    expect(formatSlotLabel('mon-lunch')).toBe('poniedziałek, obiad');
    expect(formatSlotLabel('wed-breakfast')).toBe('środa, śniadanie');
    expect(formatSlotLabel('sun-dinner')).toBe('niedziela, kolacja');
  });

  it('counts shopping dish occurrences from week plan and selected ids without double counting', () => {
    const emptyPlan: WeekPlan = {};
    expect(Array.from(countShoppingDishes(emptyPlan, []).entries())).toEqual([]);

    const plan: WeekPlan = {
      'mon-lunch': 'dish-1',
      'wed-dinner': 'dish-1',
      'fri-breakfast': 'dish-2',
    };
    const selectedIds = ['dish-1', 'dish-2', 'dish-3', 'dish-3'];
    const planSnapshot = { ...plan };
    const selectedSnapshot = [...selectedIds];

    const counts = countShoppingDishes(plan, selectedIds);

    expect(counts.get('dish-1')).toBe(2);
    expect(counts.get('dish-2')).toBe(1);
    expect(counts.get('dish-3')).toBe(1);
    expect(counts.size).toBe(3);
    expect(plan).toEqual(planSnapshot);
    expect(selectedIds).toEqual(selectedSnapshot);

    const afterUnselectingPlanned = countShoppingDishes(plan, ['dish-3']);
    expect(afterUnselectingPlanned.get('dish-1')).toBe(2);
    expect(afterUnselectingPlanned.get('dish-2')).toBe(1);
    expect(afterUnselectingPlanned.get('dish-3')).toBe(1);

    const afterClearingLastSlot = countShoppingDishes(
      clearSlot(plan, 'fri-breakfast'),
      ['dish-2'],
    );
    expect(afterClearingLastSlot.get('dish-2')).toBe(1);
  });

  it('finds the first slot for a dish from Monday to Sunday, breakfast -> lunch -> dinner', () => {
    const plan: WeekPlan = {
      'tue-breakfast': 'dish-1',
      'mon-dinner': 'dish-1',
      'mon-lunch': 'dish-1',
      'mon-breakfast': 'dish-2',
      'sun-dinner': 'dish-3',
    };

    expect(findFirstDishSlot(plan, 'dish-1')).toBe('mon-lunch');
    expect(findFirstDishSlot(clearSlot(plan, 'mon-lunch'), 'dish-1')).toBe(
      'mon-dinner',
    );
    expect(
      findFirstDishSlot(
        clearSlot(clearSlot(plan, 'mon-lunch'), 'mon-dinner'),
        'dish-1',
      ),
    ).toBe('tue-breakfast');
    expect(findFirstDishSlot(plan, 'dish-2')).toBe('mon-breakfast');
    expect(findFirstDishSlot(plan, 'dish-3')).toBe('sun-dinner');
    expect(findFirstDishSlot(plan, 'missing')).toBeNull();
    expect(findFirstDishSlot(plan, '')).toBeNull();
    expect(findFirstDishSlot({}, 'dish-1')).toBeNull();
  });

  it('moves a dish to an empty slot, swaps two filled slots, and leaves plan unchanged for same or empty source slot', () => {
    const initial: WeekPlan = {
      'mon-lunch': 'dish-1',
      'wed-dinner': 'dish-2',
    };

    // Move to empty slot
    const moved = moveOrSwapSlot(initial, 'mon-lunch', 'tue-breakfast');
    expect(moved).toEqual({
      'tue-breakfast': 'dish-1',
      'wed-dinner': 'dish-2',
    });
    expect('mon-lunch' in moved).toBe(false);
    expect(initial).toEqual({
      'mon-lunch': 'dish-1',
      'wed-dinner': 'dish-2',
    });

    // Swap two filled slots
    const swapped = moveOrSwapSlot(initial, 'mon-lunch', 'wed-dinner');
    expect(swapped).toEqual({
      'mon-lunch': 'dish-2',
      'wed-dinner': 'dish-1',
    });
    expect(initial).toEqual({
      'mon-lunch': 'dish-1',
      'wed-dinner': 'dish-2',
    });

    // Drop on the same slot -> unchanged
    const sameSlot = moveOrSwapSlot(initial, 'mon-lunch', 'mon-lunch');
    expect(sameSlot).toEqual(initial);
    expect(areWeekPlansEqual(initial, sameSlot)).toBe(true);

    // Move from empty slot -> unchanged
    const fromEmpty = moveOrSwapSlot(initial, 'fri-lunch', 'mon-lunch');
    expect(fromEmpty).toEqual(initial);
    expect(areWeekPlansEqual(initial, fromEmpty)).toBe(true);
  });

  it('compares week plans ignoring empty values', () => {
    expect(areWeekPlansEqual({}, {})).toBe(true);
    expect(
      areWeekPlansEqual(
        { 'mon-lunch': 'dish-1', 'tue-lunch': '' },
        { 'mon-lunch': 'dish-1' },
      ),
    ).toBe(true);
    expect(
      areWeekPlansEqual({ 'mon-lunch': 'dish-1' }, { 'mon-lunch': 'dish-2' }),
    ).toBe(false);
    expect(
      areWeekPlansEqual({ 'mon-lunch': 'dish-1' }, { 'tue-lunch': 'dish-1' }),
    ).toBe(false);
  });
});
