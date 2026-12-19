export const PANTRY_STORAGE_KEY = 'menu.pantry.v1';

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === 'string')
  );
}

export function loadPantry(storage: Storage): string[] {
  try {
    const raw = storage.getItem(PANTRY_STORAGE_KEY);
    if (raw === null) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return [];
    }

    const record = parsed as Record<string, unknown>;
    if (!isStringArray(record.items)) {
      return [];
    }

    return Array.from(new Set(record.items));
  } catch {
    return [];
  }
}

export function savePantry(storage: Storage, items: string[]): void {
  const unique = Array.from(new Set(items));
  storage.setItem(PANTRY_STORAGE_KEY, JSON.stringify({ items: unique }));
}
