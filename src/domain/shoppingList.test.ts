import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import {
  addCustom,
  buildShoppingList,
  countToBuy,
  dropChangedBought,
  ingredientKey,
  keepExisting,
  keepListed,
  removeCustom,
  splitByPantry,
  toggleBought,
  toggleSelected,
  type ShoppingItem,
} from './shoppingList';

describe('ingredientKey', () => {
  it('trims, collapses whitespace, and lowercases with Polish locale', () => {
    expect(ingredientKey('  Mleko   2% \t ')).toBe('mleko 2%');
    expect(ingredientKey('ŚMIETANA\n18%')).toBe('śmietana 18%');
    expect(ingredientKey('Żurek  Łagodny')).toBe('żurek łagodny');
    expect(ingredientKey('   ')).toBe('');
  });

  it('computes key from ingredient name without quantity', () => {
    expect(ingredientKey('mąka 500 g')).toBe('mąka');
    expect(ingredientKey('500 g mąka')).toBe('mąka');
    expect(ingredientKey('Mąka')).toBe('mąka');
    expect(ingredientKey('mąka typ 500 1 kg')).toBe('mąka typ 500');
    expect(ingredientKey('mąka typ 500')).toBe('mąka typ 500');
    expect(ingredientKey('500 g')).toBe('500 g');
  });
});

