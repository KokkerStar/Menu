import { describe, expect, it } from 'vitest';
import {
  createProduct,
  findProduct,
  formatDecimal,
  knownStores,
  readProducts,
  removeProduct,
  saveProduct,
  searchProducts,
  type Product,
  type ProductInput,
} from './product';

function makeInput(overrides: Partial<ProductInput> = {}): ProductInput {
  return {
    name: 'Makaron Lidl',
    ingredientNames: '',
    basis: 'g',
    kcal: '350',
    protein: '',
    fat: '',
    carbs: '',
    unitAmounts: {
      szt: '',
      opak: '',
      puszka: '',
      szklanka: '',
      lyzka: '',
      lyzeczka: '',
      zabek: '',
    },
    store: '',
    ...overrides,
  };
}

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Makaron Lidl',
    ingredientNames: ['makaron'],
    basis: 'g',
    kcal: 350,
    unitAmounts: {},
    ...overrides,
  };
}

function errorsOf(input: ProductInput, products: Product[] = [], id = 'new') {
  const result = createProduct(input, id, products);
  return 'errors' in result ? result.errors : {};
}

describe('createProduct', () => {
  it('creates a product from text, accepting comma and dot decimals', () => {
    const input = makeInput({
      name: '  Makaron   penne Lidl ',
      ingredientNames: 'makaron, Makaron penne, , MAKARON',
      protein: '12,5',
      fat: '1.5',
      unitAmounts: { ...makeInput().unitAmounts, opak: '500' },
      store: ' Lidl ',
    });

    expect(createProduct(input, 'p1', [])).toEqual({
      product: {
        id: 'p1',
        name: 'Makaron penne Lidl',
        ingredientNames: ['makaron', 'Makaron penne'],
        basis: 'g',
        kcal: 350,
        protein: 12.5,
        fat: 1.5,
        unitAmounts: { opak: 500 },
        store: 'Lidl',
      },
    });
  });

  it('leaves empty optional values out instead of storing zero', () => {
    const result = createProduct(makeInput({ fat: '0' }), 'p1', []);

    expect(result).toEqual({
      product: {
        id: 'p1',
        name: 'Makaron Lidl',
        ingredientNames: [],
        basis: 'g',
        kcal: 350,
        fat: 0,
        unitAmounts: {},
      },
    });
  });

  it('requires a name without an amount', () => {
    expect(errorsOf(makeInput({ name: '  ' })).name).toBe(
      'Podaj nazwę produktu.',
    );
    expect(errorsOf(makeInput({ name: 'Makaron Lidl 500 g' })).name).toBe(
      'Wpisz nazwę bez ilości. Wagę opakowania podaj w przelicznikach.',
    );
    expect(
      errorsOf(makeInput({ ingredientNames: 'makaron 500 g' })).ingredientNames,
    ).toBe('Wpisz nazwy bez ilości, np. makaron.');
    expect(errorsOf(makeInput({ name: 'Mleko 3,2%' }))).toEqual({});
  });

  it.each(['0', '900', '12,5'])('accepts %s kcal', (kcal) => {
    expect(errorsOf(makeInput({ kcal }))).toEqual({});
  });

  it.each(['', 'abc', '-1', '901', '1e2', '9'.repeat(400)])(
    'rejects "%s" as kcal',
    (kcal) => {
      expect(errorsOf(makeInput({ kcal }))).toEqual({
        kcal: 'Podaj kalorie od 0 do 900, np. 350.',
      });
    },
  );

  it('limits macros to 100 per 100 g and 150 per 100 ml', () => {
    const values = { protein: '100', fat: '101', carbs: '150' };

    expect(Object.keys(errorsOf(makeInput(values)))).toEqual(['fat', 'carbs']);
    expect(errorsOf(makeInput({ ...values, basis: 'ml' }))).toEqual({});
    expect(
      Object.keys(errorsOf(makeInput({ carbs: '151', basis: 'ml' }))),
    ).toEqual(['carbs']);
  });

  it('requires unit amounts above zero and reports every invalid field at once', () => {
    const errors = errorsOf(
      makeInput({
        name: '',
        kcal: 'abc',
        unitAmounts: { ...makeInput().unitAmounts, szt: '0', lyzka: 'x' },
      }),
    );

    expect(Object.keys(errors)).toEqual(['name', 'kcal', 'szt', 'lyzka']);
  });

  it('rejects a name used by another product, ignoring case and spaces', () => {
    const products = [makeProduct()];
    const message = 'Nazwa „ MAKARON” jest już przy produkcie „Makaron Lidl”.';

    expect(errorsOf(makeInput({ name: ' MAKARON ' }), products)).toEqual({
      name: message.replace('„ ', '„'),
    });
    expect(
      errorsOf(
        makeInput({ name: 'Penne', ingredientNames: 'makaron  lidl' }),
        products,
      ),
    ).toEqual({
      ingredientNames:
        'Nazwa „makaron lidl” jest już przy produkcie „Makaron Lidl”.',
    });
  });

  it('does not conflict with itself when edited', () => {
    expect(
      errorsOf(
        makeInput({ ingredientNames: 'makaron' }),
        [makeProduct()],
        'p1',
      ),
    ).toEqual({});
  });
});

