import { describe, expect, it } from 'vitest';
import {
  backupFileName,
  createBackup,
  parseBackup,
  type BackupData,
} from './backup';
import type { Dish } from './dish';

const INVALID_BACKUP_ERROR = 'To nie jest poprawny plik kopii Menu.';

function validV2Payload(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    app: 'menu',
    version: 2,
    dishes: [],
    pantry: [],
    shopping: {
      dishIds: [],
      bought: [],
      custom: [],
    },
    ...overrides,
  };
}

describe('createBackup and parseBackup', () => {
  it('round-trips version 2 data preserving order and Polish characters', () => {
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
    const data: BackupData = {
      dishes,
      pantry: ['mąka 1 kg', 'żółtko', 'śmietana 18%'],
      shopping: {
        dishIds: ['dish-2', 'dish-1'],
        bought: ['twaróg', 'biała kiełbasa'],
        custom: ['ręcznik papierowy', 'płyn do naczyń'],
      },
    };

    const json = createBackup(data);

    expect(json).toContain('\n  "app": "menu"');
    expect(json).toContain('\n  "version": 2');
    expect(parseBackup(json)).toEqual({
      version: 2,
      ...data,
    });
  });

  it('round-trips empty lists in version 2', () => {
    const emptyData: BackupData = {
      dishes: [],
      pantry: [],
      shopping: {
        dishIds: [],
        bought: [],
        custom: [],
      },
    };

    const json = createBackup(emptyData);

    expect(parseBackup(json)).toEqual({
      version: 2,
      ...emptyData,
    });
  });

  it('parses version 1 backup files with dishes and strips extra fields', () => {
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
        {
          id: '2',
          name: 'Żurek śląski',
          ingredients: ['zakwas żytni', 'biała kiełbasa'],
        },
      ],
    });

    const result = parseBackup(raw);
    expect(result).toEqual({
      version: 1,
      dishes: [
        {
          id: '1',
          name: 'Jajecznica',
          ingredients: ['jajka', 'masło'],
        },
        {
          id: '2',
          name: 'Żurek śląski',
          ingredients: ['zakwas żytni', 'biała kiełbasa'],
        },
      ],
    });
    if (!('error' in result)) {
      expect(Object.keys(result.dishes[0])).toEqual(['id', 'name', 'ingredients']);
    }
  });

  it('parses version 1 backup file with an empty list of dishes', () => {
    const raw = JSON.stringify({
      app: 'menu',
      version: 1,
      dishes: [],
    });

    expect(parseBackup(raw)).toEqual({
      version: 1,
      dishes: [],
    });
  });

  it('strips extra fields from version 2 objects', () => {
    const raw = JSON.stringify({
      app: 'menu',
      version: 2,
      extraTopLevel: true,
      dishes: [
        {
          id: '1',
          name: 'Jajecznica',
          ingredients: ['jajka', 'masło'],
          extraField: 'should-be-dropped',
        },
      ],
      pantry: ['masło'],
      shopping: {
        dishIds: ['1'],
        bought: ['jajka'],
        custom: ['kawa'],
        extraShoppingField: 123,
      },
    });

    const result = parseBackup(raw);
    expect(result).toEqual({
      version: 2,
      dishes: [{ id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] }],
      pantry: ['masło'],
      shopping: {
        dishIds: ['1'],
        bought: ['jajka'],
        custom: ['kawa'],
      },
    });
    if (!('error' in result) && result.version === 2) {
      expect(Object.keys(result.dishes[0])).toEqual(['id', 'name', 'ingredients']);
      expect(Object.keys(result.shopping)).toEqual(['dishIds', 'bought', 'custom']);
    }
  });

  it('skips empty strings (after trim) and exact duplicates in pantry and shopping preserving order', () => {
    const raw = JSON.stringify({
      app: 'menu',
      version: 2,
      dishes: [{ id: 'd1', name: 'Omlet', ingredients: ['jajka', 'mleko'] }],
      pantry: ['', '   ', 'mąka 1 kg', 'jajka', 'mąka 1 kg', '\t\n', 'Mąka 1 kg'],
      shopping: {
        dishIds: [' ', 'd1', 'd2', 'd1', ''],
        bought: ['mleko', '', 'masło', 'mleko', '   '],
        custom: ['\n', 'kawa', 'herbata', 'kawa', '  \t '],
      },
    });

    expect(parseBackup(raw)).toEqual({
      version: 2,
      dishes: [{ id: 'd1', name: 'Omlet', ingredients: ['jajka', 'mleko'] }],
      pantry: ['mąka 1 kg', 'jajka', 'Mąka 1 kg'],
      shopping: {
        dishIds: ['d1', 'd2'],
        bought: ['mleko', 'masło'],
        custom: ['kawa', 'herbata'],
      },
    });

    const created = createBackup({
      dishes: [],
      pantry: ['', 'sól', '  ', 'pieprz', 'sól'],
      shopping: {
        dishIds: ['d1', '', 'd1', 'd2'],
        bought: ['  ', 'chleb', 'chleb'],
        custom: ['kawa', '\t', 'kawa', 'cukier'],
      },
    });

    expect(JSON.parse(created)).toEqual({
      app: 'menu',
      version: 2,
      dishes: [],
      pantry: ['sól', 'pieprz'],
      shopping: {
        dishIds: ['d1', 'd2'],
        bought: ['chleb'],
        custom: ['kawa', 'cukier'],
      },
    });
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
      parseBackup(JSON.stringify({ app: 'menu', version: 0, dishes: [] })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(JSON.stringify(validV2Payload({ version: 3 }))),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(JSON.stringify({ app: 'menu', version: '1', dishes: [] })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(JSON.stringify(validV2Payload({ version: '2' }))),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('returns error when dishes field is missing or not an array', () => {
    expect(parseBackup(JSON.stringify({ app: 'menu', version: 1 }))).toEqual({
      error: INVALID_BACKUP_ERROR,
    });
    expect(
      parseBackup(JSON.stringify({ app: 'menu', version: 1, dishes: {} })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 2,
          pantry: [],
          shopping: { dishIds: [], bought: [], custom: [] },
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
    expect(
      parseBackup(JSON.stringify(validV2Payload({ dishes: {} }))),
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

    expect(
      parseBackup(
        JSON.stringify(
          validV2Payload({
            dishes: [{ id: '1', name: 'Zły składnik', ingredients: ['sól', 42] }],
          }),
        ),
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

    expect(
      parseBackup(
        JSON.stringify(
          validV2Payload({
            dishes: [{ id: '1', name: '   ', ingredients: ['sól'] }],
          }),
        ),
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

    expect(
      parseBackup(
        JSON.stringify(
          validV2Payload({
            dishes: [
              { id: 'dup', name: 'Jajecznica', ingredients: ['jajka'] },
              { id: 'dup', name: 'Omlet', ingredients: ['jajka', 'mleko'] },
            ],
          }),
        ),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('returns error in version 2 when pantry is missing, not an array, or contains non-strings', () => {
    expect(
      parseBackup(JSON.stringify({ app: 'menu', version: 2, dishes: [] })),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 2,
          dishes: [],
          shopping: { dishIds: [], bought: [], custom: [] },
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    for (const badPantry of [null, {}, 'mąka', 42, ['mąka', 42], ['mąka', null]]) {
      expect(
        parseBackup(JSON.stringify(validV2Payload({ pantry: badPantry }))),
      ).toEqual({ error: INVALID_BACKUP_ERROR });
    }
  });

  it('returns error in version 2 when shopping is missing or not a plain object', () => {
    expect(
      parseBackup(
        JSON.stringify({
          app: 'menu',
          version: 2,
          dishes: [],
          pantry: [],
        }),
      ),
    ).toEqual({ error: INVALID_BACKUP_ERROR });

    for (const badShopping of [null, [], 'lista', 123, true]) {
      expect(
        parseBackup(JSON.stringify(validV2Payload({ shopping: badShopping }))),
      ).toEqual({ error: INVALID_BACKUP_ERROR });
    }
  });

  it('returns error in version 2 when dishIds, bought, or custom is missing or not a string array', () => {
    const fields = ['dishIds', 'bought', 'custom'] as const;

    for (const field of fields) {
      const missingField: Record<string, unknown> = {
        dishIds: [],
        bought: [],
        custom: [],
      };
      delete missingField[field];
      expect(
        parseBackup(JSON.stringify(validV2Payload({ shopping: missingField }))),
      ).toEqual({ error: INVALID_BACKUP_ERROR });

      for (const badValue of [null, {}, 'x', 123, ['ok', 1], ['ok', null], [true]]) {
        expect(
          parseBackup(
            JSON.stringify(
              validV2Payload({
                shopping: {
                  dishIds: [],
                  bought: [],
                  custom: [],
                  [field]: badValue,
                },
              }),
            ),
          ),
        ).toEqual({ error: INVALID_BACKUP_ERROR });
      }
    }
  });
});

describe('backupFileName', () => {
  it('formats local date with zero-padded month and day', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59, 59))).toBe('menu-kopia-2026-01-05.json');
    expect(backupFileName(new Date(2026, 11, 18, 0, 15, 0))).toBe('menu-kopia-2026-12-18.json');
  });
});