describe('buildShoppingList', () => {
  it('returns an empty list when no dishes are selected', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
    ];

    expect(buildShoppingList(dishes, [])).toEqual([]);
  });

  it('merges duplicate ingredients across selected dishes and lists both dish names', () => {
    const dishes: Dish[] = [
      {
        id: 'jajecznica',
        name: 'Jajecznica na maśle',
        ingredients: ['jajka', 'masło', 'szczypiorek'],
      },
      {
        id: 'zupa',
        name: 'Zupa pomidorowa',
        ingredients: ['bulion', 'ryż'],
      },
      {
        id: 'nalesniki',
        name: 'Naleśniki z serem',
        ingredients: ['mąka', 'mleko', 'jajka', 'twaróg'],
      },
    ];

    expect(buildShoppingList(dishes, ['nalesniki', 'jajecznica'])).toEqual([
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '',
        dishNames: ['Jajecznica na maśle', 'Naleśniki z serem'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        dishNames: ['Jajecznica na maśle'],
        isCustom: false,
      },
      {
        key: 'szczypiorek',
        label: 'szczypiorek',
        amountText: '',
        dishNames: ['Jajecznica na maśle'],
        isCustom: false,
      },
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '',
        dishNames: ['Naleśniki z serem'],
        isCustom: false,
      },
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '',
        dishNames: ['Naleśniki z serem'],
        isCustom: false,
      },
      {
        key: 'twaróg',
        label: 'twaróg',
        amountText: '',
        dishNames: ['Naleśniki z serem'],
        isCustom: false,
      },
    ]);
  });

  it('merges ingredients differing by case and whitespace and keeps first trimmed label', () => {
    const dishes: Dish[] = [
      {
        id: '1',
        name: 'Sos',
        ingredients: ['  Śmietana  18% ', 'Oliwa z oliwek'],
      },
      {
        id: '2',
        name: 'Zupa',
        ingredients: ['śmietana 18%', 'OLIWA   z   oliwek'],
      },
    ];

    expect(buildShoppingList(dishes, ['1', '2'])).toEqual([
      {
        key: 'śmietana 18%',
        label: 'Śmietana  18%',
        amountText: '',
        dishNames: ['Sos', 'Zupa'],
        isCustom: false,
      },
      {
        key: 'oliwa z oliwek',
        label: 'Oliwa z oliwek',
        amountText: '',
        dishNames: ['Sos', 'Zupa'],
        isCustom: false,
      },
    ]);
  });

  it('counts a dish only once when an ingredient repeats within the same dish', () => {
    const dishes: Dish[] = [
      {
        id: '1',
        name: 'Ciasto',
        ingredients: ['Mąka', 'mąka', '  MĄKA  ', 'jajka'],
      },
    ];

    expect(buildShoppingList(dishes, ['1'])).toEqual([
      {
        key: 'mąka',
        label: 'Mąka',
        amountText: '',
        dishNames: ['Ciasto'],
        isCustom: false,
      },
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '',
        dishNames: ['Ciasto'],
        isCustom: false,
      },
    ]);
  });

  it('skips empty ingredients, dishes without ingredients, and unknown dish ids', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Puste danie', ingredients: [] },
      { id: '2', name: 'Tosty', ingredients: ['', '   ', 'chleb', '\t'] },
    ];

    expect(buildShoppingList(dishes, ['1', '2', 'nieznane-id'])).toEqual([
      {
        key: 'chleb',
        label: 'chleb',
        amountText: '',
        dishNames: ['Tosty'],
        isCustom: false,
      },
    ]);
    expect(buildShoppingList(dishes, ['1'])).toEqual([]);
  });

  it('appends custom items after dish ingredients in insertion order', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
    ];

    expect(
      buildShoppingList(dishes, ['1'], ['papier toaletowy', '  Kawa  ', '']),
    ).toEqual([
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'papier toaletowy',
        label: 'papier toaletowy',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
      {
        key: 'kawa',
        label: 'Kawa',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
    ]);
  });

  it('returns only custom items when no dishes are selected', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka'] },
    ];

    expect(
      buildShoppingList(dishes, [], ['papier toaletowy', 'kawa', 'KAWA']),
    ).toEqual([
      {
        key: 'papier toaletowy',
        label: 'papier toaletowy',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
    ]);
  });

  it('merges custom item with matching dish ingredient in place keeping dish names and setting isCustom true', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Naleśniki', ingredients: ['mąka', 'mleko', 'jajka'] },
      { id: '2', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
    ];

    expect(
      buildShoppingList(dishes, ['1', '2'], ['  MLEKO  ', 'papier toaletowy']),
    ).toEqual([
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '',
        dishNames: ['Naleśniki'],
        isCustom: false,
      },
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '',
        dishNames: ['Naleśniki'],
        isCustom: true,
      },
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '',
        dishNames: ['Naleśniki', 'Jajecznica'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'papier toaletowy',
        label: 'papier toaletowy',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
    ]);
  });

  it('sums compatible quantities across selected dishes and uses name without quantity as label', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Naleśniki', ingredients: ['mąka 500 g', 'jajka 2'] },
      { id: '2', name: 'Ciasto', ingredients: ['mąka 0,75 kg', '3 jajka'] },
    ];

    expect(buildShoppingList(dishes, ['1', '2'])).toEqual([
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '1,25 kg',
        dishNames: ['Naleśniki', 'Ciasto'],
        isCustom: false,
      },
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '5 szt.',
        dishNames: ['Naleśniki', 'Ciasto'],
        isCustom: false,
      },
    ]);
  });

  it('joins incompatible units with " + " in order of first appearance', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Naleśniki', ingredients: ['mleko 250 ml'] },
      { id: '2', name: 'Koktajl', ingredients: ['mleko 1 szklanka'] },
    ];

    expect(buildShoppingList(dishes, ['1', '2'])).toEqual([
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '250 ml + 1 szklanka',
        dishNames: ['Naleśniki', 'Koktajl'],
        isCustom: false,
      },
    ]);
  });

  it('appends " + bez podanej ilości" when only some sources specify quantity', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Naleśniki', ingredients: ['mąka 500 g', 'mleko 250 ml'] },
      { id: '2', name: 'Sos', ingredients: ['Mąka', 'mleko 1 szklanka'] },
      { id: '3', name: 'Kawa', ingredients: ['mleko'] },
    ];

    expect(buildShoppingList(dishes, ['1', '2', '3'])).toEqual([
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '500 g + bez podanej ilości',
        dishNames: ['Naleśniki', 'Sos'],
        isCustom: false,
      },
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '250 ml + 1 szklanka + bez podanej ilości',
        dishNames: ['Naleśniki', 'Sos', 'Kawa'],
        isCustom: false,
      },
    ]);
  });

  it('sums repeated ingredients within the same dish while listing the dish once', () => {
    const dishes: Dish[] = [
      {
        id: '1',
        name: 'Ciasto z kruszonką',
        ingredients: ['mąka 300 g', 'mąka 150 g', 'masło 100 g', 'masło'],
      },
    ];

    expect(buildShoppingList(dishes, ['1'])).toEqual([
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '450 g',
        dishNames: ['Ciasto z kruszonką'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '100 g + bez podanej ilości',
        dishNames: ['Ciasto z kruszonką'],
        isCustom: false,
      },
    ]);
  });

  it('sums quantities from custom items both standalone and merged with dishes', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Naleśniki', ingredients: ['mleko 500 ml', 'jajka 2'] },
    ];

    expect(
      buildShoppingList(dishes, ['1'], ['mleko 1 l', 'jajka', 'kawa 250 g']),
    ).toEqual([
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '1,5 l',
        dishNames: ['Naleśniki'],
        isCustom: true,
      },
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '2 szt. + bez podanej ilości',
        dishNames: ['Naleśniki'],
        isCustom: true,
      },
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '250 g',
        dishNames: [],
        isCustom: true,
      },
    ]);
  });

  it('does not mutate input arrays', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka 3', 'masło'] },
    ];
    const selectedIds = ['1'];
    const custom = ['kawa 250 g'];
    const dishesSnapshot = structuredClone(dishes);
    const selectedSnapshot = [...selectedIds];
    const customSnapshot = [...custom];

    buildShoppingList(dishes, selectedIds, custom);

    expect(dishes).toEqual(dishesSnapshot);
    expect(selectedIds).toEqual(selectedSnapshot);
    expect(custom).toEqual(customSnapshot);
  });
});

