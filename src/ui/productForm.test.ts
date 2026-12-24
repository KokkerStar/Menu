// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Product } from '../domain/product';
import { saveDishes } from '../storage/dishStorage';
import {
  loadProducts,
  PRODUCT_STORAGE_KEY,
  saveProducts,
} from '../storage/productStorage';
import { renderProductForm, type ProductFormOptions } from './productForm';
import { installDialogPolyfill } from './testing/dialogPolyfill';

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

  it('starts a new product with the ingredient name in both name fields', () => {
    const { input } = setup({ initialName: 'masło' });

    expect(input('name').value).toBe('masło');
    expect(input('ingredientNames').value).toBe('masło');
    expect(input('kcal').value).toBe('');
  });
});

describe('completing the dictionary from a dish card in main.ts', () => {
  let restorePolyfill: (() => void) | null = null;

  afterEach(() => {
    restorePolyfill?.();
    restorePolyfill = null;
    document.body.replaceChildren();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  async function bootApp(): Promise<void> {
    localStorage.clear();
    saveDishes(localStorage, [
      {
        id: 'a',
        name: 'Omlet',
        ingredients: ['jajka 2', 'masło 10 g', 'oliwa'],
      },
      { id: 'b', name: 'Tosty', ingredients: ['Masło 20 g'] },
    ]);
    saveProducts(localStorage, [{ ...eggs, unitAmounts: {} }]);
    vi.resetModules();
    restorePolyfill = installDialogPolyfill();
    const app = document.createElement('div');
    app.id = 'app';
    document.body.replaceChildren(app);
    await import('../main');
  }

  const field = (id: string) =>
    document.querySelector<HTMLInputElement>(`#product-${id}`)!;
  const save = () =>
    document.querySelector<HTMLButtonElement>('.product-form .edit-dish-save')!
      .click();
  const clickLabel = (label: string) =>
    document.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click();
  const focusedLabel = () => document.activeElement?.getAttribute('aria-label');
  const isFormOpen = () =>
    document.querySelector<HTMLDialogElement>('#product-form-dialog')!.open;

  it('fills every gap of a dish and moves focus to the next one', async () => {
    await bootApp();

    clickLabel('Uzupełnij przelicznik: jajka, 1 szt.');
    expect(document.activeElement).toBe(field('szt'));
    field('szt').value = '60';
    save();
    expect(focusedLabel()).toBe('Dodaj do słownika: masło');

    clickLabel('Dodaj do słownika: masło');
    expect(document.activeElement).toBe(field('kcal'));
    field('name').value = 'Masło Łaciate';
    field('kcal').value = '740';
    save();
    expect(focusedLabel()).toBe('Dodaj do słownika: oliwa');

    clickLabel('Dodaj do słownika: oliwa');
    field('kcal').value = '0';
    save();
    expect(isFormOpen()).toBe(false);
    expect(focusedLabel()).toBe('Edytuj: Omlet');
    expect(
      Array.from(
        document.querySelectorAll('.dish-nutrition'),
        (line) => line.textContent,
      ),
    ).toEqual(['Całe danie: 242 kcal', 'Całe danie: 148 kcal']);
  });

  it('keeps the form open and the dictionary unchanged on a save error', async () => {
    await bootApp();
    const before = localStorage.getItem(PRODUCT_STORAGE_KEY);
    clickLabel('Dodaj do słownika: masło');
    field('kcal').value = '740';
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    save();

    expect(isFormOpen()).toBe(true);
    expect(document.querySelector('.product-form-error')?.textContent).toBe(
      'Nie udało się zapisać słownika w przeglądarce.',
    );
    expect(localStorage.getItem(PRODUCT_STORAGE_KEY)).toBe(before);
  });

  it('returns focus to the ingredient and restores its draft after closing', async () => {
    await bootApp();
    clickLabel('Dodaj do słownika: masło');
    field('kcal').value = '740';
    document
      .querySelector<HTMLButtonElement>('#product-form-dialog .app-dialog-close')!
      .click();

    expect(focusedLabel()).toBe('Dodaj do słownika: masło');
    expect(loadProducts(localStorage)).toHaveLength(1);

    clickLabel('Dodaj do słownika: oliwa');
    expect(field('kcal').value).toBe('');
    document
      .querySelector<HTMLButtonElement>('.product-form .edit-dish-cancel')!
      .click();
    expect(focusedLabel()).toBe('Dodaj do słownika: oliwa');
  });

  it('keeps focus in the dictionary when a product is added in settings', async () => {
    await bootApp();
    clickLabel('Dodaj do słownika: masło');
    document
      .querySelector<HTMLButtonElement>('#product-form-dialog .app-dialog-close')!
      .click();
    document.querySelector<HTMLButtonElement>('.products-open')!.click();
    document.querySelector<HTMLButtonElement>('.products-add')!.click();
    expect(field('name').value).toBe('');

    field('name').value = 'Ryż';
    field('kcal').value = '350';
    save();

    expect(document.activeElement?.textContent).toBe('Dodaj produkt');
    expect(document.querySelector('.products-status')?.textContent).toBe(
      'Dodano produkt: Ryż.',
    );
  });
});
