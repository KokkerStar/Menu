import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import {
  addToPantry,
  canCook,
  knownIngredientNames,
  missingIngredients,
  moveBoughtToPantry,
  pantryItemsForDish,
  pantryKeys,
  removeFromPantry,
} from './pantry';
import type { Quantity } from './quantity';
import type { ShoppingItem } from './shoppingList';

describe('addToPantry', () => {
  it('adds comma- and newline-separated items preserving quantities and decimal commas', () => {
    const initial: string[] = [];
    const result = addToPantry(initial, 'jajka, mąka 500 g\nryż 1,5 kg');

    expect(result).toEqual({
      pantry: ['jajka', 'mąka 500 g', 'ryż 1,5 kg'],
    });
    expect(initial).toEqual([]);
  });

  it('returns Polish error on empty or whitespace/separator-only text without mutating input', () => {
    const initial = ['jajka'];

    expect(addToPantry(initial, '')).toEqual({
      error: 'Wpisz, co masz w domu.',
    });
    expect(addToPantry(initial, '   , \n ,  ')).toEqual({
      error: 'Wpisz, co masz w domu.',
    });
    expect(initial).toEqual(['jajka']);
  });

  it('replaces existing item with same ingredientKey in place and appends new items at the end', () => {
    const initial = ['jajka', 'mąka 500 g', 'ryż'];
    const result = addToPantry(initial, 'Mąka 1 kg, mleko 2 l');

    expect(result).toEqual({
      pantry: ['jajka', 'Mąka 1 kg', 'ryż', 'mleko 2 l'],
    });
    expect(initial).toEqual(['jajka', 'mąka 500 g', 'ryż']);
  });

  it('deduplicates repeated items in a single input with last entry winning', () => {
    const result = addToPantry([], 'mąka 500 g, jajka, mąka 1 kg');

    expect(result).toEqual({
      pantry: ['mąka 1 kg', 'jajka'],
    });
  });

  it('replaces in place when a repeated item in input also matches existing pantry entry', () => {
    const initial = ['ryż', 'mąka 500 g', 'sól'];
    const result = addToPantry(initial, 'mąka 750 g, mleko, Mąka 2 kg');

    expect(result).toEqual({
      pantry: ['ryż', 'Mąka 2 kg', 'sól', 'mleko'],
    });
    expect(initial).toEqual(['ryż', 'mąka 500 g', 'sól']);
  });
});

function makeShoppingItem(
  overrides: Partial<ShoppingItem> & { key: string; label: string },
): ShoppingItem {
  return {
    amountText: '',
    quantities: [],
    hasUnspecifiedAmount: false,
    dishNames: [],
    isCustom: false,
    ...overrides,
  };
}

