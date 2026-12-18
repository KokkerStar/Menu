import { describe, expect, it } from 'vitest';
import { backupFileName, createBackup, parseBackup } from './backup';
import type { Dish } from './dish';

const INVALID_BACKUP_ERROR = 'To nie jest poprawny plik kopii Menu.';

describe('createBackup and parseBackup', () => {
  it('round-trips dishes preserving order and Polish characters', () => {
    const dishes: Dish[] = [
      {
        id: 'dish-1',
        name: 'Żurek śląski',
        ingredients: ['zakwas żytni', 'biała kiełbasa', 'jajko', 'chrzan'],
      },
      {
        id: 'dish-2',
        name: 'Naleśniki z twarożkiem',
        ingredients: ['mąka', 'mleko', 'twaróg', 'żółtko', 'cukier waniliowy'],
      },
      {
        id: 'dish-3',
        name: 'Herbata z cytryną',
        ingredients: [],
      },
    ];

    const json = createBackup(dishes);

    expect(json).toContain('\n  "app": "menu"');
    expect(json).toContain('\n  "version": 1');
    expect(parseBackup(json)).toEqual(dishes);
  });

  it('round-trips an empty list of dishes', () => {
    const json = createBackup([]);

    expect(parseBackup(json)).toEqual([]);
  });

  it('strips extra fields from parsed dish objects', () => {
    const raw = JSON.stringify({
      app: 'menu',
      version: 1,
      extraTopLevel: true,
      dishes: [
        {
          id: '1',
          name: 'Jajecznica',
          ingredients: ['jajka', 'masło'],
          extraField: 'should-be-dropped',
        },
      ],
    });

    const result = parseBackup(raw);
    expect(result).toEqual([
      {
        id: '1',
        name: 'Jajecznica',
        ingredients: ['jajka', 'masło'],
      },
    ]);
    if (!('error' in result)) {
      expect(Object.keys(result[0])).toEqual(['id', 'name', 'ingredients']);
    }
  });

  it('returns error for corrupted JSON without throwing', () => {
    expect(parseBackup('{uszkodzony json')).toEqual({ error: INVALID_BACKUP_ERROR });
    expect(parseBackup('')).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('returns error when root value is not an object', () => {
    expect(parseBackup('null')).toEqual({ error: INVALID_BACKUP_ERROR });
    expect(parseBackup('[]')).toEqual({ error: INVALID_BACKUP_ERROR });
    expect(parseBackup('"menu"')).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('returns error when app or version is invalid', () => {
    expect(
      parseBackup(JSON.stringify({ app: 'other', version: 1, dishes: [] })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(JSON.stringify({ version: 1, dishes: [] })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(JSON.stringify({ app: 'menu', version: 2, dishes: [] })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(JSON.stringify({ app: 'menu', version: '1', dishes: [] })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('returns error when dishes field is missing or not an array', () => {
    expect(parseBackup(JSON.stringify({ app: 'menu', version: 1 }))).toEqual({
      error: INVALID_BACKUP_ERROR,
    });
    expect(
      parseBackup(JSON.stringify({ app: 'menu', version: 1, dishes: {} })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('returns error when any dish has invalid shape', () => {
    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 1,
          dishes: [{ id: '1', name: 'Bez składników' }],
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 1,
          dishes: [{ id: 123, name: 'Złe id', ingredients: ['sól'] }],
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 1,
          dishes: [{ id: '1', name: 'Zły składnik', ingredients: ['sól', 42] }],
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('returns error when any dish has an empty or whitespace-only name', () => {
    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 1,
          dishes: [{ id: '1', name: '', ingredients: ['sól'] }],
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 1,
          dishes: [{ id: '1', name: '   \t\n ', ingredients: ['sól'] }],
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('returns error when dish ids are duplicated', () => {
    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 1,
          dishes: [
            { id: 'dup', name: 'Jajecznica', ingredients: ['jajka'] },
            { id: 'dup', name: 'Omlet', ingredients: ['jajka', 'mleko'] },
          ],
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
  });
});

describe('backupFileName', () => {
  it('formats local date with zero-padded month and day', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59, 59))).toBe('menu-kopia-2026-01-05.json');
    expect(backupFileName(new Date(2026, 11, 18, 0, 15, 0))).toBe('menu-kopia-2026-12-18.json');
  });
});
