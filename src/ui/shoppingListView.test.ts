// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { ShoppingItem } from '../domain/shoppingList';
import { renderShoppingList } from './shoppingListView';

describe('renderShoppingList', () => {
  it('renders heading, empty message, and hides clear button when no dishes are selected', () => {
    const container = document.createElement('div');

    renderShoppingList(container, [], 0, [], {
      onToggleBought: vi.fn(),
      onClear: vi.fn(),
    });

    expect(container.querySelector('h2')?.textContent).toBe('Lista zakupów');
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Zaznacz dania na karcie, a ich składniki pojawią się tutaj.',
    );
    expect(container.querySelector('.shopping-list-clear')).toBeNull();
    expect(container.querySelector('.shopping-list-progress')).toBeNull();
    expect(container.querySelector('ul')).toBeNull();
  });

  it('renders no-ingredients message and clear button when selected dishes have no ingredients', () => {
    const container = document.createElement('div');
    const onClear = vi.fn();

    renderShoppingList(container, [], 2, [], {
      onToggleBought: vi.fn(),
      onClear,
    });

    expect(container.querySelector('h2')?.textContent).toBe('Lista zakupów');
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Wybrane dania nie mają składników.',
    );
    expect(container.querySelector('ul')).toBeNull();

    const clearButton = container.querySelector<HTMLButtonElement>(
      '.shopping-list-clear',
    );
    expect(clearButton?.textContent).toBe('Wyczyść listę');
    clearButton?.click();
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('renders selected count, bought counter, clear button, and checkboxes in labels keeping item order', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        dishNames: ['Jajecznica na maśle', 'Naleśniki z serem'],
      },
      {
        key: 'masło',
        label: 'masło',
        dishNames: ['Jajecznica na maśle'],
      },
      {
        key: 'mleko',
        label: 'mleko',
        dishNames: ['Naleśniki z serem'],
      },
    ];

    renderShoppingList(container, items, 2, ['jajka', 'nieistniejący'], {
      onToggleBought: vi.fn(),
      onClear: vi.fn(),
    });

    expect(container.querySelector('h2')?.textContent).toBe('Lista zakupów');
    expect(container.querySelector('.shopping-list-clear')?.textContent).toBe(
      'Wyczyść listę',
    );
    expect(container.querySelector('.shopping-list-summary')?.textContent).toBe(
      'Wybrane dania: 2',
    );
    expect(container.querySelector('.shopping-list-progress')?.textContent).toBe(
      'Kupione: 1 z 3',
    );

    const listItems = container.querySelectorAll('ul > li');
    expect(listItems).toHaveLength(3);

    expect(listItems[0].classList.contains('shopping-list-item--bought')).toBe(
      true,
    );
    expect(listItems[1].classList.contains('shopping-list-item--bought')).toBe(
      false,
    );
    expect(listItems[2].classList.contains('shopping-list-item--bought')).toBe(
      false,
    );

    const firstLabel = listItems[0].querySelector('label');
    const firstCheckbox = firstLabel?.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    expect(firstLabel).not.toBeNull();
    expect(firstCheckbox?.checked).toBe(true);
    expect(firstCheckbox?.dataset.itemKey).toBe('jajka');
    expect(
      firstLabel?.querySelector('.shopping-list-ingredient')?.textContent,
    ).toBe('jajka');
    expect(firstLabel?.querySelector('.shopping-list-dishes')?.textContent).toBe(
      'Jajecznica na maśle, Naleśniki z serem',
    );

    const secondCheckbox = listItems[1].querySelector<HTMLInputElement>(
      'label input[type="checkbox"]',
    );
    expect(secondCheckbox?.checked).toBe(false);
    expect(
      listItems[1].querySelector('.shopping-list-ingredient')?.textContent,
    ).toBe('masło');
    expect(listItems[1].querySelector('.shopping-list-dishes')?.textContent).toBe(
      'Jajecznica na maśle',
    );
  });

  it('calls onToggleBought with item key and new checked state on checkbox change', () => {
    const container = document.createElement('div');
    const onToggleBought = vi.fn();
    const items: ShoppingItem[] = [
      { key: 'jajka', label: 'jajka', dishNames: ['Jajecznica'] },
      { key: 'masło', label: 'masło', dishNames: ['Jajecznica'] },
    ];

    renderShoppingList(container, items, 1, ['masło'], {
      onToggleBought,
      onClear: vi.fn(),
    });

    const checkboxes = container.querySelectorAll<HTMLInputElement>(
      '.shopping-list-checkbox',
    );

    checkboxes[0].checked = true;
    checkboxes[0].dispatchEvent(new Event('change'));
    expect(onToggleBought).toHaveBeenCalledWith('jajka', true);

    checkboxes[1].checked = false;
    checkboxes[1].dispatchEvent(new Event('change'));
    expect(onToggleBought).toHaveBeenCalledWith('masło', false);
  });

  it('calls onClear when clear button is clicked', () => {
    const container = document.createElement('div');
    const onClear = vi.fn();
    const items: ShoppingItem[] = [
      { key: 'sól', label: 'sól', dishNames: ['Jajecznica'] },
    ];

    renderShoppingList(container, items, 1, [], {
      onToggleBought: vi.fn(),
      onClear,
    });

    container.querySelector<HTMLButtonElement>('.shopping-list-clear')?.click();
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('replaces previous content when rendered again', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      { key: 'sól', label: 'sól', dishNames: ['Jajecznica'] },
    ];

    renderShoppingList(container, items, 1, ['sól']);
    renderShoppingList(container, [], 0, []);

    expect(container.querySelector('ul')).toBeNull();
    expect(container.querySelector('.shopping-list-clear')).toBeNull();
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Zaznacz dania na karcie, a ich składniki pojawią się tutaj.',
    );
  });

  it('inserts text safely without parsing HTML', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      {
        key: '<b>sól</b>',
        label: '<b>sól</b>',
        dishNames: ['<img src=x onerror=alert(1)>'],
      },
    ];

    renderShoppingList(container, items, 1, []);

    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.shopping-list-ingredient')?.textContent).toBe(
      '<b>sól</b>',
    );
    expect(container.querySelector('.shopping-list-dishes')?.textContent).toBe(
      '<img src=x onerror=alert(1)>',
    );
  });
});
