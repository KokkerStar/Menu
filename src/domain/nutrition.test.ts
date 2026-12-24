import { describe, expect, it } from 'vitest';
import type { Dish } from './dish';
import {
  calculateDishNutrition,
  describeDayNutrition,
  describeDishNutrition,
} from './nutrition';
import type { Product } from './product';

function makeProduct(name: string, overrides: Partial<Product> = {}): Product {
  return {
    id: name,
    name,
    ingredientNames: [],
    basis: 'g',
    kcal: 100,
    unitAmounts: {},
    ...overrides,
  };
}

function makeDish(...ingredients: string[]): Dish {
  return { id: 'd', name: 'Danie', ingredients };
}

const pasta = makeProduct('Makaron Lidl', {
  ingredientNames: ['makaron'],
  kcal: 350,
  protein: 12,
  fat: 1.5,
  carbs: 70,
  unitAmounts: { opak: 500 },
});
const eggs = makeProduct('jajka', {
  kcal: 140,
  protein: 12.5,
  fat: 10,
  carbs: 1,
  unitAmounts: { szt: 60 },
});
const oil = makeProduct('oliwa', { kcal: 884, fat: 100 });
const salt = makeProduct('sól', { kcal: 0 });
const milk = makeProduct('mleko', { basis: 'ml', kcal: 50 });
const products = [pasta, eggs, oil, salt, milk];

function kcalOf(...ingredients: string[]): number {
  return calculateDishNutrition(makeDish(...ingredients), products).kcal;
}

function missingOf(...ingredients: string[]) {
  return calculateDishNutrition(makeDish(...ingredients), products).missing;
}

function describeText(...ingredients: string[]) {
  return describeDishNutrition(makeDish(...ingredients), products);
}

function missingTexts(...ingredients: string[]) {
  return describeText(...ingredients)?.missing.map(({ text }) => text);
}

describe('calculateDishNutrition', () => {
  it('counts amounts in the product unit, including kg and l', () => {
    expect(kcalOf('makaron 0,5 kg')).toBe(1750);
    expect(kcalOf('200 g makaron')).toBe(700);
    expect(kcalOf('mleko 1,5 l')).toBe(750);
  });

  it('uses the conversion of the product for pieces and packages', () => {
    expect(kcalOf('jajka 3')).toBeCloseTo(252);
    expect(kcalOf('makaron 1 opak.')).toBe(kcalOf('makaron 500 g'));
  });

  it('reports why an ingredient was not counted and still sums the rest', () => {
    const result = calculateDishNutrition(
      makeDish(
        'makaron 100 g',
        'masło 20 g',
        'oliwa',
        'makaron 2 szklanki',
        'oliwa 30 ml',
        'jajka 1 opak.',
      ),
      products,
    );

    expect(result).toEqual({
      kcal: 350,
      protein: null,
      fat: null,
      carbs: null,
      countedIngredients: 1,
      missing: [
        { name: 'masło', reason: 'no-product' },
        { name: 'oliwa', reason: 'no-amount' },
        {
          name: 'makaron',
          reason: 'no-conversion',
          conversion: { from: 'szklanka', to: 'g', productId: 'Makaron Lidl' },
        },
        {
          name: 'jajka',
          reason: 'no-conversion',
          conversion: { from: 'opak', to: 'g', productId: 'jajka' },
        },
      ],
    });
  });

  it('never converts between g and ml', () => {
    expect(missingOf('oliwa 30 ml')).toEqual([
      {
        name: 'oliwa',
        reason: 'no-conversion',
        conversion: { from: 'ml', to: 'g', productId: 'oliwa' },
      },
    ]);
    expect(missingOf('mleko 100 g')[0].reason).toBe('no-conversion');
  });

  it('counts a zero product as zero without amount or conversion', () => {
    const result = calculateDishNutrition(
      makeDish('makaron 100 g', 'sól', 'sól 1 łyżeczka'),
      products,
    );

    expect(result).toMatchObject({
      kcal: 350,
      protein: 12,
      fat: 1.5,
      carbs: 70,
      countedIngredients: 3,
      missing: [],
    });
  });

  it('does not treat a product with 0 kcal and some macros as zero', () => {
    const sweetener = makeProduct('erytrytol', { kcal: 0, carbs: 100 });

    expect(
      calculateDishNutrition(makeDish('erytrytol'), [sweetener]).missing,
    ).toEqual([{ name: 'erytrytol', reason: 'no-amount' }]);
  });

  it('counts a repeated ingredient twice but lists it once when missing', () => {
    expect(kcalOf('makaron 100 g', 'Makaron 100 g')).toBe(700);
    expect(missingOf('masło 10 g', 'Masło')).toEqual([
      { name: 'masło', reason: 'no-product' },
    ]);
  });

  it('gives a macro only when every ingredient has it', () => {
    const result = calculateDishNutrition(
      makeDish('makaron 100 g', 'oliwa 10 g'),
      products,
    );

    expect(result.missing).toEqual([]);
    expect(result.protein).toBeNull();
    expect(result.fat).toBeCloseTo(11.5);
    expect(result.carbs).toBeNull();
  });
});

