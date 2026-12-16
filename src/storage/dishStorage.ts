import { type Dish, sampleDishes } from '../domain/dish';

export const STORAGE_KEY = 'menu.dishes.v1';

function isDish(value: unknown): value is Dish {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    Array.isArray(candidate.ingredients) &&
    candidate.ingredients.every((item) => typeof item === 'string')
  );
}

export function loadDishes(storage: Storage): Dish[] {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) {
    return sampleDishes();
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isDish)) {
      return [];
    }

    return parsed.map((dish) => ({
      id: dish.id,
      name: dish.name,
      ingredients: [...dish.ingredients],
    }));
  } catch {
    return [];
  }
}

export function saveDishes(storage: Storage, dishes: Dish[]): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(dishes));
}
