import { describe, expect, it } from 'vitest';
import {
  createDish,
  formatIngredients,
  ingredientsToText,
  isDish,
  parseIngredients,
  removeDish,
  sampleDishes,
  updateDish,
  type Dish,
} from './dish';

describe('formatIngredients', () => {
  it('joins ingredients with a comma and a space', () => {
    expect(formatIngredients(['jajka', 'masło', 'szczypiorek'])).toBe(
      'jajka, masło, szczypiorek',
    );
  });

  it('returns single ingredient without a comma', () => {
    expect(formatIngredients(['makaron'])).toBe('makaron');
  });

  it('returns empty string for an empty list', () => {
    expect(formatIngredients([])).toBe('');
  });
});

describe('sampleDishes', () => {
  it('returns 3 to 4 sample dishes with non-empty names and unique ids', () => {
    const dishes = sampleDishes();

    expect(dishes.length).toBeGreaterThanOrEqual(3);
    expect(dishes.length).toBeLessThanOrEqual(4);

    const ids = new Set<string>();
    for (const dish of dishes) {
      expect(dish.id.trim().length).toBeGreaterThan(0);
      expect(dish.name.trim().length).toBeGreaterThan(0);
      expect(dish.ingredients.length).toBeGreaterThan(0);
      ids.add(dish.id);
    }

    expect(ids.size).toBe(dishes.length);
  });

  it('returns fresh copies on each call', () => {
    const first = sampleDishes();
    first[0].ingredients.push('dodatek');

    const second = sampleDishes();
    expect(second[0].ingredients).not.toContain('dodatek');
  });
});

describe('parseIngredients', () => {
  it('splits by commas, trims whitespace, and omits empty items', () => {
    expect(parseIngredients(' jajka, , masło ,sól')).toEqual(['jajka', 'masło', 'sól']);
  });

  it('splits by newlines and mixed commas with newlines', () => {
    expect(parseIngredients('jajka\nmasło\r\nsól, pieprz\n\n szczypiorek ')).toEqual([
      'jajka',
      'masło',
      'sól',
      'pieprz',
      'szczypiorek',
    ]);
  });

  it('returns an empty array for empty or whitespace-only input', () => {
    expect(parseIngredients('')).toEqual([]);
    expect(parseIngredients('   , , \n\t  ')).toEqual([]);
  });

  it('preserves spaces inside multi-word ingredient names', () => {
    expect(parseIngredients(' mięso mielone , pomidory krojone ')).toEqual([
      'mięso mielone',
      'pomidory krojone',
    ]);
  });

  it('keeps commas directly between digits as part of decimal numbers', () => {
    expect(parseIngredients('mleko 0,5 l, jajka 3')).toEqual([
      'mleko 0,5 l',
      'jajka 3',
    ]);
    expect(parseIngredients('mąka 0,75 kg, cukier 1,5 łyżki, sól')).toEqual([
      'mąka 0,75 kg',
      'cukier 1,5 łyżki',
      'sól',
    ]);
  });

  it('still splits on commas when not directly between digits', () => {
    expect(parseIngredients('jajka 3, mleko 0,5 l')).toEqual([
      'jajka 3',
      'mleko 0,5 l',
    ]);
    expect(parseIngredients('jajka 3,mleko 0,5 l')).toEqual([
      'jajka 3',
      'mleko 0,5 l',
    ]);
    expect(parseIngredients('mleko 0, 5 l')).toEqual(['mleko 0', '5 l']);
    expect(parseIngredients(',5, 3,')).toEqual(['5', '3']);
  });

  it('round-trips ingredients with decimal commas through ingredientsToText', () => {
    const ingredients = ['mleko 0,5 l', 'mąka 0,75 kg', 'jajka 3'];
    expect(parseIngredients(ingredientsToText(ingredients))).toEqual(ingredients);
  });
});

describe('createDish', () => {
  it('creates a dish with trimmed name, parsed ingredients, and provided id', () => {
    const result = createDish('  Omlet  ', ' jajka, , masło ,sól', 'dish-1');

    expect(result).toEqual({
      id: 'dish-1',
      name: 'Omlet',
      ingredients: ['jajka', 'masło', 'sól'],
    });
  });

  it('allows empty ingredients', () => {
    const result = createDish('Herbata', '   ', 'dish-2');

    expect(result).toEqual({
      id: 'dish-2',
      name: 'Herbata',
      ingredients: [],
    });
  });

  it('returns an error when the name is empty or whitespace-only', () => {
    expect(createDish('', 'jajka, masło', 'dish-3')).toEqual({
      error: 'Podaj nazwę dania.',
    });
    expect(createDish('   \t\n ', 'jajka', 'dish-4')).toEqual({
      error: 'Podaj nazwę dania.',
    });
  });
});

