// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Product } from '../domain/product';
import { renderProductsPanel } from './productsPanel';

const pasta: Product = {
  id: 'p1',
  name: 'Makaron <b>penne</b>',
  ingredientNames: ['makaron', 'penne'],
  basis: 'g',
  kcal: 350,
  protein: 12.5,
  carbs: 70,
  unitAmounts: { opak: 500 },
  store: 'Lidl',
};
const milk: Product = {
  id: 'p2',
  name: 'Mleko',
  ingredientNames: [],
  basis: 'ml',
  kcal: 50,
  unitAmounts: {},
};

function setup(products: Product[]) {
  const container = document.createElement('div');
  document.body.append(container);
  const handlers = { onAdd: vi.fn(), onEdit: vi.fn(), onRemove: vi.fn() };
  const panel = renderProductsPanel(container, products, handlers);
  const search = container.querySelector<HTMLInputElement>('#products-search');
  if (!search) {
    throw new Error('Missing search input');
  }
  const names = () =>
    Array.from(
      container.querySelectorAll('.products-item-name'),
      (item) => item.textContent,
    );
  return { container, handlers, panel, search, names };
}

describe('renderProductsPanel', () => {
  afterEach(() => document.body.replaceChildren());

  it('shows an empty message and hides the search without products', () => {
    const { container, search } = setup([]);

    expect(container.querySelector('.products-empty')?.textContent).toContain(
      'Słownik jest pusty.',
    );
    expect(search.closest<HTMLElement>('.form-field')?.hidden).toBe(true);
  });

  it('lists values and details as plain text', () => {
    const { container } = setup([milk, pasta]);

    expect(
      Array.from(
        container.querySelectorAll('.products-item-text p'),
        (line) => line.textContent,
      ),
    ).toEqual([
      'Makaron <b>penne</b>',
      '350 kcal na 100 g · białko 12,5 g · węglowodany 70 g',
      'w przepisach: makaron, penne · 1 opak. = 500 g · Lidl',
      'Mleko',
      '50 kcal na 100 ml',
    ]);
    expect(container.querySelector('b')).toBeNull();
  });

  it('filters while typing and keeps the filter after an update', () => {
    const { container, panel, search, names } = setup([milk, pasta]);

    search.value = 'penne';
    search.dispatchEvent(new Event('input'));
    expect(names()).toEqual([pasta.name]);

    panel.update([milk]);
    expect(names()).toEqual([]);
    expect(container.querySelector('.products-empty')?.textContent).toBe(
      'Brak produktów pasujących do wyszukiwania.',
    );
  });

  it('passes the product id to edit and remove', () => {
    const { container, handlers } = setup([milk]);

    container
      .querySelector<HTMLButtonElement>('[aria-label="Edytuj: Mleko"]')
      ?.click();
    container
      .querySelector<HTMLButtonElement>('[aria-label="Usuń: Mleko"]')
      ?.click();
    container.querySelector<HTMLButtonElement>('.products-add')?.click();

    expect(handlers.onEdit).toHaveBeenCalledWith('p2');
    expect(handlers.onRemove).toHaveBeenCalledWith('p2');
    expect(handlers.onAdd).toHaveBeenCalledOnce();
  });

  it('shows one message at a time and moves focus to the product', () => {
    const { container, panel } = setup([milk]);
    const status = container.querySelector<HTMLElement>('[role="status"]');
    const error = container.querySelector<HTMLElement>('[role="alert"]');

    panel.showStatus('Dodano.');
    panel.showError('Błąd.');
    expect(status?.hidden).toBe(true);
    expect(error?.textContent).toBe('Błąd.');

    panel.clearMessages();
    expect(error?.hidden).toBe(true);

    panel.focusProduct('p2');
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Edytuj: Mleko',
    );
    panel.focusProduct('missing');
    expect(document.activeElement?.textContent).toBe('Dodaj produkt');
  });
});
