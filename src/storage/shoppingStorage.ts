export const SHOPPING_STORAGE_KEY = 'menu.shopping.v1';

export function loadSelectedIds(storage: Storage): string[] {
  try {
    const raw = storage.getItem(SHOPPING_STORAGE_KEY);
    if (raw === null) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return [];
    }

    const dishIds = (parsed as Record<string, unknown>).dishIds;
    if (
      !Array.isArray(dishIds) ||
      !dishIds.every((item): item is string => typeof item === 'string')
    ) {
      return [];
    }

    return Array.from(new Set(dishIds));
  } catch {
    return [];
  }
}

export function saveSelectedIds(storage: Storage, ids: string[]): void {
  const uniqueIds = Array.from(new Set(ids));
  storage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify({ dishIds: uniqueIds }));
}
