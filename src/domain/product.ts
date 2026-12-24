import { parseIngredients } from './dish';
import { parseIngredient, type Unit } from './quantity';
import { ingredientKey } from './shoppingList';

export type CountUnit = Exclude<Unit, 'g' | 'ml'>;
export type ProductBasis = 'g' | 'ml';

export type Product = {
  id: string;
  name: string;
  ingredientNames: string[];
  basis: ProductBasis;
  kcal: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  unitAmounts: Partial<Record<CountUnit, number>>;
  store?: string;
};

export type MacroField = 'protein' | 'fat' | 'carbs';

export type ProductInput = {
  name: string;
  ingredientNames: string;
  basis: ProductBasis;
  kcal: string;
  protein: string;
  fat: string;
  carbs: string;
  unitAmounts: Record<CountUnit, string>;
  store: string;
};

export type ProductField =
  | 'name'
  | 'ingredientNames'
  | 'kcal'
  | MacroField
  | CountUnit;

export type ProductErrors = Partial<Record<ProductField, string>>;

export const COUNT_UNITS: ReadonlyArray<{ unit: CountUnit; label: string }> = [
  { unit: 'szt', label: '1 szt.' },
  { unit: 'opak', label: '1 opak.' },
  { unit: 'puszka', label: '1 puszka' },
  { unit: 'szklanka', label: '1 szklanka' },
  { unit: 'lyzka', label: '1 łyżka' },
  { unit: 'lyzeczka', label: '1 łyżeczka' },
  { unit: 'zabek', label: '1 ząbek' },
];

const MACRO_FIELDS: readonly MacroField[] = ['protein', 'fat', 'carbs'];
const DEFAULT_STORES: readonly string[] = ['Lidl', 'Biedronka', 'Kaufland'];
const MAX_KCAL = 900;
const MAX_MACRO: Record<ProductBasis, number> = { g: 100, ml: 150 };

const EMPTY_NAME_ERROR = 'Podaj nazwę produktu.';
const NAME_WITH_AMOUNT_ERROR =
  'Wpisz nazwę bez ilości. Wagę opakowania podaj w przelicznikach.';
const INGREDIENT_WITH_AMOUNT_ERROR = 'Wpisz nazwy bez ilości, np. makaron.';
const KCAL_ERROR = `Podaj kalorie od 0 do ${MAX_KCAL}, np. 350.`;
const UNIT_AMOUNT_ERROR = 'Podaj liczbę większą od 0 albo zostaw puste.';

function cleanText(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

function hasAmount(name: string): boolean {
  return parseIngredient(name).quantity !== null;
}

function isInRange(value: number, max: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= max;
}

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function parseDecimal(text: string): number {
  const trimmed = text.trim();
  return /^\d+(?:[.,]\d+)?$/.test(trimmed)
    ? Number(trimmed.replace(',', '.'))
    : Number.NaN;
}

function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names) {
    const name = cleanText(raw);
    const key = ingredientKey(name);
    if (key.length === 0 || seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(name);
  }
  return result;
}

function productKeys(product: Product): string[] {
  return [product.name, ...product.ingredientNames].map(ingredientKey);
}

function nameConflict(
  name: string,
  products: Product[],
  ownId: string,
): string | null {
  const key = ingredientKey(name);
  const owner = products.find(
    (product) => product.id !== ownId && productKeys(product).includes(key),
  );
  return owner
    ? `Nazwa „${name}” jest już przy produkcie „${owner.name}”.`
    : null;
}

export function createProduct(
  input: ProductInput,
  id: string,
  products: Product[],
): { product: Product } | { errors: ProductErrors } {
  const errors: ProductErrors = {};

  const name = cleanText(input.name);
  if (name.length === 0) {
    errors.name = EMPTY_NAME_ERROR;
  } else if (hasAmount(name)) {
    errors.name = NAME_WITH_AMOUNT_ERROR;
  } else {
    const conflict = nameConflict(name, products, id);
    if (conflict !== null) {
      errors.name = conflict;
    }
  }

  const ingredientNames = uniqueNames(parseIngredients(input.ingredientNames));
  if (ingredientNames.some(hasAmount)) {
    errors.ingredientNames = INGREDIENT_WITH_AMOUNT_ERROR;
  } else {
    for (const ingredientName of ingredientNames) {
      const conflict = nameConflict(ingredientName, products, id);
      if (conflict !== null) {
        errors.ingredientNames = conflict;
        break;
      }
    }
  }

  const kcal = parseDecimal(input.kcal);
  if (!isInRange(kcal, MAX_KCAL)) {
    errors.kcal = KCAL_ERROR;
  }

  const product: Product = {
    id,
    name,
    ingredientNames,
    basis: input.basis,
    kcal,
    unitAmounts: {},
  };

  const maxMacro = MAX_MACRO[input.basis];
  for (const field of MACRO_FIELDS) {
    if (input[field].trim().length === 0) {
      continue;
    }
    const value = parseDecimal(input[field]);
    if (isInRange(value, maxMacro)) {
      product[field] = value;
    } else {
      errors[field] = `Podaj liczbę od 0 do ${maxMacro} albo zostaw puste.`;
    }
  }

  for (const { unit } of COUNT_UNITS) {
    if (input.unitAmounts[unit].trim().length === 0) {
      continue;
    }
    const value = parseDecimal(input.unitAmounts[unit]);
    if (isPositive(value)) {
      product.unitAmounts[unit] = value;
    } else {
      errors[unit] = UNIT_AMOUNT_ERROR;
    }
  }

  const store = cleanText(input.store);
  if (store.length > 0) {
    product.store = store;
  }

  return Object.keys(errors).length > 0 ? { errors } : { product };
}

