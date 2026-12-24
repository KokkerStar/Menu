import { describe, expect, it } from 'vitest';
import {
  backupFileName,
  createBackup,
  parseBackup,
  type BackupData,
} from './backup';
import type { Dish } from './dish';
import type { Product } from './product';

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
  it('round-trips version 4 data preserving order and Polish characters', () => {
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
        servings: 4,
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
      weekPlan: {
        'mon-lunch': 'dish-1',
        'wed-dinner': 'dish-2',
        'sun-breakfast': 'dish-1',
      },
      products: [
        {
          id: 'p1',
          name: 'Mąka Żytnia',
          ingredientNames: ['mąka'],
          basis: 'g',
          kcal: 350.5,
          protein: 10,
          unitAmounts: { szklanka: 130 },
          store: 'Lidl',
        },
        {
          id: 'p2',
          name: 'mleko',
          ingredientNames: [],
          basis: 'ml',
          kcal: 50,
          unitAmounts: {},
        },
      ],
    };

    const json = createBackup(data);

    expect(json).toContain('\n  "app": "menu"');
    expect(json).toContain('\n  "version": 4');
    expect(parseBackup(json)).toEqual({
      version: 4,
      ...data,
    });
  });

  it('round-trips empty lists and an empty week plan in version 4', () => {
    const emptyData: BackupData = {
      dishes: [],
      pantry: [],
      shopping: {
        dishIds: [],
        bought: [],
        custom: [],
      },
      weekPlan: {},
      products: [],
    };

    const json = createBackup(emptyData);

    expect(parseBackup(json)).toEqual({
      version: 4,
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
      weekPlan: { 'mon-lunch': '', 'tue-lunch': 'd1' },
      products: [],
    });

    expect(JSON.parse(created)).toEqual({
      app: 'menu',
      version: 4,
      dishes: [],
      pantry: ['sól', 'pieprz'],
      shopping: {
        dishIds: ['d1', 'd2'],
        bought: ['chleb'],
        custom: ['kawa', 'cukier'],
      },
      weekPlan: { slots: { 'tue-lunch': 'd1' } },
      products: [],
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
      parseBackup(JSON.stringify(validV2Payload({ version: 5 }))),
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

describe('week plan in version 3', () => {
  const dishes: Dish[] = [{ id: 'd1', name: 'Omlet', ingredients: ['jajka'] }];

  function parseV3(overrides: Record<string, unknown>) {
    return parseBackup(
      JSON.stringify(
        validV2Payload({
          version: 3,
          dishes,
          weekPlan: { slots: {} },
          ...overrides,
        }),
      ),
    );
  }

  it('skips slots whose dish is not in the file', () => {
    expect(
      parseV3({
        weekPlan: {
          slots: { 'mon-lunch': 'd1', 'tue-lunch': 'brak', 'wed-lunch': '' },
        },
      }),
    ).toMatchObject({ version: 3, weekPlan: { 'mon-lunch': 'd1' } });
    expect(
      parseV3({ weekPlan: { slots: { 'tue-lunch': 'brak' } } }),
    ).toMatchObject({ version: 3, weekPlan: {} });
  });

  it('returns error when weekPlan or slots is missing or not a plain object', () => {
    for (const weekPlan of [
      undefined,
      null,
      [],
      'plan',
      {},
      { slots: null },
      { slots: [] },
      { slots: 'mon-lunch' },
    ]) {
      expect(parseV3({ weekPlan })).toEqual({ error: INVALID_BACKUP_ERROR });
    }
  });

  it('returns error for an unknown slot or a value that is not a string', () => {
    for (const slots of [
      { 'mon-brunch': 'd1' },
      { 'mon-lunch': 'd1', toString: 'd1' },
      { 'mon-lunch': 1 },
      { 'mon-lunch': null },
      { 'mon-lunch': ['d1'] },
    ]) {
      expect(parseV3({ weekPlan: { slots } })).toEqual({
        error: INVALID_BACKUP_ERROR,
      });
    }
  });

  it('validates the version 2 fields in version 3 too', () => {
    expect(parseV3({ pantry: null })).toEqual({ error: INVALID_BACKUP_ERROR });
    expect(parseV3({ shopping: {} })).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it('does not read a week plan from version 2 files', () => {
    const result = parseV3({
      version: 2,
      weekPlan: { slots: { 'mon-lunch': 'd1' } },
    });
    expect(result).toMatchObject({ version: 2 });
    expect(result).not.toHaveProperty('weekPlan');
  });
});

describe('products and servings in version 4', () => {
  const product: Product = {
    id: 'p1',
    name: 'Jajka',
    ingredientNames: ['jajko'],
    basis: 'g',
    kcal: 140,
    unitAmounts: { szt: 60 },
  };
  const dish = { id: 'd1', name: 'Omlet', ingredients: ['jajka 2'] };

  function parseV4(overrides: Record<string, unknown>) {
    return parseBackup(
      JSON.stringify(
        validV2Payload({
          version: 4,
          weekPlan: { slots: {} },
          products: [product],
          ...overrides,
        }),
      ),
    );
  }

  it('drops unknown fields of a product', () => {
    expect(parseV4({ products: [{ ...product, ean: '123' }] })).toMatchObject({
      version: 4,
      products: [product],
    });
    expect(
      JSON.stringify(parseV4({ products: [{ ...product, ean: '123' }] })),
    ).not.toContain('ean');
  });

  it.each([
    ['missing', undefined],
    ['not a list', {}],
    ['a broken product', [product, { ...product, id: 'p2', name: '' }]],
    ['wrong calories', [{ ...product, kcal: 901 }]],
    ['a repeated id', [product, { ...product, name: 'Ryż', ingredientNames: [] }]],
    ['a repeated name', [product, { ...product, id: 'p2', name: 'JAJKO' }]],
  ])('returns error when products are %s', (_label, products) => {
    expect(parseV4({ products })).toEqual({ error: INVALID_BACKUP_ERROR });
  });

  it.each([0, 2.5, 51, '4', null])('returns error for servings %j', (servings) => {
    expect(parseV4({ dishes: [{ ...dish, servings }] })).toEqual({
      error: INVALID_BACKUP_ERROR,
    });
  });

  it('accepts a dish without servings and still requires a week plan', () => {
    expect(parseV4({ dishes: [dish] })).toMatchObject({ dishes: [dish] });
    expect(parseV4({ weekPlan: undefined })).toEqual({
      error: INVALID_BACKUP_ERROR,
    });
  });

  it('ignores products and servings in version 3 files', () => {
    const result = parseV4({ version: 3, dishes: [{ ...dish, servings: 4 }] });

    expect(result).toMatchObject({ version: 3, dishes: [dish] });
    expect(result).not.toHaveProperty('products');
    expect(result).not.toHaveProperty('dishes.0.servings');
  });
});

describe('backupFileName', () => {
  it('formats local date with zero-padded month and day', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59, 59))).toBe('menu-kopia-2026-01-05.json');
    expect(backupFileName(new Date(2026, 11, 18, 0, 15, 0))).toBe('menu-kopia-2026-12-18.json');
  });
});
