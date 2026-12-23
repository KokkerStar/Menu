import { parseIngredients, type Dish } from './dish';
import {
  formatQuantities,
  parseIngredient,
  subtractQuantity,
  sumQuantities,
  type Quantity,
} from './quantity';

export type ShoppingItem = {
  key: string;
  label: string;
  amountText: string;
  quantities: Quantity[];
  hasUnspecifiedAmount: boolean;
  dishNames: string[];
  isCustom: boolean;
};

type ShoppingAccumulator = {
  key: string;
  label: string;
  dishNames: string[];
  isCustom: boolean;
  quantities: Quantity[];
  hasUnspecifiedAmount: boolean;
};

const EMPTY_CUSTOM_ERROR = 'Wpisz, co chcesz kupić.';
const DUPLICATE_CUSTOM_ERROR = 'To już jest na liście.';
const UNSPECIFIED_AMOUNT_SUFFIX = ' + bez podanej ilości';

function normalizeKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl');
}

export function ingredientKey(ingredient: string): string {
  const { name } = parseIngredient(ingredient);
  return normalizeKey(name);
}

export function buildShoppingList(
  dishes: Dish[],
  dishCounts: ReadonlyMap<string, number>,
  custom: string[] = [],
): ShoppingItem[] {
  const itemsByKey = new Map<string, ShoppingAccumulator>();

  for (const dish of dishes) {
    const rawCount = dishCounts.get(dish.id) ?? 0;
    const count = Math.floor(rawCount);
    if (!Number.isFinite(count) || count <= 0) {
      continue;
    }

    const dishLabel = count > 1 ? `${dish.name} ×${count}` : dish.name;
    const seenInDish = new Set<string>();
    for (const rawIngredient of dish.ingredients) {
      const parsed = parseIngredient(rawIngredient);
      const key = normalizeKey(parsed.name);
      if (key.length === 0) {
        continue;
      }

      let existing = itemsByKey.get(key);
      if (!existing) {
        existing = {
          key,
          label: parsed.name,
          dishNames: [dishLabel],
          isCustom: false,
          quantities: [],
          hasUnspecifiedAmount: false,
        };
        itemsByKey.set(key, existing);
        seenInDish.add(key);
      } else if (!seenInDish.has(key)) {
        existing.dishNames.push(dishLabel);
        seenInDish.add(key);
      }

      if (parsed.quantity !== null) {
        existing.quantities.push({
          value: Number((parsed.quantity.value * count).toPrecision(12)),
          unit: parsed.quantity.unit,
        });
      } else {
        existing.hasUnspecifiedAmount = true;
      }
    }
  }

  for (const rawCustom of custom) {
    const parsed = parseIngredient(rawCustom);
    const key = normalizeKey(parsed.name);
    if (key.length === 0) {
      continue;
    }

    let existing = itemsByKey.get(key);
    if (!existing) {
      existing = {
        key,
        label: parsed.name,
        dishNames: [],
        isCustom: true,
        quantities: [],
        hasUnspecifiedAmount: false,
      };
      itemsByKey.set(key, existing);
    } else {
      existing.isCustom = true;
    }

    if (parsed.quantity !== null) {
      existing.quantities.push(parsed.quantity);
    } else {
      existing.hasUnspecifiedAmount = true;
    }
  }

  return Array.from(itemsByKey.values(), (entry) => {
    const quantities = sumQuantities(entry.quantities);
    const formatted = formatQuantities(quantities);
    const amountText =
      formatted.length > 0 && entry.hasUnspecifiedAmount
        ? `${formatted}${UNSPECIFIED_AMOUNT_SUFFIX}`
        : formatted;

    return {
      key: entry.key,
      label: entry.label,
      amountText,
      quantities,
      hasUnspecifiedAmount: entry.hasUnspecifiedAmount,
      dishNames: entry.dishNames,
      isCustom: entry.isCustom,
    };
  });
}

export function splitByPantry(
  items: ShoppingItem[],
  pantry: string[],
): { toBuy: ShoppingItem[]; atHome: ShoppingItem[] } {
  const pantryByKey = new Map<string, Quantity | null>();
  for (const entry of pantry) {
    const parsed = parseIngredient(entry);
    const key = normalizeKey(parsed.name);
    if (key.length > 0 && !pantryByKey.has(key)) {
      pantryByKey.set(key, parsed.quantity);
    }
  }

  const toBuy: ShoppingItem[] = [];
  const atHome: ShoppingItem[] = [];

  for (const item of items) {
    if (item.isCustom || !pantryByKey.has(item.key)) {
      toBuy.push(item);
      continue;
    }

    const available = pantryByKey.get(item.key) ?? null;
    if (available === null || item.hasUnspecifiedAmount) {
      atHome.push(item);
      continue;
    }

    const neededQuantities = sumQuantities(item.quantities);
    if (neededQuantities.length !== 1) {
      atHome.push(item);
      continue;
    }

    const remaining = subtractQuantity(neededQuantities[0], available);
    if (remaining === null) {
      atHome.push(item);
      continue;
    }

    toBuy.push({
      ...item,
      quantities: [remaining],
      amountText: formatQuantities([remaining]),
    });
  }

  return { toBuy, atHome };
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
    if (item.key.length > 0) {
      existingKeys.add(item.key);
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
  return custom.filter((entry) => ingredientKey(entry) !== key);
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

export function dropChangedBought(
  bought: string[],
  before: ShoppingItem[],
  after: ShoppingItem[],
): string[] {
  const beforeAmountByKey = new Map<string, string>();
  for (const item of before) {
    beforeAmountByKey.set(item.key, item.amountText);
  }

  const changedKeys = new Set<string>();
  for (const item of after) {
    const previousAmount = beforeAmountByKey.get(item.key);
    if (previousAmount !== undefined && previousAmount !== item.amountText) {
      changedKeys.add(item.key);
    }
  }

  return bought.filter((key) => !changedKeys.has(key));
}

export function countToBuy(
  toBuy: ShoppingItem[],
  bought: string[],
): number {
  const boughtSet = new Set(bought);
  let count = 0;

  for (const item of toBuy) {
    if (!boughtSet.has(item.key)) {
      count += 1;
    }
  }

  return count;
}