describe('splitByPantry', () => {
  it('splits dish ingredients into toBuy and atHome preserving order', () => {
    const items: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '3 szt.',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '20 g',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'sól',
        label: 'sól',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'szczypiorek',
        label: 'szczypiorek',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];
    const keys = new Set(['jajka', 'sól']);

    const result = splitByPantry(items, keys);

    expect(result).toEqual({
      toBuy: [items[1], items[3]],
      atHome: [items[0], items[2]],
    });
  });

  it('always keeps custom items in toBuy even when their key is in pantry', () => {
    const items: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '3 szt.',
        dishNames: ['Jajecznica'],
        isCustom: true,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '250 g',
        dishNames: [],
        isCustom: true,
      },
    ];
    const keys = new Set(['jajka', 'masło', 'kawa']);

    const result = splitByPantry(items, keys);

    expect(result).toEqual({
      toBuy: [items[0], items[2]],
      atHome: [items[1]],
    });
  });

  it('handles empty pantry, all items at home, and empty items without mutating inputs', () => {
    const items: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];
    const itemsSnapshot = structuredClone(items);
    const emptyKeys = new Set<string>();
    const allKeys = new Set(['jajka', 'masło']);

    const withEmptyPantry = splitByPantry(items, emptyKeys);
    expect(withEmptyPantry).toEqual({ toBuy: items, atHome: [] });
    expect(withEmptyPantry.toBuy).not.toBe(items);

    expect(splitByPantry(items, allKeys)).toEqual({
      toBuy: [],
      atHome: items,
    });
    expect(splitByPantry([], allKeys)).toEqual({ toBuy: [], atHome: [] });

    expect(items).toEqual(itemsSnapshot);
    expect(allKeys).toEqual(new Set(['jajka', 'masło']));
  });

  it('allows addCustom to add an item that was moved to atHome when comparing against toBuy', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka 3', 'masło'] },
    ];
    const allItems = buildShoppingList(dishes, ['1'], []);
    const { toBuy } = splitByPantry(allItems, new Set(['jajka']));

    const added = addCustom([], 'jajka', toBuy);
    expect(added).toEqual({ custom: ['jajka'], added: 1 });

    if ('custom' in added) {
      const nextAll = buildShoppingList(dishes, ['1'], added.custom);
      const nextSplit = splitByPantry(nextAll, new Set(['jajka']));
      expect(nextSplit.toBuy.map((item) => item.key)).toEqual([
        'jajka',
        'masło',
      ]);
      expect(nextSplit.atHome).toEqual([]);
    }
  });
});

