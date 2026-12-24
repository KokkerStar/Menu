import { readProducts, type Product } from '../domain/product';

export const PRODUCT_STORAGE_KEY = 'menu.products.v1';

export function loadProducts(storage: Storage): Product[] {
  try {
    const raw = storage.getItem(PRODUCT_STORAGE_KEY);
    if (raw === null) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return [];
    }

    const { products } = parsed as Record<string, unknown>;
    return Array.isArray(products) ? readProducts(products) : [];
  } catch {
    return [];
  }
}

export function saveProducts(storage: Storage, products: Product[]): void {
  storage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify({ products }));
}
