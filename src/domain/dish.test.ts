import { describe, expect, it } from 'vitest';
import { formatIngredients, sampleDishes } from './dish';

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
