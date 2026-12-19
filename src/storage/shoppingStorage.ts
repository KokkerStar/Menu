export const SHOPPING_STORAGE_KEY = 'menu.shopping.v1';

export type ShoppingState = {
  dishIds: string[];
  bought: string[];
  custom: string[];
};

function emptyShoppingState(): ShoppingState {
  return { dishIds: [], bought: [], custom: [] };
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === 'string')
  );
}

function readUniqueStrings(value: unknown): string[] {
  return isStringArray(value) ? Array.from(new Set(value)) : [];
}

export function loadShopping(storage: Storage): ShoppingState {
  try {
    const raw = storage.getItem(SHOPPING_STORAGE_KEY);
    if (raw === null) {
      return emptyShoppingState();
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return emptyShoppingState();
    }

    const record = parsed as Record<string, unknown>;
    return {
      dishIds: readUniqueStrings(record.dishIds),
      bought: readUniqueStrings(record.bought),
      custom: readUniqueStrings(record.custom),
    };
  } catch {
    return emptyShoppingState();
  }
}

export function saveShopping(storage: Storage, state: ShoppingState): void {
  const dishIds = Array.from(new Set(state.dishIds));
  const bought = Array.from(new Set(state.bought));
  const custom = Array.from(new Set(state.custom));
  storage.setItem(
    SHOPPING_STORAGE_KEY,
    JSON.stringify({ dishIds, bought, custom }),
  );
}
