// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Product } from '../domain/product';
import { renderProductForm, type ProductFormOptions } from './productForm';

const eggs: Product = {
  id: 'p1',
  name: 'Jajka',
  ingredientNames: ['jajko', 'jaja'],
  basis: 'g',
  kcal: 140,
  protein: 12.5,
  unitAmounts: { szt: 60 },
  store: 'Lidl',
};

function setup(overrides: Partial<ProductFormOptions> = {}) {
  const container = document.createElement('div');
  document.body.append(container);
  const onSave = vi.fn<ProductFormOptions['onSave']>(() => null);
  const onCancel = vi.fn();
  renderProductForm(container, {
    product: null,
    stores: ['Lidl', 'Biedronka'],
    onSave,
    onCancel,
    ...overrides,
  });

  const input = (id: string) => {
    const element = container.querySelector<HTMLInputElement>(`#product-${id}`);
    if (!element) {
      throw new Error(`Missing field ${id}`);
    }
    return element;
  };
  const submit = () =>
    container
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  return { container, input, submit, onSave, onCancel };
}

describe('renderProductForm', () => {
  afterEach(() => document.body.replaceChildren());

  it('labels every field and suggests stores', () => {
    const { container, input } = setup();

    for (const field of container.querySelectorAll('input')) {
      expect(field.labels?.length).toBe(1);
    }
    const options = container.querySelectorAll(
      `#${input('store').getAttribute('list')} option`,
    );
    expect(Array.from(options, (item) => item.getAttribute('value'))).toEqual([
      'Lidl',
      'Biedronka',
    ]);
  });

  it('fills the form from the edited product and passes the text back', () => {
    const { input, submit, onSave } = setup({ product: eggs });

    input('kcal').value = '141,5';
    submit();

    expect(onSave).toHaveBeenCalledWith({
      name: 'Jajka',
      ingredientNames: 'jajko, jaja',
      basis: 'g',
      kcal: '141,5',
      protein: '12,5',
      fat: '',
      carbs: '',
      unitAmounts: {
        szt: '60',
        opak: '',
        puszka: '',
        szklanka: '',
        lyzka: '',
        lyzeczka: '',
        zabek: '',
      },
      store: 'Lidl',
    });
  });

  it('switches unit labels and the saved basis to ml', () => {
    const { container, input, submit, onSave } = setup();
    expect(input('szklanka').labels?.[0].textContent).toBe('1 szklanka (g)');

    container
      .querySelector<HTMLInputElement>('input[name="product-basis"][value="ml"]')
      ?.click();
    submit();

    expect(input('szklanka').labels?.[0].textContent).toBe('1 szklanka (ml)');
    expect(onSave.mock.calls[0][0].basis).toBe('ml');
  });

  it('shows errors at their fields, focuses the first and keeps the typed text', () => {
    const { container, input, submit, onSave } = setup();
    onSave.mockReturnValueOnce({ kcal: 'Zła liczba.', szt: 'Za mało.' });
    input('name').value = 'Jajka';
    input('kcal').value = 'abc';

    submit();

    expect(input('kcal').getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('#product-kcal-error')?.textContent).toBe(
      'Zła liczba.',
    );
    expect(document.activeElement).toBe(input('kcal'));
    expect(input('name').value).toBe('Jajka');
    expect(input('name').hasAttribute('aria-invalid')).toBe(false);

    submit();
    expect(input('kcal').hasAttribute('aria-invalid')).toBe(false);
  });

  it('shows a save error without marking any field', () => {
    const { container, submit, onSave } = setup();
    onSave.mockReturnValueOnce('Nie udało się zapisać.');

    submit();

    const error = container.querySelector<HTMLElement>('[role="alert"]');
    expect(error?.textContent).toBe('Nie udało się zapisać.');
    expect(error?.hidden).toBe(false);
    expect(container.querySelector('[aria-invalid]')).toBeNull();
  });

  it('calls onCancel without saving', () => {
    const { container, onSave, onCancel } = setup();

    container.querySelector<HTMLButtonElement>('.edit-dish-cancel')?.click();

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });
});
