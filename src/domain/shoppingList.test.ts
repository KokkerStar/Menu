import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import {
  buildShoppingList,
  ingredientKey,
  keepExisting,
  keepListed,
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
        dishNames: ['Jajecznica na maśle', 'Naleśniki z serem'],
      },
      {
        key: 'masło',
        label: 'masło',
        dishNames: ['Jajecznica na maśle'],
      },
      {
        key: 'szczypiorek',
        label: 'szczypiorek',
        dishNames: ['Jajecznica na maśle'],
      },
      {
        key: 'mąka',
        label: 'mąka',
        dishNames: ['Naleśniki z serem'],
      },
      {
        key: 'mleko',
        label: 'mleko',
        dishNames: ['Naleśniki z serem'],
      },
      {
        key: 'twaróg',
        label: 'twaróg',
        dishNames: ['Naleśniki z serem'],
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
        dishNames: ['Sos', 'Zupa'],
      },
      {
        key: 'oliwa z oliwek',
        label: 'Oliwa z oliwek',
        dishNames: ['Sos', 'Zupa'],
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
      { key: 'mąka', label: 'Mąka', dishNames: ['Ciasto'] },
      { key: 'jajka', label: 'jajka', dishNames: ['Ciasto'] },
    ]);
  });

  it('skips empty ingredients, dishes without ingredients, and unknown dish ids', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Puste danie', ingredients: [] },
      { id: '2', name: 'Tosty', ingredients: ['', '   ', 'chleb', '\t'] },
    ];

    expect(buildShoppingList(dishes, ['1', '2', 'nieznane-id'])).toEqual([
      { key: 'chleb', label: 'chleb', dishNames: ['Tosty'] },
    ]);
    expect(buildShoppingList(dishes, ['1'])).toEqual([]);
  });

  it('does not mutate input arrays', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
    ];
    const selectedIds = ['1'];
    const dishesSnapshot = structuredClone(dishes);
    const selectedSnapshot = [...selectedIds];

    buildShoppingList(dishes, selectedIds);

    expect(dishes).toEqual(dishesSnapshot);
    expect(selectedIds).toEqual(selectedSnapshot);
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
  it('keeps only keys present in items without duplicates or mutation', () => {
    const items: ShoppingItem[] = [
      { key: 'jajka', label: 'jajka', dishNames: ['Jajecznica'] },
      { key: 'masło', label: 'masło', dishNames: ['Jajecznica'] },
    ];
    const bought = ['masło', 'mleko', 'jajka', 'masło', 'sól'];

    const kept = keepListed(bought, items);

    expect(kept).toEqual(['masło', 'jajka']);
    expect(bought).toEqual(['masło', 'mleko', 'jajka', 'masło', 'sól']);
  });

  it('returns an empty array when items list is empty', () => {
    const bought = ['jajka', 'masło'];

    expect(keepListed(bought, [])).toEqual([]);
    expect(bought).toEqual(['jajka', 'masło']);
  });
});
