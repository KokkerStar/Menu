import { describe, expect, it } from 'vitest';
import { appTitle } from './appTitle';

describe('appTitle', () => {
  it('returns Menu', () => {
    expect(appTitle()).toBe('Menu');
  });
});
