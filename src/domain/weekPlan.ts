import type { Dish } from './dish';

export type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type Meal = 'breakfast' | 'lunch' | 'dinner';
export type SlotKey = `${Day}-${Meal}`;
export type WeekPlan = Partial<Record<SlotKey, string>>;

export type DayInfo = {
  readonly id: Day;
  readonly label: string;
};

export type MealInfo = {
  readonly id: Meal;
  readonly label: string;
};

export const DAYS: readonly DayInfo[] = [
  { id: 'mon', label: 'Poniedziałek' },
  { id: 'tue', label: 'Wtorek' },
  { id: 'wed', label: 'Środa' },
  { id: 'thu', label: 'Czwartek' },
  { id: 'fri', label: 'Piątek' },
  { id: 'sat', label: 'Sobota' },
  { id: 'sun', label: 'Niedziela' },
];

export const MEALS: readonly MealInfo[] = [
  { id: 'breakfast', label: 'Śniadanie' },
  { id: 'lunch', label: 'Obiad' },
  { id: 'dinner', label: 'Kolacja' },
];

export function makeSlotKey(day: Day, meal: Meal): SlotKey {
  return `${day}-${meal}`;
}

export const ALL_SLOT_KEYS: readonly SlotKey[] = DAYS.flatMap((day) =>
  MEALS.map((meal) => makeSlotKey(day.id, meal.id)),
);

const VALID_SLOT_KEY_SET: ReadonlySet<string> = new Set<string>(ALL_SLOT_KEYS);

const SLOT_LABELS = new Map<SlotKey, { dayLabel: string; mealLabel: string }>(
  DAYS.flatMap((day) =>
    MEALS.map((meal) => [
      makeSlotKey(day.id, meal.id),
      { dayLabel: day.label, mealLabel: meal.label },
    ]),
  ),
);

export function isSlotKey(value: string): value is SlotKey {
  return VALID_SLOT_KEY_SET.has(value);
}

export function getSlotLabels(slot: SlotKey): {
  dayLabel: string;
  mealLabel: string;
} {
  const labels = SLOT_LABELS.get(slot);
  if (!labels) {
    return { dayLabel: '', mealLabel: '' };
  }
  return labels;
}

export function formatSlotTitle(slot: SlotKey): string {
  const { dayLabel, mealLabel } = getSlotLabels(slot);
  return `${dayLabel}, ${mealLabel}`;
}

export function formatSlotLabel(slot: SlotKey): string {
  const { dayLabel, mealLabel } = getSlotLabels(slot);
  return `${dayLabel.toLocaleLowerCase('pl')}, ${mealLabel.toLocaleLowerCase('pl')}`;
}

export function setSlotDish(
  plan: WeekPlan,
  slot: SlotKey,
  dishId: string,
): WeekPlan {
  const next: WeekPlan = {};
  for (const key of ALL_SLOT_KEYS) {
    if (key === slot) {
      next[key] = dishId;
    } else if (Object.prototype.hasOwnProperty.call(plan, key)) {
      const value = plan[key];
      if (typeof value === 'string' && value.length > 0) {
        next[key] = value;
      }
    }
  }
  return next;
}

export function clearSlot(plan: WeekPlan, slot: SlotKey): WeekPlan {
  const next: WeekPlan = {};
  for (const key of ALL_SLOT_KEYS) {
    if (key !== slot && Object.prototype.hasOwnProperty.call(plan, key)) {
      const value = plan[key];
      if (typeof value === 'string' && value.length > 0) {
        next[key] = value;
      }
    }
  }
  return next;
}

export function moveOrSwapSlot(
  plan: WeekPlan,
  fromSlot: SlotKey,
  toSlot: SlotKey,
): WeekPlan {
  const fromValue = Object.prototype.hasOwnProperty.call(plan, fromSlot)
    ? plan[fromSlot]
    : undefined;
  const fromDish =
    typeof fromValue === 'string' && fromValue.length > 0
      ? fromValue
      : undefined;

  const toValue = Object.prototype.hasOwnProperty.call(plan, toSlot)
    ? plan[toSlot]
    : undefined;
  const toDish =
    typeof toValue === 'string' && toValue.length > 0 ? toValue : undefined;

  const shouldMove = fromSlot !== toSlot && fromDish !== undefined;
  const next: WeekPlan = {};

  for (const key of ALL_SLOT_KEYS) {
    if (shouldMove) {
      if (key === toSlot) {
        next[key] = fromDish;
        continue;
      }
      if (key === fromSlot) {
        if (toDish !== undefined) {
          next[key] = toDish;
        }
        continue;
      }
    }
    if (Object.prototype.hasOwnProperty.call(plan, key)) {
      const value = plan[key];
      if (typeof value === 'string' && value.length > 0) {
        next[key] = value;
      }
    }
  }

  return next;
}

export function areWeekPlansEqual(a: WeekPlan, b: WeekPlan): boolean {
  for (const key of ALL_SLOT_KEYS) {
    const aValue = Object.prototype.hasOwnProperty.call(a, key)
      ? a[key]
      : undefined;
    const bValue = Object.prototype.hasOwnProperty.call(b, key)
      ? b[key]
      : undefined;
    const normA =
      typeof aValue === 'string' && aValue.length > 0 ? aValue : undefined;
    const normB =
      typeof bValue === 'string' && bValue.length > 0 ? bValue : undefined;
    if (normA !== normB) {
      return false;
    }
  }
  return true;
}

export function keepExistingDishes(
  plan: WeekPlan,
  dishes: readonly Dish[],
): WeekPlan {
  const existingIds = new Set(dishes.map((dish) => dish.id));
  const next: WeekPlan = {};
  for (const key of ALL_SLOT_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(plan, key)) {
      continue;
    }
    const value = plan[key];
    if (typeof value === 'string' && existingIds.has(value)) {
      next[key] = value;
    }
  }
  return next;
}

export function countDishSlots(plan: WeekPlan, dishId: string): number {
  let count = 0;
  for (const key of ALL_SLOT_KEYS) {
    if (
      Object.prototype.hasOwnProperty.call(plan, key) &&
      plan[key] === dishId
    ) {
      count += 1;
    }
  }
  return count;
}

export function hasPlannedDishes(plan: WeekPlan): boolean {
  return countPlannedSlots(plan) > 0;
}

export function countPlannedSlots(plan: WeekPlan): number {
  let count = 0;
  for (const key of ALL_SLOT_KEYS) {
    if (Object.prototype.hasOwnProperty.call(plan, key)) {
      const value = plan[key];
      if (typeof value === 'string' && value.length > 0) {
        count += 1;
      }
    }
  }
  return count;
}

export function countShoppingDishes(
  plan: WeekPlan,
  selectedIds: readonly string[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const key of ALL_SLOT_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(plan, key)) {
      continue;
    }
    const dishId = plan[key];
    if (typeof dishId === 'string' && dishId.length > 0) {
      counts.set(dishId, (counts.get(dishId) ?? 0) + 1);
    }
  }

  for (const dishId of selectedIds) {
    if (dishId.length > 0 && !counts.has(dishId)) {
      counts.set(dishId, 1);
    }
  }

  return counts;
}

export function findFirstDishSlot(
  plan: WeekPlan,
  dishId: string,
): SlotKey | null {
  if (dishId.length === 0) {
    return null;
  }
  for (const key of ALL_SLOT_KEYS) {
    if (
      Object.prototype.hasOwnProperty.call(plan, key) &&
      plan[key] === dishId
    ) {
      return key;
    }
  }
  return null;
}
