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
});