describe('describeDishNutrition', () => {
  it('describes a complete dish and skips unknown macros', () => {
    expect(describeText('makaron 100 g', 'jajka 1', 'sól')).toEqual({
      summary:
        'Całe danie: 434 kcal · białko 19,5 g · tłuszcz 7,5 g · węglowodany 70,6 g',
      missing: [],
    });
    expect(describeText('makaron 100 g', 'oliwa 10 g')?.summary).toBe(
      'Całe danie: 438 kcal · tłuszcz 11,5 g',
    );
  });

  it('marks an incomplete sum and says what is missing', () => {
    const ingredients = [
      'makaron 1 kg',
      'masło',
      'jajka 1 opak.',
      'oliwa',
      'mleko 1 szklanka',
    ];
    expect(describeText(...ingredients)?.summary).toBe(
      'Całe danie: co najmniej 3500 kcal',
    );
    expect(missingTexts(...ingredients)).toEqual([
      'masło (nie ma w słowniku)',
      'jajka (ile waży 1 opak.?)',
      'oliwa (brak ilości)',
      'mleko (ile ml ma 1 szklanka?)',
    ]);
    expect(missingTexts('makaron 100 g', 'oliwa 30 ml')).toEqual([
      'oliwa (podaj ilość w g)',
    ]);
  });

  it('gives an action only when the dictionary can be completed', () => {
    const items = describeText(
      'Masło 20 g',
      'jajka 1 opak.',
      'oliwa',
      'mleko 100 g',
    )?.missing;

    expect(items?.map(({ action }) => action)).toEqual([
      { kind: 'add-product', name: 'Masło' },
      { kind: 'add-conversion', productId: 'jajka', unit: 'opak' },
      null,
      null,
    ]);
    expect(items?.map(({ actionLabel }) => actionLabel)).toEqual([
      'Dodaj do słownika: Masło',
      'Uzupełnij przelicznik: jajka, 1 opak.',
      null,
      null,
    ]);
  });

  it('gives only the missing list when nothing useful was counted', () => {
    expect(describeText('masło', 'sól')?.summary).toBeNull();
    expect(missingTexts('masło', 'sól')).toEqual(['masło (nie ma w słowniku)']);
  });

  it('shows 0 kcal for a complete dish without calories', () => {
    expect(describeText('sól')?.summary).toBe(
      'Całe danie: 0 kcal · białko 0 g · tłuszcz 0 g · węglowodany 0 g',
    );
  });

  it('returns null for an empty dish or an empty dictionary', () => {
    expect(describeText()).toBeNull();
    expect(describeDishNutrition(makeDish('makaron 1 kg'), [])).toBeNull();
  });

  it('becomes incomplete when a product is removed', () => {
    const dish = makeDish('makaron 100 g', 'jajka 1');

    expect(describeDishNutrition(dish, [pasta])?.summary).toBe(
      'Całe danie: co najmniej 350 kcal',
    );
  });

  it('rounds the sum, not each ingredient', () => {
    const small = ['a', 'b', 'c'].map((name) => makeProduct(name, { kcal: 4 }));

    expect(
      describeDishNutrition(makeDish('a 10 g', 'b 10 g', 'c 10 g'), small)
        ?.summary,
    ).toBe('Całe danie: 1 kcal');
  });

  it('starts with one serving when servings are given', () => {
    const dish = { ...makeDish('makaron 200 g', 'jajka 2'), servings: 4 };

    expect(describeDishNutrition(dish, products)).toEqual({
      summary:
        'Porcja: 217 kcal (całe danie: 868 kcal, porcje: 4) · białko 9,8 g · tłuszcz 3,8 g · węglowodany 35,3 g',
      missing: [],
    });
  });

  it('divides the exact total and keeps an incomplete sum marked', () => {
    const thousand = makeProduct('x', { kcal: 100 });
    const dish = { ...makeDish('x 1 kg'), servings: 3 };

    expect(describeDishNutrition(dish, [thousand])?.summary).toBe(
      'Porcja: 333 kcal (całe danie: 1000 kcal, porcje: 3)',
    );
    dish.ingredients.push('masło');
    expect(describeDishNutrition(dish, [thousand])?.summary).toBe(
      'Porcja: co najmniej 333 kcal (całe danie: co najmniej 1000 kcal, porcje: 3)',
    );
  });
});

describe('describeDayNutrition', () => {
  const flour = makeProduct('mąka');
  const dish = (
    name: string,
    ingredients: string[],
    servings?: number,
  ): Dish => ({
    id: name,
    name,
    ingredients,
    ...(servings === undefined ? {} : { servings }),
  });
  const describeDay = (...dishes: Dish[]) =>
    describeDayNutrition(dishes, [flour]);

  it('adds one serving of every dish and rounds only the sum', () => {
    const bread = dish('Chleb', ['mąka 100 g'], 3);
    expect(describeDay(bread, bread, dish('Ciasto', ['mąka 500 g'], 2))).toEqual({
      summary: 'Razem: 317 kcal',
      missing: null,
    });
  });

  it('leaves out a dish without servings and lists every gap once', () => {
    const soup = dish('Zupa', ['mąka 500 g']);
    expect(
      describeDay(
        soup,
        soup,
        dish('Tosty', ['mąka 200 g', 'ser'], 2),
        dish('Kanapka', [], 1),
      ),
    ).toEqual({
      summary: 'Razem: co najmniej 100 kcal',
      missing:
        'Brak danych kcal: Zupa (podaj liczbę porcji), Tosty (uzupełnij kalorie), Kanapka (dodaj składniki)',
    });
  });

  it('gives only the gaps when nothing was counted', () => {
    expect(describeDay(dish('Tosty', ['ser'], 2))).toEqual({
      summary: null,
      missing: 'Brak danych kcal: Tosty (uzupełnij kalorie)',
    });
  });

  it('gives nothing for an empty day or an empty dictionary', () => {
    expect(describeDay()).toBeNull();
    expect(
      describeDayNutrition([dish('Chleb', ['mąka 100 g'], 1)], []),
    ).toBeNull();
  });
});
