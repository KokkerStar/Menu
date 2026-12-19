import { parseIngredients, type Dish } from './dish';
import { parseIngredient } from './quantity';
import { ingredientKey } from './shoppingList';

const EMPTY_PANTRY_ERROR = 'Wpisz, co masz w domu.';

export function addToPantry(
  pantry: string[],
  text: string,
): { pantry: string[] } | { error: string } {
  const parsed = parseIngredients(text);
  if (parsed.length === 0) {
    return { error: EMPTY_PANTRY_ERROR };
  }

  const next: string[] = [];
  const indexByKey = new Map<string, number>();

  for (const entry of pantry) {
    const key = ingredientKey(entry);
    if (key.length === 0) {
      continue;
    }
    const existingIndex = indexByKey.get(key);
    if (existingIndex !== undefined) {
      next[existingIndex] = entry;
    } else {
      indexByKey.set(key, next.length);
      next.push(entry);
    }
  }

  let applied = 0;
  for (const entry of parsed) {
    const key = ingredientKey(entry);
    if (key.length === 0) {
      continue;
    }
    applied += 1;
    const existingIndex = indexByKey.get(key);
    if (existingIndex !== undefined) {
      next[existingIndex] = entry;
    } else {
      indexByKey.set(key, next.length);
      next.push(entry);
    }
  }

  if (applied === 0) {
    return { error: EMPTY_PANTRY_ERROR };
  }

  return { pantry: next };
}

export function addNamesToPantry(pantry: string[], names: string[]): string[] {
  const next = [...pantry];
  const existingKeys = pantryKeys(pantry);

  for (const rawName of names) {
    const { cleaned, key } = parseIngredientName(rawName);
    if (key.length === 0 || existingKeys.has(key)) {
      continue;
    }
    existingKeys.add(key);
    next.push(cleaned);
  }

  return next;
}

export function removeFromPantry(pantry: string[], key: string): string[] {
  return pantry.filter((entry) => ingredientKey(entry) !== key);
}

export function pantryKeys(pantry: string[]): Set<string> {
  const keys = new Set<string>();
  for (const entry of pantry) {
    const key = ingredientKey(entry);
    if (key.length > 0) {
      keys.add(key);
    }
  }
  return keys;
}

function parseIngredientName(rawIngredient: string): {
  cleaned: string;
  key: string;
} {
  const { name } = parseIngredient(rawIngredient);
  const cleaned = name.trim().replace(/\s+/g, ' ');
  return {
    cleaned,
    key: cleaned.toLocaleLowerCase('pl'),
  };
}

export function knownIngredientNames(dishes: Dish[]): string[] {
  const byKey = new Map<string, string>();

  for (const dish of dishes) {
    for (const rawIngredient of dish.ingredients) {
      const { cleaned, key } = parseIngredientName(rawIngredient);
      if (key.length === 0) {
        continue;
      }
      if (!byKey.has(key)) {
        byKey.set(key, cleaned);
      }
    }
  }

  return Array.from(byKey.values()).sort((a, b) => a.localeCompare(b, 'pl'));
}

export function missingIngredients(dish: Dish, keys: Set<string>): string[] {
  const missing: string[] = [];
  const seen = new Set<string>();

  for (const rawIngredient of dish.ingredients) {
    const { cleaned, key } = parseIngredientName(rawIngredient);
    if (key.length === 0 || keys.has(key) || seen.has(key)) {
      continue;
    }
    seen.add(key);
    missing.push(cleaned);
  }

  return missing;
}

export function canCook(dish: Dish, keys: Set<string>): boolean {
  let hasIngredient = false;

  for (const rawIngredient of dish.ingredients) {
    const { key } = parseIngredientName(rawIngredient);
    if (key.length === 0) {
      continue;
    }
    hasIngredient = true;
    if (!keys.has(key)) {
      return false;
    }
  }

  return hasIngredient;
}

export type PantryDishItem = {
  key: string;
  label: string;
};

export function pantryItemsForDish(
  dish: Dish,
  pantry: string[],
): PantryDishItem[] {
  const pantryByKey = new Map<string, string>();
  for (const entry of pantry) {
    const key = ingredientKey(entry);
    if (key.length > 0 && !pantryByKey.has(key)) {
      pantryByKey.set(key, entry);
    }
  }

  const items: PantryDishItem[] = [];
  const seen = new Set<string>();

  for (const rawIngredient of dish.ingredients) {
    const key = ingredientKey(rawIngredient);
    if (key.length === 0 || seen.has(key)) {
      continue;
    }
    const label = pantryByKey.get(key);
    if (label !== undefined) {
      seen.add(key);
      items.push({ key, label });
    }
  }

  return items;
}
