import { type Dish, isDish, sampleDishes } from '../domain/dish';

export const STORAGE_KEY = 'menu.dishes.v1';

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
