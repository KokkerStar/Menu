import type { Dish } from './dish';

export type ShoppingItem = {
  key: string;
  label: string;
  dishNames: string[];
};

export function ingredientKey(ingredient: string): string {
  return ingredient.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl');
}

export function buildShoppingList(dishes: Dish[], selectedIds: string[]): ShoppingItem[] {
  const selectedIdSet = new Set(selectedIds);
  const itemsByKey = new Map<string, ShoppingItem>();

  for (const dish of dishes) {
    if (!selectedIdSet.has(dish.id)) {
      continue;
    }

    const seenInDish = new Set<string>();
    for (const rawIngredient of dish.ingredients) {
      const trimmed = rawIngredient.trim();
      const key = ingredientKey(trimmed);
      if (key.length === 0 || seenInDish.has(key)) {
        continue;
      }

      seenInDish.add(key);

      const existing = itemsByKey.get(key);
      if (existing) {
        existing.dishNames.push(dish.name);
      } else {
        itemsByKey.set(key, {
          key,
          label: trimmed,
          dishNames: [dish.name],
        });
      }
    }
  }

  return Array.from(itemsByKey.values());
}

export function toggleSelected(
  selectedIds: string[],
  id: string,
  selected: boolean,
): string[] {
  const unique = Array.from(new Set(selectedIds));
  if (selected) {
    return unique.includes(id) ? unique : [...unique, id];
  }

  return unique.filter((item) => item !== id);
}

export function keepExisting(selectedIds: string[], dishes: Dish[]): string[] {
  const existingIds = new Set(dishes.map((dish) => dish.id));
  const seen = new Set<string>();
  const result: string[] = [];

  for (const id of selectedIds) {
    if (existingIds.has(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }

  return result;
}

export function toggleBought(
  bought: string[],
  key: string,
  isBought: boolean,
): string[] {
  const unique = Array.from(new Set(bought));
  if (isBought) {
    return unique.includes(key) ? unique : [...unique, key];
  }

  return unique.filter((item) => item !== key);
}

export function keepListed(bought: string[], items: ShoppingItem[]): string[] {
  const listedKeys = new Set(items.map((item) => item.key));
  const seen = new Set<string>();
  const result: string[] = [];

  for (const key of bought) {
    if (listedKeys.has(key) && !seen.has(key)) {
      seen.add(key);
      result.push(key);
    }
  }

  return result;
}