describe('addCustom', () => {
  it('adds single and comma-separated items (including decimal commas) without mutating inputs', () => {
    const initialCustom = ['kawa'];
    const items: ShoppingItem[] = [
      { key: 'kawa', label: 'kawa', amountText: '', dishNames: [], isCustom: true },
    ];

    const result = addCustom(
      initialCustom,
      'mleko 0,5 l, papier toaletowy',
      items,
    );

    expect(result).toEqual({
      custom: ['kawa', 'mleko 0,5 l', 'papier toaletowy'],
      added: 2,
    });
    expect(initialCustom).toEqual(['kawa']);
  });

  it('returns error for empty or whitespace/separator-only input', () => {
    expect(addCustom([], '', [])).toEqual({ error: 'Wpisz, co chcesz kupić.' });
    expect(addCustom([], '   ', [])).toEqual({ error: 'Wpisz, co chcesz kupić.' });
    expect(addCustom([], ', , \n ', [])).toEqual({
      error: 'Wpisz, co chcesz kupić.',
    });
  });

  it('deduplicates repeated entries within the entered text itself', () => {
    const result = addCustom([], 'kawa, Kawa 250 g,  KAWA  , herbata', []);

    expect(result).toEqual({
      custom: ['kawa', 'herbata'],
      added: 2,
    });
  });

  it('skips items already present as dish ingredients or custom items and adds only new ones', () => {
    const items: ShoppingItem[] = [
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '250 ml',
        dishNames: ['Naleśniki'],
        isCustom: false,
      },
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
    ];

    const result = addCustom(
      ['kawa'],
      'Mleko 1 l, papier toaletowy, KAWA',
      items,
    );

    expect(result).toEqual({
      custom: ['kawa', 'papier toaletowy'],
      added: 1,
    });
  });

  it('returns error when all entered items are already on the list', () => {
    const items: ShoppingItem[] = [
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '',
        dishNames: ['Naleśniki'],
        isCustom: false,
      },
      {
        key: 'śmietana',
        label: 'śmietana',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
    ];

    expect(addCustom(['śmietana'], 'MLEKO 1 l,  Śmietana ', items)).toEqual({
      error: 'To już jest na liście.',
    });
  });

  it('compares item.key without re-parsing it as a quantity', () => {
    const items: ShoppingItem[] = [
      {
        key: 'mąka 2',
        label: 'mąka 2',
        amountText: '500 g',
        dishNames: ['Chleb'],
        isCustom: false,
      },
    ];

    expect(addCustom([], 'mąka 500 g', items)).toEqual({
      custom: ['mąka 500 g'],
      added: 1,
    });
    expect(addCustom([], 'mąka 2 1 kg', items)).toEqual({
      error: 'To już jest na liście.',
    });
  });
});

describe('removeCustom', () => {
  it('removes matching custom item by key without mutating input', () => {
    const initial = ['papier toaletowy', '  Śmietana  18% ', 'mąka 500 g', 'kawa'];

    const removed = removeCustom(initial, 'śmietana 18%');
    expect(removed).toEqual(['papier toaletowy', 'mąka 500 g', 'kawa']);
    expect(initial).toEqual([
      'papier toaletowy',
      '  Śmietana  18% ',
      'mąka 500 g',
      'kawa',
    ]);

    expect(removeCustom(initial, 'mąka')).toEqual([
      'papier toaletowy',
      '  Śmietana  18% ',
      'kawa',
    ]);
  });

  it('does not re-parse the provided key as a quantity', () => {
    const initial = ['mąka 2 500 g', 'mąka 500 g'];

    expect(removeCustom(initial, 'mąka 2')).toEqual(['mąka 500 g']);
    expect(removeCustom(initial, 'mąka 500 g')).toEqual(initial);
  });

  it('returns a new array unchanged when key is absent', () => {
    const initial = ['kawa'];

    const result = removeCustom(initial, 'herbata');

    expect(result).toEqual(['kawa']);
    expect(result).not.toBe(initial);
  });
});

