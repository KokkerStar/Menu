import { afterEach, describe, expect, it, vi } from 'vitest';
import { newId } from './newId';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('newId', () => {
  it('uses crypto.randomUUID when available', () => {
    const randomUUID = vi
      .fn<() => `${string}-${string}-${string}-${string}-${string}`>()
      .mockReturnValueOnce('11111111-1111-4111-8111-111111111111')
      .mockReturnValueOnce('22222222-2222-4222-8222-222222222222');

    vi.stubGlobal('crypto', { randomUUID });

    const first = newId();
    const second = newId();

    expect(randomUUID).toHaveBeenCalledTimes(2);
    expect(first).toBe('11111111-1111-4111-8111-111111111111');
    expect(second).toBe('22222222-2222-4222-8222-222222222222');
    expect(first).not.toBe(second);
  });

  it('falls back to a generated id when crypto.randomUUID is unavailable', () => {
    vi.stubGlobal('crypto', {});

    const first = newId();
    const second = newId();

    expect(first).toMatch(/^id-[a-z0-9]+-[a-z0-9]+$/);
    expect(second).toMatch(/^id-[a-z0-9]+-[a-z0-9]+$/);
    expect(first).not.toBe(second);
  });

  it('falls back to a generated id when crypto is undefined', () => {
    vi.stubGlobal('crypto', undefined);

    const first = newId();
    const second = newId();

    expect(first).toMatch(/^id-[a-z0-9]+-[a-z0-9]+$/);
    expect(second).toMatch(/^id-[a-z0-9]+-[a-z0-9]+$/);
    expect(first).not.toBe(second);
  });
});