describe('moveBoughtToPantry', () => {
  it('adds bought quantity in the same unit to existing pantry entry keeping existing name', () => {
    const initial = ['Makaron 250g', 'mąka 750 g'];
    const items: ShoppingItem[] = [
      makeShoppingItem({
        key: 'makaron',
        label: 'makaron',
        amountText: '250 g',
        quantities: [{ value: 250, unit: 'g' }],
        dishNames: ['Spaghetti'],
      }),
      makeShoppingItem({
        key: 'mąka',
        label: 'mąka',
        amountText: '500 g',
        quantities: [{ value: 500, unit: 'g' }],
        dishNames: ['Ciasto'],
      }),
    ];
    const itemsSnapshot = structuredClone(items);

    const result = moveBoughtToPantry(initial, items);

    expect(result).toEqual(['Makaron 500 g', 'mąka 1,25 kg']);
    expect(initial).toEqual(['Makaron 250g', 'mąka 750 g']);
    expect(items).toEqual(itemsSnapshot);
  });

  it('skips quantities in other units and leaves entry unchanged when no unit matches', () => {
    const initial = ['makaron 250 g', 'mleko 250 ml'];
    const items: ShoppingItem[] = [
      makeShoppingItem({
        key: 'makaron',
        label: 'makaron',
        amountText: '1 opak.',
        quantities: [{ value: 1, unit: 'opak' }],
      }),
      makeShoppingItem({
        key: 'mleko',
        label: 'mleko',
        amountText: '500 ml + 1 szklanka',
        quantities: [
          { value: 500, unit: 'ml' },
          { value: 1, unit: 'szklanka' },
        ],
      }),
    ];

    expect(moveBoughtToPantry(initial, items)).toEqual([
      'makaron 250 g',
      'mleko 750 ml',
    ]);
  });

  it('leaves existing entries without quantity unchanged and appends new items as bare names', () => {
    const initial = ['jajka 6 szt.', 'sól'];
    const items: ShoppingItem[] = [
      makeShoppingItem({
        key: 'jajka',
        label: 'Jajka',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
      }),
      makeShoppingItem({
        key: 'sól',
        label: 'sól',
        amountText: '1 łyżeczka',
        quantities: [{ value: 1, unit: 'lyzeczka' }],
      }),
      makeShoppingItem({
        key: 'masło',
        label: 'masło',
        amountText: '200 g',
        quantities: [{ value: 200, unit: 'g' }],
      }),
      makeShoppingItem({
        key: 'mleko',
        label: 'mleko',
      }),
    ];

    const result = moveBoughtToPantry(initial, items);

    expect(result).toEqual(['jajka 6 szt.', 'sól', 'masło', 'mleko']);
    expect(initial).toEqual(['jajka 6 szt.', 'sól']);
  });

  it('updates only the first matching entry when pantry contains duplicates', () => {
    const initial = ['makaron 250 g', 'sól', 'makaron 100 g'];
    const bought = [
      makeShoppingItem({
        key: 'makaron',
        label: 'makaron',
        amountText: '250 g',
        quantities: [{ value: 250, unit: 'g' }],
      }),
    ];

    expect(moveBoughtToPantry(initial, bought)).toEqual([
      'makaron 500 g',
      'sól',
      'makaron 100 g',
    ]);

    expect(
      moveBoughtToPantry(['makaron', 'makaron 250 g'], bought),
    ).toEqual(['makaron', 'makaron 250 g']);
  });

  it('does not split labels containing commas or newlines and does not re-parse trailing numbers', () => {
    const items: ShoppingItem[] = [
      makeShoppingItem({ key: 'mleko 3,2%', label: 'mleko 3,2%' }),
      makeShoppingItem({ key: 'sól, pieprz', label: 'sól, pieprz' }),
      makeShoppingItem({
        key: 'sos słodko, kwaśny',
        label: 'sos słodko, kwaśny',
      }),
      makeShoppingItem({
        key: 'ser 2',
        label: 'ser 2',
        amountText: '3 szt.',
        quantities: [{ value: 3, unit: 'szt' }],
      }),
    ];

    expect(moveBoughtToPantry([], items)).toEqual([
      'mleko 3,2%',
      'sól, pieprz',
      'sos słodko, kwaśny',
      'ser 2',
    ]);
  });

  it('deduplicates repeated items in Polish locale, normalizes whitespace, and skips blanks', () => {
    const items: ShoppingItem[] = [
      makeShoppingItem({ key: 'śmietana 18%', label: '  śmietana   18% ' }),
      makeShoppingItem({ key: 'masło', label: '  Masło  ' }),
      makeShoppingItem({ key: 'masło', label: 'masło' }),
      makeShoppingItem({ key: '', label: '' }),
      makeShoppingItem({ key: '   ', label: '   ' }),
      makeShoppingItem({ key: 'żurek łagodny', label: 'Żurek  łagodny' }),
    ];

    expect(moveBoughtToPantry(['Śmietana 18%'], items)).toEqual([
      'Śmietana 18%',
      'Masło',
      'Żurek łagodny',
    ]);
  });

  it('handles fractional sums and quantities parsed from leading position', () => {
    const quantities: Quantity[] = [{ value: 1 / 3, unit: 'szklanka' }];
    expect(
      moveBoughtToPantry(
        ['mleko 1/3 szklanki', '250 g makaron'],
        [
          makeShoppingItem({
            key: 'mleko',
            label: 'mleko',
            amountText: '0,333 szklanki',
            quantities,
          }),
          makeShoppingItem({
            key: 'makaron',
            label: 'makaron',
            amountText: '250 g',
            quantities: [{ value: 250, unit: 'g' }],
          }),
        ],
      ),
    ).toEqual(['mleko 0,667 szklanki', 'makaron 500 g']);
  });

  it('returns a new array without mutating input when nothing is added', () => {
    const initial = ['jajka'];

    const result = moveBoughtToPantry(initial, []);

    expect(result).toEqual(['jajka']);
    expect(result).not.toBe(initial);
  });
});

