// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { Dish } from '../domain/dish';
import {
  renderEditDishForm,
  type EditDishDraft,
  type EditDishSaveError,
} from './editDishForm';

function submitForm(container: HTMLElement): void {
  const form = container.querySelector('form');
  if (!form) {
    throw new Error('Expected form element');
  }

  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

describe('renderEditDishForm', () => {
  const sampleDish: Dish = {
    id: 'dish-1',
    name: 'Jajecznica',
    ingredients: ['jajka', 'masło', 'szczypiorek'],
  };

  it('renders labeled inputs pre-filled with dish data and Save/Cancel buttons', () => {
    const container = document.createElement('div');
    renderEditDishForm(container, sampleDish, () => null, vi.fn());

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
    const saveButton = container.querySelector<HTMLButtonElement>('button[type="submit"]');
    const cancelButton = container.querySelector<HTMLButtonElement>('button[type="button"]');

    expect(nameInput?.tagName).toBe('INPUT');
    expect(nameInput?.value).toBe('Jajecznica');
    expect(ingredientsInput?.tagName).toBe('TEXTAREA');
    expect(ingredientsInput?.value).toBe('jajka, masło, szczypiorek');
    expect(saveButton?.textContent).toBe('Zapisz');
    expect(cancelButton?.textContent).toBe('Anuluj');
  });

  it('renders quantity hint below ingredients textarea linked via unique aria-describedby', () => {
    const container = document.createElement('div');
    renderEditDishForm(container, sampleDish, () => null, vi.fn());

    const ingredientsInput = container.querySelector<HTMLTextAreaElement>(
      '#edit-dish-ingredients-input',
    );
    expect(ingredientsInput).not.toBeNull();

    const hintId = ingredientsInput!.getAttribute('aria-describedby');
    expect(hintId).toBe('edit-dish-ingredients-hint');
    expect(hintId).not.toBe('dish-ingredients-hint');

    const hint = container.querySelector<HTMLElement>(`#${hintId}`);
    expect(hint).not.toBeNull();
    expect(hint!.textContent).toBe(
      'Ilość jest opcjonalna, np. mąka 500 g, mleko 0,5 l, jajka 3',
    );
    expect(ingredientsInput!.nextElementSibling).toBe(hint);
  });

  it('calls onSave with edited values and keeps error hidden when save succeeds', () => {
    const container = document.createElement('div');
    const onSave = vi.fn<(draft: EditDishDraft) => string | null>(() => null);
    const onCancel = vi.fn();

    renderEditDishForm(container, sampleDish, onSave, onCancel);

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>('textarea');
    nameInput!.value = 'Omlet';
    ingredientsInput!.value = 'jajka, mleko, ser';

    submitForm(container);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({
      name: 'Omlet',
      ingredientsText: 'jajka, mleko, ser',
      servingsText: '',
    });
    expect(onCancel).not.toHaveBeenCalled();

    const error = container.querySelector<HTMLElement>('.form-error');
    expect(error?.hidden).toBe(true);
    expect(error?.textContent).toBe('');
  });

  it('displays error returned by onSave via textContent and clears it on next valid submit', () => {
    const container = document.createElement('div');
    const onSave = vi
      .fn<(draft: EditDishDraft) => string | null>()
      .mockReturnValueOnce('Podaj nazwę dania.')
      .mockReturnValueOnce(null);

    renderEditDishForm(container, sampleDish, onSave, vi.fn());

    const nameInput = container.querySelector<HTMLInputElement>('input');
    nameInput!.value = '   ';
    submitForm(container);

    const error = container.querySelector<HTMLElement>('.form-error');
    expect(error).not.toBeNull();
    expect(error!.hidden).toBe(false);
    expect(error!.textContent).toBe('Podaj nazwę dania.');
    expect(nameInput!.getAttribute('aria-invalid')).toBe('true');

    nameInput!.value = 'Jajecznica na maśle';
    submitForm(container);

    expect(onSave).toHaveBeenCalledTimes(2);
    expect(error!.hidden).toBe(true);
    expect(error!.textContent).toBe('');
    expect(nameInput!.hasAttribute('aria-invalid')).toBe(false);
  });

  it('renders error text safely without parsing HTML', () => {
    const container = document.createElement('div');
    renderEditDishForm(
      container,
      sampleDish,
      () => '<img src=x onerror=alert(1)>',
      vi.fn(),
    );

    submitForm(container);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.form-error')?.textContent).toBe(
      '<img src=x onerror=alert(1)>',
    );
  });

  it('calls onCancel without calling onSave when Cancel button is clicked', () => {
    const container = document.createElement('div');
    const onSave = vi.fn<(draft: EditDishDraft) => string | null>(() => null);
    const onCancel = vi.fn();

    renderEditDishForm(container, sampleDish, onSave, onCancel);

    const cancelButton = container.querySelector<HTMLButtonElement>('button[type="button"]');
    cancelButton!.click();

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('fills inputs with draft values instead of dish data when draft option is provided', () => {
    const container = document.createElement('div');
    renderEditDishForm(container, sampleDish, () => null, vi.fn(), {
      draft: {
        name: 'Szakszuka',
        ingredientsText: 'jajka, pomidory',
        servingsText: '3',
      },
    });

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>('textarea');

    expect(nameInput?.value).toBe('Szakszuka');
    expect(ingredientsInput?.value).toBe('jajka, pomidory');
  });

  it('respects empty strings in draft instead of falling back to dish data', () => {
    const container = document.createElement('div');
    renderEditDishForm(container, sampleDish, () => null, vi.fn(), {
      draft: { name: '', ingredientsText: '', servingsText: '' },
    });

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>('textarea');

    expect(nameInput?.value).toBe('');
    expect(ingredientsInput?.value).toBe('');
  });

  it('calls onDraftChange with current values of both fields on input in either field', () => {
    const container = document.createElement('div');
    const onDraftChange = vi.fn();

    renderEditDishForm(container, sampleDish, () => null, vi.fn(), {
      onDraftChange,
    });

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>('textarea');

    nameInput!.value = 'Omlet';
    nameInput!.dispatchEvent(new Event('input', { bubbles: true }));

    expect(onDraftChange).toHaveBeenCalledTimes(1);
    expect(onDraftChange).toHaveBeenLastCalledWith({
      name: 'Omlet',
      ingredientsText: 'jajka, masło, szczypiorek',
      servingsText: '',
    });

    ingredientsInput!.value = 'jajka, ser';
    ingredientsInput!.dispatchEvent(new Event('input', { bubbles: true }));

    expect(onDraftChange).toHaveBeenCalledTimes(2);
    expect(onDraftChange).toHaveBeenLastCalledWith({
      name: 'Omlet',
      ingredientsText: 'jajka, ser',
      servingsText: '',
    });
  });

  it('displays save error without setting aria-invalid and preserves typed values', () => {
    const container = document.createElement('div');
    const onSave = vi.fn<
      (draft: EditDishDraft) => EditDishSaveError | null
    >(() => ({
      kind: 'save',
      message: 'Nie udało się zapisać danych w przeglądarce.',
    }));

    renderEditDishForm(container, sampleDish, onSave, vi.fn());

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const ingredientsInput = container.querySelector<HTMLTextAreaElement>('textarea');
    nameInput!.value = 'Omlet';
    ingredientsInput!.value = 'jajka, ser';

    submitForm(container);

    const error = container.querySelector<HTMLElement>('.form-error');
    expect(error).not.toBeNull();
    expect(error!.getAttribute('role')).toBe('alert');
    expect(error!.hidden).toBe(false);
    expect(error!.textContent).toBe('Nie udało się zapisać danych w przeglądarce.');
    expect(nameInput!.hasAttribute('aria-invalid')).toBe(false);
    expect(nameInput!.value).toBe('Omlet');
    expect(ingredientsInput!.value).toBe('jajka, ser');
  });

  it('sets aria-invalid for name error and removes it on subsequent save error', () => {
    const container = document.createElement('div');
    const onSave = vi
      .fn<(draft: EditDishDraft) => EditDishSaveError | null>()
      .mockReturnValueOnce({ kind: 'name', message: 'Podaj nazwę dania.' })
      .mockReturnValueOnce({
        kind: 'save',
        message: 'Nie udało się zapisać danych w przeglądarce.',
      })
      .mockReturnValueOnce(null);

    renderEditDishForm(container, sampleDish, onSave, vi.fn());

    const nameInput = container.querySelector<HTMLInputElement>('input');
    const error = container.querySelector<HTMLElement>('.form-error');

    nameInput!.value = '   ';
    submitForm(container);
    expect(error!.hidden).toBe(false);
    expect(error!.textContent).toBe('Podaj nazwę dania.');
    expect(nameInput!.getAttribute('aria-invalid')).toBe('true');

    nameInput!.value = 'Omlet';
    submitForm(container);
    expect(error!.hidden).toBe(false);
    expect(error!.textContent).toBe('Nie udało się zapisać danych w przeglądarce.');
    expect(nameInput!.hasAttribute('aria-invalid')).toBe(false);
    expect(nameInput!.value).toBe('Omlet');

    submitForm(container);
    expect(error!.hidden).toBe(true);
    expect(error!.textContent).toBe('');
    expect(nameInput!.hasAttribute('aria-invalid')).toBe(false);
  });

  it('renders structured save error text safely without parsing HTML', () => {
    const container = document.createElement('div');
    renderEditDishForm(
      container,
      sampleDish,
      () => ({ kind: 'save', message: '<b>błąd zapisu</b>' }),
      vi.fn(),
    );

    submitForm(container);

    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('.form-error')?.textContent).toBe(
      '<b>błąd zapisu</b>',
    );
    expect(
      container.querySelector<HTMLInputElement>('input')?.hasAttribute('aria-invalid'),
    ).toBe(false);
  });

  it('fills servings from the dish or draft and includes them in every change', () => {
    const container = document.createElement('div');
    const onDraftChange = vi.fn();
    const dish: Dish = { ...sampleDish, servings: 4 };
    const servings = () =>
      container.querySelector<HTMLInputElement>('#edit-dish-servings-input');

    renderEditDishForm(container, dish, () => null, vi.fn(), { onDraftChange });
    expect(servings()?.value).toBe('4');

    servings()!.value = '';
    servings()!.dispatchEvent(new Event('input', { bubbles: true }));
    const draft: EditDishDraft = {
      name: 'Jajecznica',
      ingredientsText: 'jajka, masło, szczypiorek',
      servingsText: '',
    };
    expect(onDraftChange).toHaveBeenLastCalledWith(draft);

    renderEditDishForm(container, dish, () => null, vi.fn(), { draft });
    expect(servings()?.value).toBe('');
  });

  it('shows a servings error at its field and keeps the typed text', () => {
    const container = document.createElement('div');
    const onSave = vi
      .fn<(draft: EditDishDraft) => EditDishSaveError | null>()
      .mockReturnValueOnce({ kind: 'servings', message: 'Zła liczba.' })
      .mockReturnValueOnce(null);
    renderEditDishForm(container, sampleDish, onSave, vi.fn());

    const input = container.querySelector<HTMLInputElement>(
      '#edit-dish-servings-input',
    );
    const error = container.querySelector<HTMLElement>(
      '#edit-dish-servings-error',
    );
    input!.value = 'abc';
    submitForm(container);

    expect(error?.textContent).toBe('Zła liczba.');
    expect(input?.getAttribute('aria-invalid')).toBe('true');
    expect(input?.value).toBe('abc');
    expect(container.querySelector<HTMLElement>('.form-error')?.hidden).toBe(true);

    submitForm(container);
    expect(error?.hidden).toBe(true);
    expect(input?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('adds a product to ingredients and reports the draft', () => {
    const container = document.createElement('div');
    const onDraftChange = vi.fn();
    renderEditDishForm(container, sampleDish, () => null, vi.fn(), {
      onDraftChange,
      products: [{ name: 'Makaron Lidl', ingredient: 'makaron' }],
    });

    container.querySelector<HTMLInputElement>('#edit-dish-product-input')!.value =
      'makaron lidl';
    container.querySelector<HTMLButtonElement>('.dish-product-add')?.click();

    expect(onDraftChange).toHaveBeenLastCalledWith({
      name: 'Jajecznica',
      ingredientsText: 'jajka, masło, szczypiorek, makaron',
      servingsText: '',
    });
  });
});