describe('toggleSelected', () => {
  it('adds an id when selected is true without duplicates or mutation', () => {
    const initial = ['1'];

    const added = toggleSelected(initial, '2', true);
    expect(added).toEqual(['1', '2']);
    expect(initial).toEqual(['1']);

    const alreadyPresent = toggleSelected(added, '2', true);
    expect(alreadyPresent).toEqual(['1', '2']);
    expect(alreadyPresent).not.toBe(added);
  });

  it('removes an id when selected is false without mutating input', () => {
    const initial = ['1', '2', '3'];

    const removed = toggleSelected(initial, '2', false);
    expect(removed).toEqual(['1', '3']);
    expect(initial).toEqual(['1', '2', '3']);

    const unchanged = toggleSelected(removed, '99', false);
    expect(unchanged).toEqual(['1', '3']);
    expect(unchanged).not.toBe(removed);
  });
});

describe('keepExisting', () => {
  it('keeps only ids that exist in dishes without mutating inputs', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka'] },
      { id: '3', name: 'Tosty', ingredients: ['chleb'] },
    ];
    const selectedIds = ['3', '2', '1', '3', 'missing'];

    const kept = keepExisting(selectedIds, dishes);

    expect(kept).toEqual(['3', '1']);
    expect(selectedIds).toEqual(['3', '2', '1', '3', 'missing']);
  });
});

describe('toggleBought', () => {
  it('adds a key when isBought is true without duplicates or mutation', () => {
    const initial = ['jajka', 'jajka'];

    const added = toggleBought(initial, 'masło', true);
    expect(added).toEqual(['jajka', 'masło']);
    expect(initial).toEqual(['jajka', 'jajka']);

    const alreadyPresent = toggleBought(added, 'masło', true);
    expect(alreadyPresent).toEqual(['jajka', 'masło']);
    expect(alreadyPresent).not.toBe(added);
  });

  it('removes a key when isBought is false without mutating input', () => {
    const initial = ['jajka', 'masło', 'mleko', 'masło'];

    const removed = toggleBought(initial, 'masło', false);
    expect(removed).toEqual(['jajka', 'mleko']);
    expect(initial).toEqual(['jajka', 'masło', 'mleko', 'masło']);

    const unchanged = toggleBought(removed, 'sól', false);
    expect(unchanged).toEqual(['jajka', 'mleko']);
    expect(unchanged).not.toBe(removed);
  });
});

describe('keepListed', () => {
  it('keeps only keys present in items (including custom items) without duplicates or mutation', () => {
    const items: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '3 szt.',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
    ];
    const bought = ['masło', 'mleko', 'kawa', 'jajka', 'masło', 'sól'];

    const kept = keepListed(bought, items);

    expect(kept).toEqual(['masło', 'kawa', 'jajka']);
    expect(bought).toEqual(['masło', 'mleko', 'kawa', 'jajka', 'masło', 'sól']);
  });

  it('compares keys directly without re-parsing quantities', () => {
    const items: ShoppingItem[] = [
      {
        key: 'mąka 2',
        label: 'mąka 2',
        amountText: '500 g',
        dishNames: ['Chleb'],
        isCustom: false,
      },
    ];

    expect(keepListed(['mąka 2', 'mąka'], items)).toEqual(['mąka 2']);
  });

  it('returns an empty array when items list is empty', () => {
    const bought = ['jajka', 'masło'];

    expect(keepListed(bought, [])).toEqual([]);
    expect(bought).toEqual(['jajka', 'masło']);
  });
});

