// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Dish } from '../domain/dish';
import { renderAddDishForm } from './addDishForm';

afterEach(() => {
  vi.unstubAllGlobals();
});

function submitForm(container: HTMLElement): void {
  const form = container.querySelector('form');
  if (!form) {
    throw new Error('Expected form element');
  }

  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

describe('renderAddDishForm', () => {
  it('renders labeled name input, ingredients textarea, and submit button without its own heading', () => {
    const container = document.createElement('div');
    renderAddDishForm(container, vi.fn(() => null));

    expect(container.querySelector('h2')).toBeNull();

    const labels = Array.from(container.querySelectorAll('label'));
    const nameLabel = labels.find((label) => label.textContent === 'Nazwa dania');
    const ingredientsLabel = labels.find(
      (label) => label.textContent === 'Składniki (oddziel przecinkami)',
    );

    expect(nameLabel).toBeDefined();
    expect(ingredientsLabel).toBeDefined();

    const nameInput = container.querySelector<HTMLInputElement>(`#${nameLabel?.htmlFor}`);
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>(
      `#${ingredientsLabel?.htmlFor}`,
    );
    const submitButton = container.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(nameInput?.tagName).toBe('INPUT');
    expect(ingredientsInput?.tagName).toBe('TEXTAREA');
    expect(submitButton?.textContent).toBe('Dodaj');
  });

  it('renders quantity hint below ingredients textarea linked via aria-describedby', () => {
    const container = document.createElement('div');
    renderAddDishForm(container, vi.fn(() => null));

    const ingredientsInput = container.querySelector<HTMLTextAreaElement>(
      '#dish-ingredients-input',
    );
    expect(ingredientsInput).not.toBeNull();

    const hintId = ingredientsInput!.getAttribute('aria-describedby');
    expect(hintId).toBe('dish-ingredients-hint');

    const hint = container.querySelector<HTMLElement>(`#${hintId}`);
    expect(hint).not.toBeNull();
    expect(hint!.textContent).toBe(
      'Ilość jest opcjonalna, np. mąka 500 g, mleko 0,5 l, jajka 3',
    );
    expect(ingredientsInput!.nextElementSibling).toBe(hint);
  });

  it('calls onAdd with the created dish and clears the form on valid submit', () => {
    const container = document.createElement('div');
    const onAdd = vi.fn<(dish: Dish) => string | null>(() => null);
    renderAddDishForm(container, onAdd);

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>('textarea');
    expect(nameInput).not.toBeNull();
    expect(ingredientsInput).not.toBeNull();

    nameInput!.value = '  Jajecznica  ';
    ingredientsInput!.value = ' jajka, , masło ,sól';

    submitForm(container);

    expect(onAdd).toHaveBeenCalledTimes(1);
    const addedDish = onAdd.mock.calls[0][0];
    expect(addedDish.id.trim().length).toBeGreaterThan(0);
    expect(addedDish.name).toBe('Jajecznica');
    expect(addedDish.ingredients).toEqual(['jajka', 'masło', 'sól']);

    expect(nameInput!.value).toBe('');
    expect(ingredientsInput!.value).toBe('');
    expect(container.querySelector('.form-error')?.textContent).toBe('');
  });

  it('allows adding a dish with empty ingredients', () => {
    const container = document.createElement('div');
    const onAdd = vi.fn<(dish: Dish) => string | null>(() => null);
    renderAddDishForm(container, onAdd);

    const nameInput = container.querySelector<HTMLInputElement>('input');
    nameInput!.value = 'Herbata';

    submitForm(container);

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd.mock.calls[0][0].name).toBe('Herbata');
    expect(onAdd.mock.calls[0][0].ingredients).toEqual([]);
  });

  it('shows validation error below the form and does not call onAdd when name is empty', () => {
    const container = document.createElement('div');
    const onAdd = vi.fn<(dish: Dish) => string | null>(() => null);
    renderAddDishForm(container, onAdd);

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>('textarea');

    nameInput!.value = '   ';
    ingredientsInput!.value = 'jajka, masło';

    submitForm(container);

    expect(onAdd).not.toHaveBeenCalled();

    const error = container.querySelector<HTMLElement>('.form-error');
    expect(error).not.toBeNull();
    expect(error!.hidden).toBe(false);
    expect(error!.textContent).toBe('Podaj nazwę dania.');
    expect(ingredientsInput!.value).toBe('jajka, masło');
  });

  it('clears the validation error after a subsequent valid submit', () => {
    const container = document.createElement('div');
    const onAdd = vi.fn<(dish: Dish) => string | null>(() => null);
    renderAddDishForm(container, onAdd);

    submitForm(container);
    const error = container.querySelector<HTMLElement>('.form-error');
    expect(error?.textContent).toBe('Podaj nazwę dania.');
    expect(error?.hidden).toBe(false);

    const nameInput = container.querySelector<HTMLInputElement>('input');
    nameInput!.value = 'Naleśniki';
    submitForm(container);

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(error?.textContent).toBe('');
    expect(error?.hidden).toBe(true);
  });

  it('shows error and preserves field values when onAdd returns an error message', () => {
    const container = document.createElement('div');
    const onAdd = vi
      .fn<(dish: Dish) => string | null>()
      .mockReturnValueOnce('<b>Nie udało się zapisać danych w przeglądarce.</b>')
      .mockReturnValueOnce(null);
    renderAddDishForm(container, onAdd);

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput =
      container.querySelector<HTMLTextAreaElement>('textarea');
    nameInput!.value = 'Zupa pomidorowa';
    ingredientsInput!.value = 'pomidory, ryż';

    submitForm(container);

    expect(onAdd).toHaveBeenCalledTimes(1);
    const error = container.querySelector<HTMLElement>('.form-error');
    expect(error?.hidden).toBe(false);
    expect(error?.textContent).toBe(
      '<b>Nie udało się zapisać danych w przeglądarce.</b>',
    );
    expect(error?.querySelector('b')).toBeNull();
    expect(nameInput!.value).toBe('Zupa pomidorowa');
    expect(ingredientsInput!.value).toBe('pomidory, ryż');

    submitForm(container);

    expect(onAdd).toHaveBeenCalledTimes(2);
    expect(error?.hidden).toBe(true);
    expect(error?.textContent).toBe('');
    expect(nameInput!.value).toBe('');
    expect(ingredientsInput!.value).toBe('');
  });

  it('adds a dish when crypto.randomUUID is unavailable', () => {
    vi.stubGlobal('crypto', {});

    const container = document.createElement('div');
    const onAdd = vi.fn<(dish: Dish) => string | null>(() => null);
    renderAddDishForm(container, onAdd);

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>('textarea');
    nameInput!.value = 'Kanapki';
    ingredientsInput!.value = 'chleb, masło, ser';

    submitForm(container);

    expect(onAdd).toHaveBeenCalledTimes(1);
    const addedDish = onAdd.mock.calls[0][0];
    expect(addedDish.id).toMatch(/^id-[a-z0-9]+-[a-z0-9]+$/);
    expect(addedDish.name).toBe('Kanapki');
    expect(addedDish.ingredients).toEqual(['chleb', 'masło', 'ser']);
  });
});