describe('removeFromPantry', () => {
  it('removes item matching the given key without mutating input', () => {
    const initial = ['jajka', 'mąka 500 g', 'ryż'];
    const result = removeFromPantry(initial, 'mąka');

    expect(result).toEqual(['jajka', 'ryż']);
    expect(initial).toEqual(['jajka', 'mąka 500 g', 'ryż']);
  });

  it('does not re-parse an already computed key through ingredientKey', () => {
    const initial = ['ser 2 3', 'jajka'];

    expect(removeFromPantry(initial, 'ser 2')).toEqual(['jajka']);
    expect(removeFromPantry(initial, 'ser')).toEqual(['ser 2 3', 'jajka']);
  });

  it('returns a copy with all items when key is not present', () => {
    const initial = ['jajka', 'ryż'];
    const result = removeFromPantry(initial, 'mleko');

    expect(result).toEqual(['jajka', 'ryż']);
    expect(result).not.toBe(initial);
  });
});

describe('pantryKeys', () => {
  it('returns a Set of normalized ingredient keys without mutating input', () => {
    const initial = ['Jajka 6 szt.', 'mąka 500 g', '  Sól  ', 'mąka 1 kg'];
    const keys = pantryKeys(initial);

    expect(keys).toEqual(new Set(['jajka', 'mąka', 'sól']));
    expect(initial).toEqual(['Jajka 6 szt.', 'mąka 500 g', '  Sól  ', 'mąka 1 kg']);
  });

  it('returns an empty Set for empty pantry and ignores blank entries', () => {
    expect(pantryKeys([])).toEqual(new Set());
    expect(pantryKeys(['   ', ''])).toEqual(new Set());
  });
});

describe('knownIngredientNames', () => {
  it('returns unique ingredient names without quantities, sorted alphabetically with pl locale', () => {
    const dishes: Dish[] = [
      {
        id: '1',
        name: 'Naleśniki',
        ingredients: ['Mąka 500 g', 'jajka 4 szt.', 'śmietana 200 ml'],
      },
      {
        id: '2',
        name: 'Zupa',
        ingredients: ['mąka 1 kg', 'sól', '2 ząbki czosnku', '  ', 'cebula'],
      },
    ];

    expect(knownIngredientNames(dishes)).toEqual([
      'cebula',
      'czosnku',
      'jajka',
      'Mąka',
      'sól',
      'śmietana',
    ]);
  });

  it('does not mutate input dishes and preserves names with trailing numbers that are part of name', () => {
    const dishes: Dish[] = [
      {
        id: '1',
        name: 'Ciasto',
        ingredients: ['mąka typ 450', 'ser 2 3'],
      },
    ];

    expect(knownIngredientNames(dishes)).toEqual(['mąka typ 450', 'ser 2']);
    expect(dishes[0].ingredients).toEqual(['mąka typ 450', 'ser 2 3']);
  });

  it('returns empty array when there are no dishes or no ingredients', () => {
    expect(knownIngredientNames([])).toEqual([]);
    expect(
      knownIngredientNames([{ id: '1', name: 'Puste', ingredients: [] }]),
    ).toEqual([]);
  });
});

