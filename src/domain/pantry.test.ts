import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import {
  addNamesToPantry,
  addToPantry,
  canCook,
  knownIngredientNames,
  missingIngredients,
  pantryItemsForDish,
  pantryKeys,
  removeFromPantry,
} from './pantry';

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

describe('addNamesToPantry', () => {
  it('appends new names as bare names without quantities and leaves existing entries unchanged', () => {
    const initial = ['jajka 6 szt.', 'mąka 500 g'];
    const names = ['Jajka', 'masło 200 g', 'MĄKA', 'mleko'];

    const result = addNamesToPantry(initial, names);

    expect(result).toEqual(['jajka 6 szt.', 'mąka 500 g', 'masło', 'mleko']);
    expect(initial).toEqual(['jajka 6 szt.', 'mąka 500 g']);
    expect(names).toEqual(['Jajka', 'masło 200 g', 'MĄKA', 'mleko']);
  });

  it('does not split names containing commas or newlines', () => {
    const result = addNamesToPantry([], [
      'mleko 3,2%',
      'sól, pieprz',
      'sos słodko, kwaśny',
    ]);

    expect(result).toEqual([
      'mleko 3,2%',
      'sól, pieprz',
      'sos słodko, kwaśny',
    ]);
  });

  it('deduplicates repeated names in Polish locale, normalizes whitespace, and skips blanks', () => {
    const result = addNamesToPantry(
      ['Śmietana 18%'],
      ['  śmietana   18% ', '  Masło  ', 'masło', '', '   ', 'Żurek  łagodny'],
    );

    expect(result).toEqual(['Śmietana 18%', 'Masło', 'Żurek łagodny']);
  });

  it('returns a new array without mutating input when nothing is added', () => {
    const initial = ['jajka'];

    const result = addNamesToPantry(initial, []);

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
