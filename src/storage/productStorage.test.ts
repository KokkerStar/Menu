// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Product } from '../domain/product';
import {
  loadProducts,
  PRODUCT_STORAGE_KEY,
  saveProducts,
} from './productStorage';

const product: Product = {
  id: 'p1',
  name: 'Jajka',
  ingredientNames: ['jajko'],
  basis: 'g',
  kcal: 140,
  protein: 12.5,
  unitAmounts: { szt: 60 },
  store: 'Lidl',
};

describe('productStorage', () => {
  beforeEach(() => localStorage.clear());

  it('returns an empty list without writing anything', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');

    expect(loadProducts(localStorage)).toEqual([]);
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });

  it('reads back what was saved under its own key', () => {
    saveProducts(localStorage, [product]);

    expect(PRODUCT_STORAGE_KEY).toBe('menu.products.v1');
    expect(JSON.parse(localStorage.getItem(PRODUCT_STORAGE_KEY) ?? '')).toEqual({
      products: [product],
    });
    expect(loadProducts(localStorage)).toEqual([product]);
  });

  it('skips a broken entry, keeps the rest and leaves storage untouched', () => {
    const raw = JSON.stringify({ products: [{ id: 'x' }, product] });
    localStorage.setItem(PRODUCT_STORAGE_KEY, raw);

    expect(loadProducts(localStorage)).toEqual([product]);
    expect(localStorage.getItem(PRODUCT_STORAGE_KEY)).toBe(raw);
  });

  it.each(['{', 'null', '[]', '5', '{"products":{}}'])(
    'returns an empty list for %s',
    (raw) => {
      localStorage.setItem(PRODUCT_STORAGE_KEY, raw);
      expect(loadProducts(localStorage)).toEqual([]);
    },
  );

  it('returns an empty list when storage cannot be read', () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;

    expect(loadProducts(storage)).toEqual([]);
  });
});
