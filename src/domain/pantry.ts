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

export function knownIngredientNames(dishes: Dish[]): string[] {
  const byKey = new Map<string, string>();

  for (const dish of dishes) {
    for (const rawIngredient of dish.ingredients) {
      const { name } = parseIngredient(rawIngredient);
      const cleaned = name.trim().replace(/\s+/g, ' ');
      const key = cleaned.toLocaleLowerCase('pl');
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