describe('dropChangedBought', () => {
  it('removes bought mark when an item is on both lists with a different amountText', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Naleśniki', ingredients: ['mąka 500 g', 'mleko 500 ml'] },
      { id: '2', name: 'Ciasto', ingredients: ['mąka 250 g', 'cukier 100 g'] },
    ];
    const before = buildShoppingList(dishes, ['1']);
    const after = buildShoppingList(dishes, ['1', '2']);
    const bought = ['mąka', 'mleko'];

    expect(after.find((item) => item.key === 'mąka')?.amountText).toBe('750 g');
    expect(dropChangedBought(bought, before, after)).toEqual(['mleko']);
    expect(bought).toEqual(['mąka', 'mleko']);
  });

  it('keeps bought mark when an unspecified ingredient gains another unspecified source', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Naleśniki', ingredients: ['mąka', 'mleko'] },
      { id: '2', name: 'Sos', ingredients: ['mąka'] },
    ];
    const before = buildShoppingList(dishes, ['1']);
    const after = buildShoppingList(dishes, ['1', '2']);

    expect(dropChangedBought(['mąka', 'mleko'], before, after)).toEqual([
      'mąka',
      'mleko',
    ]);
  });

  it('removes bought mark when amountText changes between empty, quantified, mixed, or decreased', () => {
    const before: ShoppingItem[] = [
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '500 g',
        dishNames: ['Naleśniki'],
        isCustom: false,
      },
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '',
        dishNames: ['Naleśniki'],
        isCustom: false,
      },
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '5 szt.',
        dishNames: ['Naleśniki', 'Jajecznica'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '100 g',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];
    const after: ShoppingItem[] = [
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '500 g + bez podanej ilości',
        dishNames: ['Naleśniki', 'Sos'],
        isCustom: false,
      },
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '250 ml + bez podanej ilości',
        dishNames: ['Naleśniki', 'Koktajl'],
        isCustom: false,
      },
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '2 szt.',
        dishNames: ['Naleśniki'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '100 g',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    expect(
      dropChangedBought(['mąka', 'mleko', 'jajka', 'masło'], before, after),
    ).toEqual(['masło']);
  });

  it('keeps items that exist on only one list and leaves filtering removed items to keepListed', () => {
    const before: ShoppingItem[] = [
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '500 g',
        dishNames: ['Naleśniki'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '100 g',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];
    const after: ShoppingItem[] = [
      {
        key: 'mąka',
        label: 'mąka',
        amountText: '750 g',
        dishNames: ['Naleśniki', 'Ciasto'],
        isCustom: false,
      },
      {
        key: 'cukier',
        label: 'cukier',
        amountText: '100 g',
        dishNames: ['Ciasto'],
        isCustom: false,
      },
    ];

    const dropped = dropChangedBought(['mąka', 'masło', 'cukier'], before, after);
    expect(dropped).toEqual(['masło', 'cukier']);
    expect(keepListed(dropped, after)).toEqual(['cukier']);
  });

  it('does not mutate input arrays and returns a new array even when nothing changed', () => {
    const before: ShoppingItem[] = [
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '250 g',
        dishNames: [],
        isCustom: true,
      },
    ];
    const after: ShoppingItem[] = [
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '250 g',
        dishNames: [],
        isCustom: true,
      },
    ];
    const bought = ['kawa'];
    const beforeSnapshot = structuredClone(before);
    const afterSnapshot = structuredClone(after);

    const result = dropChangedBought(bought, before, after);

    expect(result).toEqual(['kawa']);
    expect(result).not.toBe(bought);
    expect(bought).toEqual(['kawa']);
    expect(before).toEqual(beforeSnapshot);
    expect(after).toEqual(afterSnapshot);
  });
});

describe('countToBuy', () => {
  const sampleItems: ShoppingItem[] = [
    {
      key: 'jajka',
      label: 'jajka',
      amountText: '3 szt.',
      dishNames: ['Jajecznica'],
      isCustom: false,
    },
    {
      key: 'masło',
      label: 'masło',
      amountText: '',
      dishNames: ['Jajecznica'],
      isCustom: false,
    },
    {
      key: 'kawa',
      label: 'kawa',
      amountText: '250 g',
      dishNames: [],
      isCustom: true,
    },
  ];

  it('returns 0 when toBuy list is empty', () => {
    expect(countToBuy([], [])).toBe(0);
    expect(countToBuy([], ['jajka'])).toBe(0);
  });

  it('counts all items when nothing is bought', () => {
    expect(countToBuy(sampleItems, [])).toBe(3);
  });

  it('excludes bought items and ignores keys absent from toBuy or duplicated in bought', () => {
    expect(countToBuy(sampleItems, ['jajka'])).toBe(2);
    expect(
      countToBuy(sampleItems, ['jajka', 'jajka', 'nieistniejący', 'kawa']),
    ).toBe(1);
    expect(countToBuy(sampleItems, ['jajka', 'masło', 'kawa'])).toBe(0);
  });

  it('does not mutate input arrays', () => {
    const itemsCopy = structuredClone(sampleItems);
    const bought = ['masło'];

    expect(countToBuy(itemsCopy, bought)).toBe(2);
    expect(itemsCopy).toEqual(sampleItems);
    expect(bought).toEqual(['masło']);
  });
});
