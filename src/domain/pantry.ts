import { parseIngredients, type Dish } from './dish';
import {
  addQuantity,
  formatQuantities,
  parseIngredient,
  type Quantity,
} from './quantity';
import {
  buildShoppingList,
  ingredientKey,
  splitByPantry,
  type ShoppingItem,
} from './shoppingList';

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

type PantryEntryState = {
  index: number;
  name: string;
  quantity: Quantity | null;
};

function newPantryEntry(
  name: string,
  item: ShoppingItem,
): { text: string; quantity: Quantity | null } {
  if (item.quantities.length === 1 && !item.hasUnspecifiedAmount) {
    const text = `${name} ${formatQuantities(item.quantities)}`;
    const parsed = parseIngredient(text);
    // Zapisujemy ilość tylko wtedy, gdy wpis da się potem odczytać z tą samą nazwą
    if (parsed.name === name && parsed.quantity !== null) {
      return { text, quantity: parsed.quantity };
    }
  }

  return { text: name, quantity: null };
}

export function moveBoughtToPantry(
  pantry: string[],
  items: ShoppingItem[],
): string[] {
  const next = [...pantry];
  const entriesByKey = new Map<string, PantryEntryState>();

  for (let index = 0; index < pantry.length; index += 1) {
    const parsed = parseIngredient(pantry[index]);
    const key = parsed.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl');
    if (key.length === 0 || entriesByKey.has(key)) {
      continue;
    }
    entriesByKey.set(key, {
      index,
      name: parsed.name,
      quantity: parsed.quantity ? { ...parsed.quantity } : null,
    });
  }

  for (const item of items) {
    const cleanedLabel = item.label.trim().replace(/\s+/g, ' ');
    const key = item.key.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl');
    if (key.length === 0) {
      continue;
    }

    const existing = entriesByKey.get(key);
    if (!existing) {
      if (cleanedLabel.length === 0) {
        continue;
      }
      const entry = newPantryEntry(cleanedLabel, item);
      entriesByKey.set(key, {
        index: next.length,
        name: cleanedLabel,
        quantity: entry.quantity,
      });
      next.push(entry.text);
      continue;
    }

    if (existing.quantity === null) {
      continue;
    }

    let updatedQuantity = existing.quantity;
    let changed = false;
    for (const boughtQuantity of item.quantities) {
      const summed = addQuantity(updatedQuantity, boughtQuantity);
      if (summed !== null) {
        updatedQuantity = summed;
        changed = true;
      }
    }

    if (changed) {
      existing.quantity = updatedQuantity;
      next[existing.index] = `${existing.name} ${formatQuantities([updatedQuantity])}`;
    }
  }

  return next;
}

export function removeFromPantry(pantry: string[], key: string): string[] {
  return pantry.filter((entry) => ingredientKey(entry) !== key);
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

export function missingIngredients(dish: Dish, pantry: string[]): string[] {
  const pantryKeySet = new Set<string>();
  for (const entry of pantry) {
    const key = ingredientKey(entry);
    if (key.length > 0) {
      pantryKeySet.add(key);
    }
  }

  const { toBuy } = splitByPantry(
    buildShoppingList([dish], new Map([[dish.id, 1]])),
    pantry,
  );

  return toBuy.map((item) => {
    const name = item.label.trim().replace(/\s+/g, ' ');
    if (pantryKeySet.has(item.key) && item.amountText.length > 0) {
      return `${name} ${item.amountText}`;
    }
    return name;
  });
}

export function canCook(dish: Dish, pantry: string[]): boolean {
  const hasIngredient = dish.ingredients.some(
    (rawIngredient) => ingredientKey(rawIngredient).length > 0,
  );
  if (!hasIngredient) {
    return false;
  }

  return missingIngredients(dish, pantry).length === 0;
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