describe('missingIngredients', () => {
  it('returns missing ingredient names without quantities or duplicates in dish order', () => {
    const dish: Dish = {
      id: '1',
      name: 'Naleśniki',
      ingredients: [
        'Mąka 500 g',
        'mleko 0,5 l',
        'jajka 3 szt.',
        'mąka 100 g',
        '2 ząbki czosnku',
        'sól',
      ],
    };
    const keys = pantryKeys(['Jajka 6 szt.', 'sól']);

    expect(missingIngredients(dish, keys)).toEqual([
      'Mąka',
      'mleko',
      'czosnku',
    ]);
    expect(dish.ingredients).toEqual([
      'Mąka 500 g',
      'mleko 0,5 l',
      'jajka 3 szt.',
      'mąka 100 g',
      '2 ząbki czosnku',
      'sól',
    ]);
    expect(keys).toEqual(new Set(['jajka', 'sól']));
  });

  it('matches case-insensitively with Polish characters and collapses extra spaces', () => {
    const dish: Dish = {
      id: '1',
      name: 'Zupa',
      ingredients: ['Śmietana  200 ml', '  Bulion   warzywny  ', 'ryż 100 g'],
    };
    const keys = pantryKeys(['śmietana', 'bulion warzywny']);

    expect(missingIngredients(dish, keys)).toEqual(['ryż']);
  });

  it('returns empty array when all ingredients are present or dish has no ingredients', () => {
    const eggs: Dish = {
      id: '1',
      name: 'Jajecznica',
      ingredients: ['jajka', 'masło', 'szczypiorek', 'sól', 'pieprz'],
    };
    const emptyDish: Dish = {
      id: '2',
      name: 'Puste',
      ingredients: [],
    };
    const blankDish: Dish = {
      id: '3',
      name: 'Spacje',
      ingredients: ['   ', ''],
    };
    const keys = pantryKeys([
      'jajka',
      'masło',
      'szczypiorek',
      'sól',
      'pieprz',
      'ryż',
    ]);

    expect(missingIngredients(eggs, keys)).toEqual([]);
    expect(missingIngredients(emptyDish, keys)).toEqual([]);
    expect(missingIngredients(blankDish, keys)).toEqual([]);
  });

  it('preserves trailing numbers that are part of ingredient name', () => {
    const dish: Dish = {
      id: '1',
      name: 'Ciasto',
      ingredients: ['mąka typ 450', 'jajka 2'],
    };

    expect(missingIngredients(dish, new Set())).toEqual([
      'mąka typ 450',
      'jajka',
    ]);
    expect(missingIngredients(dish, new Set(['mąka typ 450']))).toEqual([
      'jajka',
    ]);
  });
});

describe('canCook', () => {
  it('returns true when dish has at least one ingredient and none are missing', () => {
    const dish: Dish = {
      id: '1',
      name: 'Jajecznica',
      ingredients: ['jajka 3 szt.', 'masło 20 g', 'sól'],
    };
    const keys = pantryKeys(['Jajka', 'masło', 'sól', 'pieprz']);

    expect(canCook(dish, keys)).toBe(true);
    expect(dish.ingredients).toEqual(['jajka 3 szt.', 'masło 20 g', 'sól']);
    expect(keys).toEqual(new Set(['jajka', 'masło', 'sól', 'pieprz']));
  });

  it('returns false when at least one ingredient is missing', () => {
    const dish: Dish = {
      id: '1',
      name: 'Naleśniki',
      ingredients: ['mąka', 'mleko', 'jajka'],
    };
    const keys = pantryKeys(['jajka', 'mąka']);

    expect(canCook(dish, keys)).toBe(false);
    expect(canCook(dish, new Set())).toBe(false);
  });

  it('returns false when dish has no ingredients or only blank entries', () => {
    const keys = pantryKeys(['jajka', 'masło']);

    expect(canCook({ id: '1', name: 'Puste', ingredients: [] }, keys)).toBe(
      false,
    );
    expect(
      canCook({ id: '2', name: 'Spacje', ingredients: ['   ', ''] }, keys),
    ).toBe(false);
  });
});