describe('ingredientsToText', () => {
  it('joins ingredients with a comma and a space', () => {
    expect(ingredientsToText(['jajka', 'masło', 'szczypiorek'])).toBe(
      'jajka, masło, szczypiorek',
    );
  });

  it('returns single ingredient without a comma', () => {
    expect(ingredientsToText(['makaron'])).toBe('makaron');
  });

  it('returns empty string for an empty list', () => {
    expect(ingredientsToText([])).toBe('');
  });
});

describe('updateDish', () => {
  it('updates the matching dish, preserving id and order without mutating input', () => {
    const original: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: '2', name: 'Zupa', ingredients: ['bulion'] },
      { id: '3', name: 'Tosty', ingredients: ['chleb', 'ser'] },
    ];
    const snapshot = structuredClone(original);

    const result = updateDish(original, '2', '  Zupa pomidorowa  ', ' bulion, pomidory , ryż ');

    expect(result).toEqual([
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: '2', name: 'Zupa pomidorowa', ingredients: ['bulion', 'pomidory', 'ryż'] },
      { id: '3', name: 'Tosty', ingredients: ['chleb', 'ser'] },
    ]);
    expect(result).not.toBe(original);
    expect(original).toEqual(snapshot);
  });

  it('returns an error when the updated name is empty or whitespace-only', () => {
    const original: Dish[] = [{ id: '1', name: 'Jajecznica', ingredients: ['jajka'] }];

    expect(updateDish(original, '1', '', 'jajka, masło')).toEqual({
      error: 'Podaj nazwę dania.',
    });
    expect(updateDish(original, '1', '   \n\t ', 'jajka')).toEqual({
      error: 'Podaj nazwę dania.',
    });
    expect(original).toEqual([{ id: '1', name: 'Jajecznica', ingredients: ['jajka'] }]);
  });

  it('returns an unchanged new list when id is unknown', () => {
    const original: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka'] },
      { id: '2', name: 'Tosty', ingredients: ['chleb'] },
    ];

    const result = updateDish(original, 'unknown', 'Omlet', 'jajka, mleko');

    expect(result).toEqual(original);
    expect(result).not.toBe(original);
  });
});

describe('removeDish', () => {
  it('removes the matching dish and preserves order without mutating input', () => {
    const original: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka'] },
      { id: '2', name: 'Zupa', ingredients: ['bulion'] },
      { id: '3', name: 'Tosty', ingredients: ['chleb'] },
    ];
    const snapshot = structuredClone(original);

    const result = removeDish(original, '2');

    expect(result).toEqual([
      { id: '1', name: 'Jajecznica', ingredients: ['jajka'] },
      { id: '3', name: 'Tosty', ingredients: ['chleb'] },
    ]);
    expect(result).not.toBe(original);
    expect(original).toEqual(snapshot);
  });

  it('returns an unchanged new list when id is unknown', () => {
    const original: Dish[] = [{ id: '1', name: 'Jajecznica', ingredients: ['jajka'] }];

    const result = removeDish(original, 'unknown');

    expect(result).toEqual(original);
    expect(result).not.toBe(original);
  });
});

describe('isDish', () => {
  it('returns true for a valid dish object', () => {
    expect(isDish({ id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] })).toBe(true);
    expect(isDish({ id: '2', name: 'Herbata', ingredients: [] })).toBe(true);
  });

  it('returns false for non-objects, null, and arrays', () => {
    expect(isDish(null)).toBe(false);
    expect(isDish(undefined)).toBe(false);
    expect(isDish('dish')).toBe(false);
    expect(isDish(42)).toBe(false);
    expect(isDish([])).toBe(false);
  });

  it('returns false when required fields are missing or have wrong types', () => {
    expect(isDish({ name: 'Bez id', ingredients: [] })).toBe(false);
    expect(isDish({ id: 123, name: 'Złe id', ingredients: ['sól'] })).toBe(false);
    expect(isDish({ id: '1', ingredients: ['sól'] })).toBe(false);
    expect(isDish({ id: '1', name: 123, ingredients: ['sól'] })).toBe(false);
    expect(isDish({ id: '1', name: 'Bez składników' })).toBe(false);
    expect(isDish({ id: '1', name: 'Złe składniki', ingredients: 'sól' })).toBe(false);
    expect(isDish({ id: '1', name: 'Zły składnik', ingredients: ['sól', 42] })).toBe(false);
  });
});
