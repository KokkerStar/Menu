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

  it('removes all keys before restoring previous values to free quota space', () => {
    const operations: string[] = [];
    const data = new Map<string, string>([
      ['k1', 'old1'],
      ['k2', 'old2'],
    ]);
    let totalBytes = 'old1'.length + 'old2'.length;
    const maxBytes = 15;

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

    const result = saveAllOrNothing(quotaStorage, ['k1', 'k2'], () => {
      quotaStorage.setItem('k1', '1234567890');
      quotaStorage.setItem('k2', '1234567890');
    });

    expect(result).toBe(false);
    expect(quotaStorage.getItem('k1')).toBe('old1');
    expect(quotaStorage.getItem('k2')).toBe('old2');
    expect(operations).toEqual([
      'set:k1',
      'set:k2',
      'remove:k1',
      'remove:k2',
      'set:k1',
      'set:k2',
    ]);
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
});
