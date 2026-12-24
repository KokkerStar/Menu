import type { Dish } from './dish';
import {
  COUNT_UNITS,
  findProduct,
  formatDecimal,
  type CountUnit,
  type MacroField,
  type Product,
  type ProductBasis,
} from './product';
import { parseIngredient, type Quantity } from './quantity';
import { ingredientKey } from './shoppingList';

export type MissingReason = 'no-product' | 'no-amount' | 'no-conversion';

export type MissingIngredient = {
  name: string;
  reason: MissingReason;
  /** Przy `no-conversion`: jednostka z przepisu i jednostka produktu. */
  conversion?: { from: Quantity['unit']; to: ProductBasis };
};

export type DishNutrition = {
  kcal: number;
  protein: number | null;
  fat: number | null;
  carbs: number | null;
  countedIngredients: number;
  missing: MissingIngredient[];
};

export type NutritionText = {
  summary: string;
  missing: string | null;
};

const NO_DATA_TEXT = 'Brak danych kcal';
const MACROS: ReadonlyArray<{ field: MacroField; label: string }> = [
  { field: 'protein', label: 'białko' },
  { field: 'fat', label: 'tłuszcz' },
  { field: 'carbs', label: 'węglowodany' },
];

function isZeroProduct(product: Product): boolean {
  return (
    product.kcal === 0 && MACROS.every(({ field }) => !product[field])
  );
}

function amountInBasis(quantity: Quantity, product: Product): number | null {
  const { unit, value } = quantity;
  if (unit === product.basis) {
    return value;
  }
  if (unit === 'g' || unit === 'ml') {
    return null;
  }
  const perUnit = product.unitAmounts[unit];
  return perUnit === undefined ? null : value * perUnit;
}

export function calculateDishNutrition(
  dish: Dish,
  products: Product[],
): DishNutrition {
  const totals: Record<MacroField, number | null> = {
    protein: 0,
    fat: 0,
    carbs: 0,
  };
  const missingByKey = new Map<string, MissingIngredient>();
  let kcal = 0;
  let countedIngredients = 0;

  for (const ingredient of dish.ingredients) {
    const { name, quantity } = parseIngredient(ingredient);
    if (name.length === 0) {
      continue;
    }

    const addMissing = (missing: Omit<MissingIngredient, 'name'>): void => {
      const key = ingredientKey(ingredient);
      if (!missingByKey.has(key)) {
        missingByKey.set(key, { name, ...missing });
      }
    };

    const product = findProduct(products, ingredient);
    if (product === null) {
      addMissing({ reason: 'no-product' });
      continue;
    }
    if (isZeroProduct(product)) {
      countedIngredients += 1;
      continue;
    }
    if (quantity === null) {
      addMissing({ reason: 'no-amount' });
      continue;
    }

    const amount = amountInBasis(quantity, product);
    if (amount === null) {
      addMissing({
        reason: 'no-conversion',
        conversion: { from: quantity.unit, to: product.basis },
      });
      continue;
    }

    countedIngredients += 1;
    kcal += (product.kcal * amount) / 100;
    for (const { field } of MACROS) {
      const total = totals[field];
      const per100 = product[field];
      totals[field] =
        total === null || per100 === undefined
          ? null
          : total + (per100 * amount) / 100;
    }
  }

  const missing = Array.from(missingByKey.values());
  const isComplete = missing.length === 0;
  return {
    kcal,
    protein: isComplete ? totals.protein : null,
    fat: isComplete ? totals.fat : null,
    carbs: isComplete ? totals.carbs : null,
    countedIngredients,
    missing,
  };
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  // toPrecision usuwa błąd zapisu ułamków, np. 1,4999999999999998 zamiast 1,5
  return Math.round(Number((value * factor).toPrecision(12))) / factor;
}

function missingText({ name, reason, conversion }: MissingIngredient): string {
  if (reason === 'no-product') {
    return `${name} (nie ma w słowniku)`;
  }
  if (reason === 'no-amount' || conversion === undefined) {
    return `${name} (brak ilości)`;
  }

  const { from, to } = conversion;
  if (from === 'g' || from === 'ml') {
    return `${name} (podaj ilość w ${to})`;
  }
  const label = unitLabel(from);
  return to === 'g'
    ? `${name} (ile waży ${label}?)`
    : `${name} (ile ml ma ${label}?)`;
}

function unitLabel(unit: CountUnit): string {
  return COUNT_UNITS.find((item) => item.unit === unit)?.label ?? unit;
}

/** Zwraca null, gdy na karcie nie ma być linii z kaloriami. */
export function describeDishNutrition(
  dish: Dish,
  products: Product[],
): NutritionText | null {
  if (products.length === 0) {
    return null;
  }

  const nutrition = calculateDishNutrition(dish, products);
  const { countedIngredients, missing } = nutrition;
  if (countedIngredients === 0 && missing.length === 0) {
    return null;
  }

  const { servings } = dish;
  const kcal = roundTo(nutrition.kcal, 0);
  const describeKcal = (prefix: string): string => {
    const total = `${prefix}${formatDecimal(kcal)} kcal`;
    if (servings === undefined) {
      return `Całe danie: ${total}`;
    }
    const perServing = formatDecimal(roundTo(nutrition.kcal / servings, 0));
    return `Porcja: ${prefix}${perServing} kcal (całe danie: ${total}, porcje: ${servings})`;
  };

  if (missing.length > 0) {
    // „Co najmniej 0 kcal” nic nie mówi, np. gdy policzona jest tylko sól
    if (kcal === 0) {
      return { summary: NO_DATA_TEXT, missing: null };
    }
    return {
      summary: describeKcal('co najmniej '),
      missing: `${NO_DATA_TEXT}: ${missing.map(missingText).join(', ')}`,
    };
  }

  const parts = [describeKcal('')];
  for (const { field, label } of MACROS) {
    const value = nutrition[field];
    if (value !== null) {
      parts.push(`${label} ${formatDecimal(roundTo(value / (servings ?? 1), 1))} g`);
    }
  }
  return { summary: parts.join(' · '), missing: null };
}
