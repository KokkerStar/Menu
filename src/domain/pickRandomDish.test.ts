import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import { pickRandomDish } from './pickRandomDish';

const dishes: Dish[] = [
  { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
  { id: '2', name: 'Zupa pomidorowa', ingredients: ['bulion', 'pomidory'] },
  { id: '3', name: 'Naleśniki', ingredients: ['mąka', 'mleko', 'jajka'] },
];

describe('pickRandomDish', () => {
  it('returns undefined for an empty list', () => {
    expect(pickRandomDish([])).toBeUndefined();
  });

  it('returns the first dish when random returns 0', () => {
    expect(pickRandomDish(dishes, () => 0)).toEqual(dishes[0]);
  });

  it('returns the last dish when random returns 0.999', () => {
    expect(pickRandomDish(dishes, () => 0.999)).toEqual(dishes[2]);
  });

  it('returns a middle dish for a mid-range random value', () => {
    expect(pickRandomDish(dishes, () => 0.5)).toEqual(dishes[1]);
  });
});
