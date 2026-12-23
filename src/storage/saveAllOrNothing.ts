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
    const createdKeys: string[] = [];
    const modifiedExisting: Array<{ key: string; value: string }> = [];
    const unreadableExisting: Array<{ key: string; value: string }> = [];

    for (const key of uniqueKeys) {
      const prev = previous.get(key) ?? null;
      let current: string | null;
      try {
        current = storage.getItem(key);
      } catch {
        if (prev === null) {
          createdKeys.push(key);
        } else {
          unreadableExisting.push({ key, value: prev });
        }
        continue;
      }

      if (current === prev) {
        continue;
      }

      if (prev === null) {
        createdKeys.push(key);
      } else {
        modifiedExisting.push({ key, value: prev });
      }
    }

    for (const key of createdKeys) {
      try {
        storage.removeItem(key);
      } catch {
        // Ignore rollback removal failure so remaining keys can still be restored
      }
    }

    for (const { key, value } of unreadableExisting) {
      try {
        storage.setItem(key, value);
      } catch {
        // Ignore rollback restore failure; do not remove keys whose state could not be read
      }
    }

    let pending = modifiedExisting;
    while (pending.length > 0) {
      const nextPending: Array<{ key: string; value: string }> = [];
      let restoredAny = false;

      for (const entry of pending) {
        try {
          storage.setItem(entry.key, entry.value);
          restoredAny = true;
        } catch {
          nextPending.push(entry);
        }
      }

      if (!restoredAny) {
        for (const entry of nextPending) {
          try {
            storage.removeItem(entry.key);
          } catch {
            // Ignore rollback removal failure so remaining keys can still be restored
          }
        }

        for (const entry of nextPending) {
          try {
            storage.setItem(entry.key, entry.value);
          } catch {
            // Ignore rollback restore failure so saveAllOrNothing never throws
          }
        }
        break;
      }

      pending = nextPending;
    }

    return false;
  }
}