export function saveProduct(products: Product[], product: Product): Product[] {
  return products.some(({ id }) => id === product.id)
    ? products.map((current) => (current.id === product.id ? product : current))
    : [...products, product];
}

export function removeProduct(products: Product[], id: string): Product[] {
  return products.filter((product) => product.id !== id);
}

export function findProduct(
  products: Product[],
  ingredient: string,
): Product | null {
  const key = ingredientKey(ingredient);
  if (key.length === 0) {
    return null;
  }
  return products.find((product) => productKeys(product).includes(key)) ?? null;
}

export function searchProducts(products: Product[], query: string): Product[] {
  const normalizedQuery = cleanText(query).toLocaleLowerCase('pl');
  return products
    .filter((product) =>
      [product.name, ...product.ingredientNames, product.store ?? ''].some(
        (text) => text.toLocaleLowerCase('pl').includes(normalizedQuery),
      ),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'pl'));
}

export function knownStores(products: Product[]): string[] {
  return uniqueNames([
    ...DEFAULT_STORES,
    ...products.map((product) => product.store ?? ''),
  ]);
}

export function formatDecimal(value: number): string {
  return value.toLocaleString('pl', {
    maximumFractionDigits: 20,
    useGrouping: false,
  });
}

function parseStoredProduct(value: unknown): Product | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  const { id, name, ingredientNames, basis, kcal, unitAmounts, store, ...rest } =
    value as Record<string, unknown>;
  if (
    typeof id !== 'string' ||
    id.length === 0 ||
    typeof name !== 'string' ||
    cleanText(name).length === 0 ||
    hasAmount(name) ||
    !Array.isArray(ingredientNames) ||
    !ingredientNames.every(
      (item): item is string => typeof item === 'string' && !hasAmount(item),
    ) ||
    (basis !== 'g' && basis !== 'ml') ||
    typeof kcal !== 'number' ||
    !isInRange(kcal, MAX_KCAL) ||
    typeof unitAmounts !== 'object' ||
    unitAmounts === null ||
    Array.isArray(unitAmounts) ||
    (store !== undefined && typeof store !== 'string')
  ) {
    return null;
  }

  const product: Product = {
    id,
    name: cleanText(name),
    ingredientNames: uniqueNames(ingredientNames),
    basis,
    kcal,
    unitAmounts: {},
  };

  for (const field of MACRO_FIELDS) {
    const amount = rest[field];
    if (amount === undefined) {
      continue;
    }
    if (typeof amount !== 'number' || !isInRange(amount, MAX_MACRO[basis])) {
      return null;
    }
    product[field] = amount;
  }

  for (const { unit } of COUNT_UNITS) {
    const amount = (unitAmounts as Record<string, unknown>)[unit];
    if (amount === undefined) {
      continue;
    }
    if (typeof amount !== 'number' || !isPositive(amount)) {
      return null;
    }
    product.unitAmounts[unit] = amount;
  }

  if (store !== undefined && cleanText(store).length > 0) {
    product.store = cleanText(store);
  }

  return product;
}

/** Zostawia poprawne wpisy, a pomija uszkodzone i te z zajętą nazwą lub id. */
export function readProducts(values: unknown[]): Product[] {
  const products: Product[] = [];
  for (const value of values) {
    const product = parseStoredProduct(value);
    if (
      product !== null &&
      products.every(({ id }) => id !== product.id) &&
      [product.name, ...product.ingredientNames].every(
        (name) => nameConflict(name, products, product.id) === null,
      )
    ) {
      products.push(product);
    }
  }
  return products;
}
