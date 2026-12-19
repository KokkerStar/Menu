export function saveAllOrNothing(
  storage: Storage,
  keys: string[],
  write: () => void,
): boolean {
  const uniqueKeys = Array.from(new Set(keys));
  const previous = new Map<string, string | null>();

  try {
    for (const key of uniqueKeys) {
      previous.set(key, storage.getItem(key));
    }
  } catch {
    return false;
  }

  try {
    write();
    return true;
  } catch {
    for (const key of uniqueKeys) {
      try {
        storage.removeItem(key);
      } catch {
        // Ignore rollback removal failure so remaining keys can still be restored
      }
    }

    for (const [key, value] of previous) {
      if (value !== null) {
        try {
          storage.setItem(key, value);
        } catch {
          // Ignore rollback restore failure so saveAllOrNothing never throws
        }
      }
    }

    return false;
  }
}
