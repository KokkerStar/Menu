import { describe, expect, it } from 'vitest';
import { createDish, formatIngredients, parseIngredients, sampleDishes } from './dish';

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
