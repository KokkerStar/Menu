import { describe, expect, it, vi } from 'vitest';
import { saveAllOrNothing } from './saveAllOrNothing';

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map<string, string>(Object.entries(initial));

  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

describe('saveAllOrNothing', () => {
  it('returns true and keeps written values on success', () => {
    const storage = createMemoryStorage({
      k1: 'old-1',
      k2: 'old-2',
      untouched: 'keep',
    });

    const result = saveAllOrNothing(storage, ['k1', 'k2', 'k3'], () => {
      storage.setItem('k1', 'new-1');
      storage.setItem('k2', 'new-2');
      storage.setItem('k3', 'new-3');
    });

    expect(result).toBe(true);
    expect(storage.getItem('k1')).toBe('new-1');
    expect(storage.getItem('k2')).toBe('new-2');
    expect(storage.getItem('k3')).toBe('new-3');
    expect(storage.getItem('untouched')).toBe('keep');
  });

  it.each([1, 2, 3])(
    'restores previous raw values and returns false when write #%i throws',
    (failingWrite) => {
      const storage = createMemoryStorage({
        k1: 'raw-old-1',
        k2: '{not-json-old-2',
        k3: 'raw-old-3',
      });

      let writeCount = 0;
      const originalSetItem = storage.setItem.bind(storage);
      vi.spyOn(storage, 'setItem').mockImplementation((key, value) => {
        writeCount += 1;
        if (writeCount === failingWrite) {
          throw new Error('QuotaExceededError');
        }
        originalSetItem(key, value);
      });

      const result = saveAllOrNothing(storage, ['k1', 'k2', 'k3'], () => {
        storage.setItem('k1', 'new-1');
        storage.setItem('k2', 'new-2');
        storage.setItem('k3', 'new-3');
      });

      expect(result).toBe(false);
      expect(storage.getItem('k1')).toBe('raw-old-1');
      expect(storage.getItem('k2')).toBe('{not-json-old-2');
      expect(storage.getItem('k3')).toBe('raw-old-3');
    },
  );

  it('removes keys that did not exist before when rolling back', () => {
    const storage = createMemoryStorage({
      existing: 'before',
    });

    const result = saveAllOrNothing(
      storage,
      ['existing', 'missingA', 'missingB'],
      () => {
        storage.setItem('existing', 'after');
        storage.setItem('missingA', 'created');
        throw new Error('QuotaExceededError');
      },
    );

    expect(result).toBe(false);
    expect(storage.getItem('existing')).toBe('before');
    expect(storage.getItem('missingA')).toBeNull();
    expect(storage.getItem('missingB')).toBeNull();
  });

  it('frees only modified keys when direct restore runs out of quota space', () => {
    const operations: string[] = [];
    const data = new Map<string, string>([
      ['k1', 'old111'],
      ['k2', 'old222'],
      ['k3', 'ok'],
    ]);
    let totalBytes = 'old111'.length + 'old222'.length + 'ok'.length;
    const maxBytes = 17;

    const quotaStorage: Storage = {
      get length() {
        return data.size;
      },
      clear() {
        data.clear();
        totalBytes = 0;
      },
      getItem(key: string) {
        return data.get(key) ?? null;
      },
      key(index: number) {
        return Array.from(data.keys())[index] ?? null;
      },
      removeItem(key: string) {
        operations.push(`remove:${key}`);
        const current = data.get(key);
        if (current !== undefined) {
          totalBytes -= current.length;
          data.delete(key);
        }
      },
      setItem(key: string, value: string) {
        operations.push(`set:${key}`);
        if (totalBytes + value.length > maxBytes) {
          throw new Error('QuotaExceededError');
        }
        const currentLength = data.get(key)?.length ?? 0;
        totalBytes = totalBytes - currentLength + value.length;
        data.set(key, value);
      },
    };

    const result = saveAllOrNothing(quotaStorage, ['k1', 'k2', 'k3'], () => {
      quotaStorage.setItem('k1', '12');
      quotaStorage.setItem('k2', '1234567');
      quotaStorage.setItem('k3', '1234567');
    });

    expect(result).toBe(false);
    expect(quotaStorage.getItem('k1')).toBe('old111');
    expect(quotaStorage.getItem('k2')).toBe('old222');
    expect(quotaStorage.getItem('k3')).toBe('ok');
    expect(operations).not.toContain('remove:k1');
    expect(operations).not.toContain('remove:k3');
    expect(operations).toContain('remove:k2');
    expect(operations.filter((op) => op === 'set:k3')).toHaveLength(1);
    expect(operations.indexOf('remove:k2')).toBeGreaterThan(
      operations.indexOf('set:k1'),
    );
    expect(operations[operations.length - 2]).toBe('remove:k2');
    expect(operations[operations.length - 1]).toBe('set:k2');
  });

  it('returns false without throwing or calling write when getItem throws', () => {
    const storage = createMemoryStorage({ k1: 'old-1' });
    vi.spyOn(storage, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    const write = vi.fn();

    expect(() => saveAllOrNothing(storage, ['k1'], write)).not.toThrow();
    expect(saveAllOrNothing(storage, ['k1'], write)).toBe(false);
    expect(write).not.toHaveBeenCalled();
  });

  it('never throws even when rollback removeItem or setItem throws', () => {
    const storage = createMemoryStorage({ k1: 'old-1', k2: 'old-2' });
    vi.spyOn(storage, 'removeItem').mockImplementation(() => {
      throw new Error('RemoveFailed');
    });
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('SetFailed');
    });

    expect(
      saveAllOrNothing(storage, ['k1', 'k2'], () => {
        throw new Error('WriteFailed');
      }),
    ).toBe(false);
  });

  it('keeps existing data intact and does not call removeItem when setItem always throws', () => {
    const storage = createMemoryStorage({
      dishes: '[{"id":"1","name":"Zupa","ingredients":[]}]',
      shopping: '{"dishIds":["1"],"bought":[],"custom":[]}',
    });
    const removeSpy = vi.spyOn(storage, 'removeItem');
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    const result = saveAllOrNothing(storage, ['dishes', 'shopping'], () => {
      storage.setItem('dishes', '[]');
      storage.setItem('shopping', '{"dishIds":[],"bought":[],"custom":[]}');
    });

    expect(result).toBe(false);
    expect(removeSpy).not.toHaveBeenCalled();
    expect(storage.getItem('dishes')).toBe(
      '[{"id":"1","name":"Zupa","ingredients":[]}]',
    );
    expect(storage.getItem('shopping')).toBe(
      '{"dishIds":["1"],"bought":[],"custom":[]}',
    );
  });

  it('restores modified first key without touching unchanged second key when second write fails', () => {
    const storage = createMemoryStorage({
      k1: 'old-1',
      k2: 'old-2',
    });
    const operations: string[] = [];
    const originalSetItem = storage.setItem.bind(storage);
    const originalRemoveItem = storage.removeItem.bind(storage);

    vi.spyOn(storage, 'removeItem').mockImplementation((key) => {
      operations.push(`remove:${key}`);
      originalRemoveItem(key);
    });
    vi.spyOn(storage, 'setItem').mockImplementation((key, value) => {
      operations.push(`set:${key}:${value}`);
      if (key === 'k2') {
        throw new Error('QuotaExceededError');
      }
      originalSetItem(key, value);
    });

    const result = saveAllOrNothing(storage, ['k1', 'k2'], () => {
      storage.setItem('k1', 'new-1');
      storage.setItem('k2', 'new-2');
    });

    expect(result).toBe(false);
    expect(storage.getItem('k1')).toBe('old-1');
    expect(storage.getItem('k2')).toBe('old-2');
    expect(operations).toEqual([
      'set:k1:new-1',
      'set:k2:new-2',
      'set:k1:old-1',
    ]);
  });

  it('removes newly created keys before restoring modified existing keys to free space', () => {
    const operations: string[] = [];
    const data = new Map<string, string>([['k1', 'old11111']]);
    let totalBytes = 'old11111'.length;
    const maxBytes = 12;

    const quotaStorage: Storage = {
      get length() {
        return data.size;
      },
      clear() {
        data.clear();
        totalBytes = 0;
      },
      getItem(key: string) {
        return data.get(key) ?? null;
      },
      key(index: number) {
        return Array.from(data.keys())[index] ?? null;
      },
      removeItem(key: string) {
        operations.push(`remove:${key}`);
        const current = data.get(key);
        if (current !== undefined) {
          totalBytes -= current.length;
          data.delete(key);
        }
      },
      setItem(key: string, value: string) {
        operations.push(`set:${key}`);
        const currentLength = data.get(key)?.length ?? 0;
        const nextTotal = totalBytes - currentLength + value.length;
        if (nextTotal > maxBytes) {
          throw new Error('QuotaExceededError');
        }
        totalBytes = nextTotal;
        data.set(key, value);
      },
    };

    const result = saveAllOrNothing(quotaStorage, ['k1', 'kNew'], () => {
      quotaStorage.setItem('k1', '1');
      quotaStorage.setItem('kNew', '12345678901');
      throw new Error('QuotaExceededError');
    });

    expect(result).toBe(false);
    expect(quotaStorage.getItem('k1')).toBe('old11111');
    expect(quotaStorage.getItem('kNew')).toBeNull();
    expect(operations).toEqual([
      'set:k1',
      'set:kNew',
      'remove:kNew',
      'set:k1',
    ]);
  });

  it('continues rolling back remaining keys when getItem throws for one key during rollback', () => {
    const storage = createMemoryStorage({
      k1: 'old-1',
      k2: 'old-2',
    });
    const originalGetItem = storage.getItem.bind(storage);
    let failK1Read = false;

    vi.spyOn(storage, 'getItem').mockImplementation((key) => {
      if (failK1Read && key === 'k1') {
        throw new Error('ReadFailed');
      }
      return originalGetItem(key);
    });

    const result = saveAllOrNothing(storage, ['k1', 'k2'], () => {
      storage.setItem('k1', 'new-1');
      storage.setItem('k2', 'new-2');
      failK1Read = true;
      throw new Error('WriteFailed');
    });

    failK1Read = false;
    expect(result).toBe(false);
    expect(storage.getItem('k1')).toBe('old-1');
    expect(storage.getItem('k2')).toBe('old-2');
  });
});
