import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import { filterDishes } from './filterDishes';

const sampleList: Dish[] = [
  {
    id: '1',
    name: 'Jajecznica na maśle',
    ingredients: ['jajka', 'masło', 'szczypiorek'],
  },
  {
    id: '2',
    name: 'Żurek śląski',
    ingredients: ['zakwas żytni', 'biała kiełbasa', 'jajka', 'czosnek'],
  },
  {
    id: '3',
    name: 'Zupa pomidorowa',
    ingredients: ['bulion', 'passata pomidorowa', 'ryż'],
  },
  {
    id: '4',
    name: 'Łosoś z piekarnika',
    ingredients: ['łosoś', 'cytryna', 'koperek'],
  },
];

describe('filterDishes', () => {
  it('returns all dishes in original order when query is empty or whitespace', () => {
    expect(filterDishes(sampleList, '')).toEqual(sampleList);
    expect(filterDishes(sampleList, '   \t\n  ')).toEqual(sampleList);
  });

  it('matches dishes by name fragment', () => {
    const result = filterDishes(sampleList, 'pomidor');
    expect(result.map((dish) => dish.id)).toEqual(['3']);
  });

  it('matches dishes by ingredient fragment', () => {
    const result = filterDishes(sampleList, 'koperek');
    expect(result.map((dish) => dish.id)).toEqual(['4']);
  });

  it('matches by either name or ingredient and preserves dish order', () => {
    const result = filterDishes(sampleList, 'jajk');
    expect(result.map((dish) => dish.id)).toEqual(['1', '2']);
  });

  it('ignores case and handles Polish diacritics', () => {
    const dishes: Dish[] = [
      { id: '1', name: 'żurek domowy', ingredients: ['zakwas'] },
      { id: '2', name: 'Pierogi z ćwikłą', ingredients: ['mąka', 'ćwikła'] },
      { id: '3', name: 'Spaghetti', ingredients: ['makaron', 'pomidory'] },
    ];

    expect(filterDishes(dishes, 'ŻUR').map((dish) => dish.id)).toEqual(['1']);
    expect(filterDishes(dishes, '  ĆWIKŁ  ').map((dish) => dish.id)).toEqual(['2']);
  });

  it('returns an empty array when no dish matches', () => {
    expect(filterDishes(sampleList, 'czekolada')).toEqual([]);
  });
});
