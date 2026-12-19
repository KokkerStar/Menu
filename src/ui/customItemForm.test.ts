// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderCustomItemForm } from './customItemForm';

function submitForm(container: HTMLElement): void {
  const form = container.querySelector('form');
  if (!form) {
    throw new Error('Expected form element');
  }

  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

describe('renderCustomItemForm', () => {
  it('renders labeled single-line text input and submit button', () => {
    const container = document.createElement('div');
    renderCustomItemForm(container, vi.fn(() => null));

    const label = container.querySelector('label');
    expect(label?.textContent).toBe('Dopisz do listy');

    const input = container.querySelector<HTMLInputElement>(`#${label?.htmlFor}`);
    expect(input?.tagName).toBe('INPUT');
    expect(input?.type).toBe('text');
    expect(input?.placeholder).toBe('np. kawa, woda 6 szt.');

    const button = container.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    expect(button?.textContent).toBe('Dopisz');
  });

  it('calls onAdd, clears input, clears error, and keeps focus in input on success', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const onAdd = vi.fn<(text: string) => string | null>(() => null);

    try {
      renderCustomItemForm(container, onAdd);

      const input = container.querySelector<HTMLInputElement>('input');
      expect(input).not.toBeNull();
      input!.value = 'papier toaletowy, kawa';

      submitForm(container);

      expect(onAdd).toHaveBeenCalledWith('papier toaletowy, kawa');
      expect(input!.value).toBe('');
      expect(document.activeElement).toBe(input);

      const error = container.querySelector<HTMLElement>('[role="alert"]');
      expect(error?.hidden).toBe(true);
      expect(error?.textContent).toBe('');
      expect(input!.getAttribute('aria-invalid')).toBeNull();
    } finally {
      container.remove();
    }
  });

  it('shows error with role="alert" as plain text and preserves input value when onAdd returns error', () => {
    const container = document.createElement('div');
    const onAdd = vi.fn<(text: string) => string | null>(
      () => '<b>To już jest na liście.</b>',
    );
    renderCustomItemForm(container, onAdd);

    const input = container.querySelector<HTMLInputElement>('input');
    input!.value = 'kawa';

    submitForm(container);

    expect(onAdd).toHaveBeenCalledWith('kawa');
    expect(input!.value).toBe('kawa');
    expect(input!.getAttribute('aria-invalid')).toBe('true');

    const error = container.querySelector<HTMLElement>('[role="alert"]');
    expect(error?.hidden).toBe(false);
    expect(error?.textContent).toBe('<b>To już jest na liście.</b>');
    expect(error?.querySelector('b')).toBeNull();
  });

  it('hides previous error after a subsequent successful submit', () => {
    const container = document.createElement('div');
    const onAdd = vi
      .fn<(text: string) => string | null>()
      .mockReturnValueOnce('Wpisz, co chcesz kupić.')
      .mockReturnValueOnce(null);

    renderCustomItemForm(container, onAdd);

    const input = container.querySelector<HTMLInputElement>('input');
    submitForm(container);

    const error = container.querySelector<HTMLElement>('[role="alert"]');
    expect(error?.hidden).toBe(false);
    expect(error?.textContent).toBe('Wpisz, co chcesz kupić.');

    input!.value = 'herbata';
    submitForm(container);

    expect(error?.hidden).toBe(true);
    expect(error?.textContent).toBe('');
    expect(input!.value).toBe('');
  });

  it('does not render datalist or list attribute when suggestions option is omitted', () => {
    const container = document.createElement('div');
    renderCustomItemForm(container, vi.fn(() => null));

    const input = container.querySelector<HTMLInputElement>('input');
    expect(input?.getAttribute('list')).toBeNull();
    expect(container.querySelector('datalist')).toBeNull();
  });

  it('supports custom texts, unique ids, and datalist refreshed on focus', () => {
    const shoppingContainer = document.createElement('div');
    const pantryContainer = document.createElement('div');
    let currentSuggestions = ['jajka', 'mąka'];
    const suggestions = vi.fn(() => currentSuggestions);

    renderCustomItemForm(shoppingContainer, vi.fn(() => null));
    renderCustomItemForm(pantryContainer, vi.fn(() => null), {
      inputId: 'pantry-item-input',
      label: 'Dopisz do domu',
      placeholder: 'np. jajka, mąka, ryż',
      buttonText: 'Dodaj',
      suggestions,
    });

    const shoppingInput =
      shoppingContainer.querySelector<HTMLInputElement>('input');
    const pantryLabel = pantryContainer.querySelector('label');
    const pantryInput =
      pantryContainer.querySelector<HTMLInputElement>('#pantry-item-input');
    const pantryButton = pantryContainer.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    const datalist = pantryContainer.querySelector('datalist');

    expect(pantryLabel?.textContent).toBe('Dopisz do domu');
    expect(pantryLabel?.htmlFor).toBe('pantry-item-input');
    expect(pantryInput?.id).toBe('pantry-item-input');
    expect(pantryInput?.id).not.toBe(shoppingInput?.id);
    expect(pantryInput?.placeholder).toBe('np. jajka, mąka, ryż');
    expect(pantryButton?.textContent).toBe('Dodaj');

    expect(datalist).not.toBeNull();
    expect(datalist?.id).toBe('pantry-item-input-suggestions');
    expect(pantryInput?.getAttribute('list')).toBe(datalist?.id);

    const initialValues = Array.from(
      datalist!.querySelectorAll('option'),
      (option) => option.value,
    );
    expect(initialValues).toEqual(['jajka', 'mąka']);

    currentSuggestions = ['cebula', '<b>ryż</b>'];
    pantryInput!.dispatchEvent(new Event('focus'));

    const updatedOptions = Array.from(datalist!.querySelectorAll('option'));
    expect(updatedOptions.map((option) => option.value)).toEqual([
      'cebula',
      '<b>ryż</b>',
    ]);
    expect(datalist?.querySelector('b')).toBeNull();
  });

  it('shows trimmed status message in role="status" on success and hides it on typing, error, or clearStatus', () => {
    const container = document.createElement('div');
    const onAdd = vi
      .fn<(text: string) => string | null>()
      .mockReturnValueOnce(null)
      .mockReturnValueOnce(null)
      .mockReturnValueOnce('To już jest na liście.')
      .mockReturnValueOnce(null);

    const handle = renderCustomItemForm(container, onAdd);
    const input = container.querySelector<HTMLInputElement>('input');
    const status = container.querySelector<HTMLElement>('[role="status"]');

    expect(status).not.toBeNull();
    expect(status?.hidden).toBe(true);

    input!.value = '  <b>kawa</b>  ';
    submitForm(container);

    expect(status?.hidden).toBe(false);
    expect(status?.textContent).toBe('Dopisano: <b>kawa</b>.');
    expect(status?.querySelector('b')).toBeNull();

    input!.value = 'h';
    input!.dispatchEvent(new Event('input', { bubbles: true }));
    expect(status?.hidden).toBe(true);
    expect(status?.textContent).toBe('');

    input!.value = 'herbata';
    submitForm(container);
    expect(status?.hidden).toBe(false);
    expect(status?.textContent).toBe('Dopisano: herbata.');

    input!.value = 'herbata';
    submitForm(container);
    expect(status?.hidden).toBe(true);
    expect(status?.textContent).toBe('');

    input!.value = 'cukier';
    submitForm(container);
    expect(status?.hidden).toBe(false);
    expect(status?.textContent).toBe('Dopisano: cukier.');

    handle.clearStatus();
    expect(status?.hidden).toBe(true);
    expect(status?.textContent).toBe('');
  });
});