describe('pantryItemsForDish', () => {
  it('matches pantry items regardless of quantities, case, Polish characters, and extra spaces', () => {
    const dish: Dish = {
      id: '1',
      name: 'Naleśniki',
      ingredients: [
        'Mąka 500 g',
        '2 jajka',
        'Śmietana  200 ml',
        '  bulion   warzywny ',
        'mąka typ 450',
        'mleko 0,5 l',
      ],
    };
    const pantry = [
      'śmietana 400 ml',
      'mąka 1 kg',
      'Jajka 6 szt.',
      'Bulion warzywny 1 l',
      'Mąka typ 450 2 kg',
      'ryż 1 kg',
    ];

    expect(pantryItemsForDish(dish, pantry)).toEqual([
      { key: 'mąka', label: 'mąka 1 kg' },
      { key: 'jajka', label: 'Jajka 6 szt.' },
      { key: 'śmietana', label: 'śmietana 400 ml' },
      { key: 'bulion warzywny', label: 'Bulion warzywny 1 l' },
      { key: 'mąka typ 450', label: 'Mąka typ 450 2 kg' },
    ]);
  });

  it('returns items in dish ingredient order rather than pantry order', () => {
    const dish: Dish = {
      id: '1',
      name: 'Jajecznica',
      ingredients: ['jajka 3 szt.', 'masło 20 g', 'szczypiorek', 'sól'],
    };
    const pantry = ['sól', 'masło 200 g', 'jajka 10 szt.'];

    expect(pantryItemsForDish(dish, pantry)).toEqual([
      { key: 'jajka', label: 'jajka 10 szt.' },
      { key: 'masło', label: 'masło 200 g' },
      { key: 'sól', label: 'sól' },
    ]);
  });

  it('deduplicates repeated dish ingredients and repeated pantry entries', () => {
    const dish: Dish = {
      id: '1',
      name: 'Ciasto',
      ingredients: ['mąka 500 g', 'sól', 'Mąka 100 g', 'SÓL'],
    };
    const pantry = ['mąka 1 kg', 'mąka 2 kg', 'sól'];

    expect(pantryItemsForDish(dish, pantry)).toEqual([
      { key: 'mąka', label: 'mąka 1 kg' },
      { key: 'sól', label: 'sól' },
    ]);
  });

  it('returns empty array when there are no matches or inputs are empty/blank', () => {
    const dish: Dish = {
      id: '1',
      name: 'Tosty',
      ingredients: ['chleb', 'ser'],
    };

    expect(pantryItemsForDish(dish, [])).toEqual([]);
    expect(pantryItemsForDish(dish, ['jajka', 'masło', '   ', ''])).toEqual([]);
    expect(
      pantryItemsForDish({ id: '2', name: 'Puste', ingredients: [] }, [
        'chleb',
      ]),
    ).toEqual([]);
    expect(
      pantryItemsForDish({ id: '3', name: 'Spacje', ingredients: ['  ', ''] }, [
        'chleb',
      ]),
    ).toEqual([]);
  });

  it('does not mutate dish or pantry inputs', () => {
    const dish: Dish = {
      id: '1',
      name: 'Jajecznica',
      ingredients: ['jajka 3 szt.', 'masło 20 g'],
    };
    const pantry = ['masło 200 g', 'jajka 6 szt.'];

    const result = pantryItemsForDish(dish, pantry);

    expect(result).toEqual([
      { key: 'jajka', label: 'jajka 6 szt.' },
      { key: 'masło', label: 'masło 200 g' },
    ]);
    expect(dish).toEqual({
      id: '1',
      name: 'Jajecznica',
      ingredients: ['jajka 3 szt.', 'masło 20 g'],
    });
    expect(pantry).toEqual(['masło 200 g', 'jajka 6 szt.']);
  });
});
