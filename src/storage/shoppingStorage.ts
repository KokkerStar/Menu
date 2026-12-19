export const SHOPPING_STORAGE_KEY = 'menu.shopping.v1';

export type ShoppingState = {
  dishIds: string[];
  bought: string[];
};

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === 'string')
  );
}

export function loadShopping(storage: Storage): ShoppingState {
  try {
    const raw = storage.getItem(SHOPPING_STORAGE_KEY);
    if (raw === null) {
      return { dishIds: [], bought: [] };
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { dishIds: [], bought: [] };
    }

    const record = parsed as Record<string, unknown>;
    if (!isStringArray(record.dishIds)) {
      return { dishIds: [], bought: [] };
    }

    const dishIds = Array.from(new Set(record.dishIds));
    const bought = isStringArray(record.bought)
      ? Array.from(new Set(record.bought))
      : [];

    return { dishIds, bought };
  } catch {
    return { dishIds: [], bought: [] };
  }
}

export function saveShopping(storage: Storage, state: ShoppingState): void {
  const dishIds = Array.from(new Set(state.dishIds));
  const bought = Array.from(new Set(state.bought));
  storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({ dishIds, bought }));
}
