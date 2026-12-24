import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import {
  addToPantry,
  canCook,
  knownIngredientNames,
  missingIngredients,
  moveBoughtToPantry,
  pantryItemsForDish,
  removeFromPantry,
} from './pantry';
import { parseIngredient, type Quantity } from './quantity';
import {
  buildShoppingList,
  splitByPantry,
  type ShoppingItem,
} from './shoppingList';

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

  it('leaves existing entries without quantity unchanged and appends new items with their quantity', () => {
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

    expect(result).toEqual(['jajka 6 szt.', 'sól', 'masło 200 g', 'mleko']);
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
      'ser 2 3 szt.',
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

  it('stores a new item with an amount that reads back as the same name and quantity', () => {
    const cases: Array<[string, string]> = [
      ['makaron 500 g', 'makaron 500 g'],
      ['jajka 6', 'jajka 6 szt.'],
      ['mleko 1,5 l', 'mleko 1,5 l'],
      ['mąka typ 450 1 kg', 'mąka typ 450 1 kg'],
    ];

    for (const [ingredient, expected] of cases) {
      const items = buildShoppingList([], new Map(), [ingredient]);
      const result = moveBoughtToPantry([], items);
      expect(result).toEqual([expected]);
      expect(parseIngredient(result[0])).toEqual({
        name: items[0].label,
        quantity: items[0].quantities[0],
      });
    }
  });

  it('stores a new item as a bare name when its amount is unknown, mixed, partial, or too small to show', () => {
    const items = buildShoppingList([], new Map(), [
      'sól',
      'makaron 1 kg',
      'makaron 2 szt.',
      'mąka 500 g',
      'mąka',
      'szafran 0,0001 g',
    ]);

    expect(moveBoughtToPantry([], items)).toEqual([
      'sól',
      'makaron',
      'mąka',
      'szafran',
    ]);
  });

  it('lets the next planned dish add only the missing amount after moving bought items home', () => {
    const dishes: Dish[] = [
      { id: 'a', name: 'Spaghetti', ingredients: ['makaron 500 g'] },
      { id: 'b', name: 'Zapiekanka', ingredients: ['makaron 500 g'] },
    ];
    const firstList = splitByPantry(
      buildShoppingList(dishes, new Map([['a', 1]])),
      [],
    );
    const pantry = moveBoughtToPantry([], firstList.toBuy);

    const same = splitByPantry(
      buildShoppingList(dishes, new Map([['a', 1]])),
      pantry,
    );
    expect(same.toBuy).toEqual([]);
    expect(same.atHome.map((item) => item.key)).toEqual(['makaron']);

    const more = splitByPantry(
      buildShoppingList(
        dishes,
        new Map([
          ['a', 1],
          ['b', 1],
        ]),
      ),
      pantry,
    );
    expect(more.toBuy.map((item) => item.amountText)).toEqual(['500 g']);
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
    const pantry = ['Jajka 6 szt.', 'sól'];

    expect(missingIngredients(dish, pantry)).toEqual([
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
    expect(pantry).toEqual(['Jajka 6 szt.', 'sól']);
  });

  it('matches case-insensitively with Polish characters and collapses extra spaces', () => {
    const dish: Dish = {
      id: '1',
      name: 'Zupa',
      ingredients: [
        'Śmietana  200 ml',
        '  Bulion   warzywny  ',
        '  Ser   żółty  200 g',
        '  Ryż   basmati  300 g',
      ],
    };
    const pantry = ['śmietana', 'bulion warzywny', 'ryż basmati 100 g'];

    expect(missingIngredients(dish, pantry)).toEqual([
      'Ser żółty',
      'Ryż basmati 200 g',
    ]);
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
    const pantry = [
      'jajka',
      'masło',
      'szczypiorek',
      'sól',
      'pieprz',
      'ryż',
    ];

    expect(missingIngredients(eggs, pantry)).toEqual([]);
    expect(missingIngredients(emptyDish, pantry)).toEqual([]);
    expect(missingIngredients(blankDish, pantry)).toEqual([]);
  });

  it('preserves trailing numbers that are part of ingredient name', () => {
    const dish: Dish = {
      id: '1',
      name: 'Ciasto',
      ingredients: ['mąka typ 450', 'jajka 2'],
    };

    expect(missingIngredients(dish, [])).toEqual(['mąka typ 450', 'jajka']);
    expect(missingIngredients(dish, ['mąka typ 450'])).toEqual(['jajka']);
    expect(missingIngredients(dish, ['mąka typ 450', 'jajka 1'])).toEqual([
      'jajka 1 szt.',
    ]);
  });

  it('shows missing quantity only when ingredient is in pantry but insufficient, converting units and keeping dish order', () => {
    const dish: Dish = {
      id: '1',
      name: 'Makaron z masłem',
      ingredients: ['masło 100 g', 'makaron 0,5 kg'],
    };
    const pantry = ['makaron 250g'];

    expect(missingIngredients(dish, pantry)).toEqual([
      'masło',
      'makaron 250 g',
    ]);
    expect(dish.ingredients).toEqual(['masło 100 g', 'makaron 0,5 kg']);
    expect(pantry).toEqual(['makaron 250g']);
  });

  it('returns empty array when pantry has equal or greater quantity', () => {
    const dish: Dish = {
      id: '1',
      name: 'Spaghetti',
      ingredients: ['makaron 500 g', 'sos 250 ml'],
    };

    expect(
      missingIngredients(dish, ['makaron 500 g', 'sos 0,25 l']),
    ).toEqual([]);
    expect(missingIngredients(dish, ['makaron 1 kg', 'sos 1 l'])).toEqual([]);
  });

  it('sums repeated ingredient in one dish before subtracting pantry once', () => {
    const dish: Dish = {
      id: '1',
      name: 'Zapiekanka',
      ingredients: ['makaron 200 g', 'makaron 100 g'],
    };

    expect(missingIngredients(dish, ['makaron 250 g'])).toEqual([
      'makaron 50 g',
    ]);
    expect(missingIngredients(dish, ['makaron 300 g'])).toEqual([]);
  });

  it('falls back to presence-only matching when quantity is missing, units differ, or multiple units appear', () => {
    const pastaWithQty: Dish = {
      id: '1',
      name: 'Spaghetti',
      ingredients: ['makaron 500 g'],
    };
    const pastaNoQty: Dish = {
      id: '2',
      name: 'Makaron',
      ingredients: ['makaron'],
    };
    const pastaMultiUnit: Dish = {
      id: '3',
      name: 'Makaron mix',
      ingredients: ['makaron 200 g', 'makaron 1 opak.'],
    };
    const pastaMixedSpecified: Dish = {
      id: '4',
      name: 'Makaron mieszany',
      ingredients: ['makaron 200 g', 'makaron'],
    };

    expect(missingIngredients(pastaWithQty, ['makaron'])).toEqual([]);
    expect(missingIngredients(pastaWithQty, ['makaron 1 opak.'])).toEqual([]);
    expect(missingIngredients(pastaNoQty, ['makaron 250 g'])).toEqual([]);
    expect(missingIngredients(pastaMultiUnit, ['makaron 100 g'])).toEqual([]);
    expect(missingIngredients(pastaMixedSpecified, ['makaron 100 g'])).toEqual(
      [],
    );
    expect(missingIngredients(pastaMultiUnit, [])).toEqual(['makaron']);
    expect(missingIngredients(pastaMixedSpecified, [])).toEqual(['makaron']);
  });

  it('does not leave zero remainders for fractions and ignores blank pantry entries', () => {
    const flourDish: Dish = {
      id: '1',
      name: 'Ciasto',
      ingredients: ['mąka 0,1 kg', 'mąka 0,2 kg'],
    };
    const milkDish: Dish = {
      id: '2',
      name: 'Naleśniki',
      ingredients: [
        'mleko 1/3 szklanki',
        'mleko 1/3 szklanki',
        'mleko 1/3 szklanki',
      ],
    };
    const thirdCupDish: Dish = {
      id: '3',
      name: 'Kawa',
      ingredients: ['mleko 1/3 szklanki'],
    };

    expect(missingIngredients(flourDish, ['mąka 300 g'])).toEqual([]);
    expect(missingIngredients(milkDish, ['mleko 1 szklanka'])).toEqual([]);
    expect(missingIngredients(thirdCupDish, ['mleko 0,333 szklanki'])).toEqual(
      [],
    );
    expect(missingIngredients(thirdCupDish, ['   ', ''])).toEqual(['mleko']);
  });

  it('checks each dish independently against full pantry and matches single-dish shopping list', () => {
    const dishA: Dish = {
      id: '1',
      name: 'Spaghetti',
      ingredients: ['makaron 300 g'],
    };
    const dishB: Dish = {
      id: '2',
      name: 'Carbonara',
      ingredients: ['makaron 300 g'],
    };
    const pantry = ['makaron 500 g'];

    expect(missingIngredients(dishA, pantry)).toEqual([]);
    expect(missingIngredients(dishB, pantry)).toEqual([]);
    expect(canCook(dishA, pantry)).toBe(true);
    expect(canCook(dishB, pantry)).toBe(true);

    const combinedToBuy = splitByPantry(
      buildShoppingList(
        [dishA, dishB],
        new Map([
          [dishA.id, 1],
          [dishB.id, 1],
        ]),
      ),
      pantry,
    ).toBuy;
    expect(combinedToBuy).toHaveLength(1);
    expect(combinedToBuy[0].amountText).toBe('100 g');

    const singleDish: Dish = {
      id: '3',
      name: 'Obiad',
      ingredients: ['masło 100 g', 'makaron 500 g', 'sól'],
    };
    const singlePantry = ['makaron 250 g', 'sól'];
    const singleToBuy = splitByPantry(
      buildShoppingList([singleDish], new Map([[singleDish.id, 1]])),
      singlePantry,
    ).toBuy;

    expect(missingIngredients(singleDish, singlePantry)).toEqual([
      'masło',
      'makaron 250 g',
    ]);
    expect(singleToBuy.map((item) => item.key)).toEqual(['masło', 'makaron']);

    const afterMovingBought = moveBoughtToPantry(singlePantry, singleToBuy);
    expect(missingIngredients(singleDish, afterMovingBought)).toEqual([]);
    expect(canCook(singleDish, afterMovingBought)).toBe(true);
  });
});

describe('canCook', () => {
  it('returns true when dish has at least one ingredient and none are missing', () => {
    const dish: Dish = {
      id: '1',
      name: 'Jajecznica',
      ingredients: ['jajka 3 szt.', 'masło 20 g', 'sól'],
    };
    const pantry = ['Jajka', 'masło', 'sól', 'pieprz'];

    expect(canCook(dish, pantry)).toBe(true);
    expect(dish.ingredients).toEqual(['jajka 3 szt.', 'masło 20 g', 'sól']);
    expect(pantry).toEqual(['Jajka', 'masło', 'sól', 'pieprz']);
  });

  it('returns false when at least one ingredient is missing', () => {
    const dish: Dish = {
      id: '1',
      name: 'Naleśniki',
      ingredients: ['mąka', 'mleko', 'jajka'],
    };
    const pantry = ['jajka', 'mąka'];

    expect(canCook(dish, pantry)).toBe(false);
    expect(canCook(dish, [])).toBe(false);
  });

  it('respects quantities and safe fallback rules consistently with missingIngredients', () => {
    const pasta: Dish = {
      id: '1',
      name: 'Spaghetti',
      ingredients: ['makaron 500 g'],
    };
    const doubledPasta: Dish = {
      id: '2',
      name: 'Zapiekanka',
      ingredients: ['makaron 200 g', 'makaron 100 g'],
    };
    const multiUnitPasta: Dish = {
      id: '3',
      name: 'Mix',
      ingredients: ['makaron 200 g', 'makaron 1 opak.'],
    };
    const unspecifiedPasta: Dish = {
      id: '4',
      name: 'Prosty makaron',
      ingredients: ['makaron'],
    };

    expect(canCook(pasta, ['makaron 250 g'])).toBe(false);
    expect(canCook(pasta, ['makaron 500 g'])).toBe(true);
    expect(canCook(pasta, ['makaron 1 kg'])).toBe(true);
    expect(canCook(pasta, ['makaron'])).toBe(true);
    expect(canCook(pasta, ['makaron 1 opak.'])).toBe(true);
    expect(canCook(doubledPasta, ['makaron 250 g'])).toBe(false);
    expect(canCook(doubledPasta, ['makaron 300 g'])).toBe(true);
    expect(canCook(multiUnitPasta, ['makaron 100 g'])).toBe(true);
    expect(canCook(unspecifiedPasta, ['makaron 250 g'])).toBe(true);
  });

  it('returns false when dish has no ingredients or only blank entries', () => {
    const pantry = ['jajka', 'masło'];

    expect(canCook({ id: '1', name: 'Puste', ingredients: [] }, pantry)).toBe(
      false,
    );
    expect(
      canCook({ id: '2', name: 'Spacje', ingredients: ['   ', ''] }, pantry),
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