describe('product list', () => {
  const products = [
    makeProduct(),
    makeProduct({
      id: 'p2',
      name: 'Ćwikła',
      ingredientNames: [],
      store: 'Dino',
    }),
    makeProduct({ id: 'p3', name: 'Cukier', ingredientNames: [], store: 'lidl' }),
  ];

  it('adds, replaces and removes without mutating input', () => {
    const snapshot = structuredClone(products);
    const added = saveProduct(products, makeProduct({ id: 'p4', name: 'Sól' }));
    const changed = saveProduct(products, makeProduct({ kcal: 360 }));

    expect(added.map(({ id }) => id)).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(changed.map(({ kcal }) => kcal)).toEqual([360, 350, 350]);
    expect(removeProduct(products, 'p1').map(({ id }) => id)).toEqual([
      'p2',
      'p3',
    ]);
    expect(products).toEqual(snapshot);
  });

  it('finds a product by its name or recipe name, ignoring the amount', () => {
    expect(findProduct(products, 'Makaron 500 g')?.id).toBe('p1');
    expect(findProduct(products, 'makaron lidl')?.id).toBe('p1');
    expect(findProduct(products, 'makaron penne')).toBeNull();
    expect(findProduct(products, ' ')).toBeNull();
  });

  it('frees the names of a removed product', () => {
    expect(
      errorsOf(makeInput({ name: 'Makaron' }), removeProduct(products, 'p1')),
    ).toEqual({});
  });

  it('searches name, recipe names and store, sorted in Polish order', () => {
    const names = (query: string) =>
      searchProducts(products, query).map(({ name }) => name);

    expect(names('')).toEqual(['Cukier', 'Ćwikła', 'Makaron Lidl']);
    expect(names(' LIDL ')).toEqual(['Cukier', 'Makaron Lidl']);
    expect(names('xyz')).toEqual([]);
  });

  it('suggests default stores and the ones already used', () => {
    expect(knownStores(products)).toEqual([
      'Lidl',
      'Biedronka',
      'Kaufland',
      'Dino',
    ]);
  });
});

describe('formatDecimal', () => {
  it('uses a comma and keeps the exact value', () => {
    expect([12.5, 0, 1000, 0.1].map(formatDecimal)).toEqual([
      '12,5',
      '0',
      '1000',
      '0,1',
    ]);
  });
});

describe('readProducts', () => {
  it('keeps valid entries and skips broken ones', () => {
    const valid = makeProduct({ protein: 12, unitAmounts: { opak: 500 } });
    const broken = [
      null,
      'makaron',
      { ...valid, id: '' },
      { ...valid, id: 'a', name: ' ' },
      { ...valid, id: 'a', name: 'Ryż 1 kg' },
      { ...valid, id: 'a', name: 'Ryż', ingredientNames: 'ryż' },
      { ...valid, id: 'a', name: 'Ryż', ingredientNames: [], basis: 'kg' },
      { ...valid, id: 'a', name: 'Ryż', ingredientNames: [], kcal: '350' },
      { ...valid, id: 'a', name: 'Ryż', ingredientNames: [], kcal: 901 },
      { ...valid, id: 'a', name: 'Ryż', ingredientNames: [], fat: -1 },
      { ...valid, id: 'a', name: 'Ryż', ingredientNames: [], unitAmounts: null },
      {
        ...valid,
        id: 'a',
        name: 'Ryż',
        ingredientNames: [],
        unitAmounts: { szt: 0 },
      },
      { ...valid, id: 'a', name: 'Ryż', ingredientNames: [], store: 5 },
    ];
    const last = makeProduct({ id: 'p2', name: 'Masło', ingredientNames: [] });

    expect(readProducts([...broken, valid, last])).toEqual([valid, last]);
  });

  it('keeps the first product when an id or name repeats, and drops unknown fields', () => {
    const first = makeProduct();

    expect(
      readProducts([
        { ...first, extra: 1 },
        makeProduct({ name: 'Ryż', ingredientNames: [] }),
        makeProduct({ id: 'p2', name: 'makaron', ingredientNames: [] }),
      ]),
    ).toEqual([first]);
  });
});
