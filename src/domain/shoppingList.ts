import { parseIngredients, type Dish } from './dish';

export type ShoppingItem = {
  key: string;
  label: string;
  dishNames: string[];
  isCustom: boolean;
};

const EMPTY_CUSTOM_ERROR = 'Wpisz, co chcesz kupić.';
const DUPLICATE_CUSTOM_ERROR = 'To już jest na liście.';

export function ingredientKey(ingredient: string): string {
  return ingredient.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl');
}

export function buildShoppingList(
  dishes: Dish[],
  selectedIds: string[],
  custom: string[] = [],
): ShoppingItem[] {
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
          isCustom: false,
        });
      }
    }
  }

  for (const rawCustom of custom) {
    const trimmed = rawCustom.trim();
    const key = ingredientKey(trimmed);
    if (key.length === 0) {
      continue;
    }

    const existing = itemsByKey.get(key);
    if (existing) {
      existing.isCustom = true;
    } else {
      itemsByKey.set(key, {
        key,
        label: trimmed,
        dishNames: [],
        isCustom: true,
      });
    }
  }

  return Array.from(itemsByKey.values());
}

export function addCustom(
  custom: string[],
  text: string,
  items: ShoppingItem[],
): { custom: string[]; added: number } | { error: string } {
  const parsed = parseIngredients(text);
  if (parsed.length === 0) {
    return { error: EMPTY_CUSTOM_ERROR };
  }

  const existingKeys = new Set<string>();
  for (const item of items) {
    const key = ingredientKey(item.key);
    if (key.length > 0) {
      existingKeys.add(key);
    }
  }
  for (const entry of custom) {
    const key = ingredientKey(entry);
    if (key.length > 0) {
      existingKeys.add(key);
    }
  }

  const toAdd: string[] = [];
  for (const entry of parsed) {
    const key = ingredientKey(entry);
    if (key.length === 0 || existingKeys.has(key)) {
      continue;
    }
    existingKeys.add(key);
    toAdd.push(entry);
  }

  if (toAdd.length === 0) {
    return { error: DUPLICATE_CUSTOM_ERROR };
  }

  return {
    custom: [...custom, ...toAdd],
    added: toAdd.length,
  };
}

export function removeCustom(custom: string[], key: string): string[] {
  const targetKey = ingredientKey(key);
  return custom.filter((entry) => ingredientKey(entry) !== targetKey);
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
