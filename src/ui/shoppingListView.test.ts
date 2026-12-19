// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { ShoppingItem } from '../domain/shoppingList';
import { renderShoppingList } from './shoppingListView';

describe('renderShoppingList', () => {
  it('renders heading, empty message, and hides clear button when no dishes or custom items exist', () => {
    const container = document.createElement('div');

    renderShoppingList(container, [], 0, [], {
      onToggleBought: vi.fn(),
      onClear: vi.fn(),
      onRemoveCustom: vi.fn(),
    });

    expect(container.querySelector('h2')?.textContent).toBe('Lista zakupów');
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Zaznacz dania na karcie albo dopisz coś poniżej.',
    );
    expect(container.querySelector('.shopping-list-clear')).toBeNull();
    expect(container.querySelector('.shopping-list-summary')).toBeNull();
    expect(container.querySelector('.shopping-list-progress')).toBeNull();
    expect(container.querySelector('ul')).toBeNull();
  });

  it('renders no-ingredients message and clear button when selected dishes have no ingredients', () => {
    const container = document.createElement('div');
    const onClear = vi.fn();

    renderShoppingList(container, [], 2, [], {
      onToggleBought: vi.fn(),
      onClear,
      onRemoveCustom: vi.fn(),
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

  it('renders custom-only list without selected-dishes summary and with clear button', () => {
    const container = document.createElement('div');
    const onClear = vi.fn();
    const onRemoveCustom = vi.fn();
    const items: ShoppingItem[] = [
      {
        key: 'papier toaletowy',
        label: 'papier toaletowy',
        amountText: '',
        dishNames: [],
        isCustom: true,
      },
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '250 g',
        dishNames: [],
        isCustom: true,
      },
    ];

    renderShoppingList(container, items, 0, ['kawa'], {
      onToggleBought: vi.fn(),
      onClear,
      onRemoveCustom,
    });

    expect(container.querySelector('.shopping-list-summary')).toBeNull();
    expect(container.querySelector('.shopping-list-progress')?.textContent).toBe(
      'Kupione: 1 z 2',
    );
    expect(container.querySelector('.shopping-list-clear')?.textContent).toBe(
      'Wyczyść listę',
    );

    const listItems = container.querySelectorAll('ul > li');
    expect(listItems).toHaveLength(2);
    expect(listItems[0].querySelector('.shopping-list-dishes')).toBeNull();
    expect(listItems[0].querySelector('.shopping-list-amount')).toBeNull();
    expect(listItems[1].querySelector('.shopping-list-amount')?.textContent).toBe(
      '250 g',
    );

    const removeButton = listItems[0].querySelector<HTMLButtonElement>(
      '.shopping-list-remove',
    );
    expect(removeButton?.textContent).toBe('Usuń');
    expect(removeButton?.getAttribute('aria-label')).toBe(
      'Usuń z listy: papier toaletowy',
    );
    expect(listItems[0].querySelector('label')?.contains(removeButton)).toBe(
      false,
    );

    removeButton?.click();
    expect(onRemoveCustom).toHaveBeenCalledWith('papier toaletowy');
  });

  it('renders selected count, bought counter, clear button, amounts, and checkboxes in labels keeping item order', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '5 szt.',
        dishNames: ['Jajecznica na maśle', 'Naleśniki z serem'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        dishNames: ['Jajecznica na maśle'],
        isCustom: true,
      },
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '250 ml + 1 szklanka',
        dishNames: ['Naleśniki z serem'],
        isCustom: false,
      },
    ];

    renderShoppingList(container, items, 2, ['jajka', 'nieistniejący'], {
      onToggleBought: vi.fn(),
      onClear: vi.fn(),
      onRemoveCustom: vi.fn(),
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
    expect(listItems[0].querySelector('.shopping-list-remove')).toBeNull();
    expect(listItems[1].classList.contains('shopping-list-item--bought')).toBe(
      false,
    );
    expect(listItems[1].querySelector('.shopping-list-remove')).not.toBeNull();
    expect(listItems[2].classList.contains('shopping-list-item--bought')).toBe(
      false,
    );
    expect(listItems[2].querySelector('.shopping-list-remove')).toBeNull();

    const firstLabel = listItems[0].querySelector('label');
    const firstCheckbox = firstLabel?.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    const firstIngredient = firstLabel?.querySelector('.shopping-list-ingredient');
    const firstAmount = firstLabel?.querySelector('.shopping-list-amount');
    expect(firstLabel).not.toBeNull();
    expect(firstCheckbox?.checked).toBe(true);
    expect(firstCheckbox?.dataset.itemKey).toBe('jajka');
    expect(firstIngredient?.textContent).toBe('jajka');
    expect(firstAmount?.textContent).toBe('5 szt.');
    expect(firstIngredient?.nextElementSibling).toBe(firstAmount);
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
    expect(listItems[1].querySelector('.shopping-list-amount')).toBeNull();
    expect(listItems[1].querySelector('.shopping-list-dishes')?.textContent).toBe(
      'Jajecznica na maśle',
    );

    const thirdIngredient = listItems[2].querySelector('.shopping-list-ingredient');
    const thirdAmount = listItems[2].querySelector('.shopping-list-amount');
    expect(thirdIngredient?.textContent).toBe('mleko');
    expect(thirdAmount?.textContent).toBe('250 ml + 1 szklanka');
    expect(thirdIngredient?.nextElementSibling).toBe(thirdAmount);
  });

  it('calls onToggleBought with item key and new checked state on checkbox change', () => {
    const container = document.createElement('div');
    const onToggleBought = vi.fn();
    const items: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    renderShoppingList(container, items, 1, ['masło'], {
      onToggleBought,
      onClear: vi.fn(),
      onRemoveCustom: vi.fn(),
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

  it('does not toggle checkbox when clicking remove button on custom item', () => {
    const container = document.createElement('div');
    const onToggleBought = vi.fn();
    const onRemoveCustom = vi.fn();
    const items: ShoppingItem[] = [
      { key: 'kawa', label: 'kawa', amountText: '', dishNames: [], isCustom: true },
    ];

    renderShoppingList(container, items, 0, [], {
      onToggleBought,
      onClear: vi.fn(),
      onRemoveCustom,
    });

    container.querySelector<HTMLButtonElement>('.shopping-list-remove')?.click();

    expect(onRemoveCustom).toHaveBeenCalledWith('kawa');
    expect(onToggleBought).not.toHaveBeenCalled();
  });

  it('calls onClear when clear button is clicked', () => {
    const container = document.createElement('div');
    const onClear = vi.fn();
    const items: ShoppingItem[] = [
      {
        key: 'sól',
        label: 'sól',
        amountText: '',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    renderShoppingList(container, items, 1, [], {
      onToggleBought: vi.fn(),
      onClear,
      onRemoveCustom: vi.fn(),
    });

    container.querySelector<HTMLButtonElement>('.shopping-list-clear')?.click();
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('replaces previous content when rendered again', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      {
        key: 'sól',
        label: 'sól',
        amountText: '1 łyżeczka',
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    renderShoppingList(container, items, 1, ['sól']);
    renderShoppingList(container, [], 0, []);

    expect(container.querySelector('ul')).toBeNull();
    expect(container.querySelector('.shopping-list-clear')).toBeNull();
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Zaznacz dania na karcie albo dopisz coś poniżej.',
    );
  });

  it('inserts text safely without parsing HTML', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      {
        key: '<b>sól</b>',
        label: '<b>sól</b>',
        amountText: '<i>500 g</i>',
        dishNames: ['<img src=x onerror=alert(1)>'],
        isCustom: true,
      },
    ];

    renderShoppingList(container, items, 1, []);

    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('i')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.shopping-list-ingredient')?.textContent).toBe(
      '<b>sól</b>',
    );
    expect(container.querySelector('.shopping-list-amount')?.textContent).toBe(
      '<i>500 g</i>',
    );
    expect(container.querySelector('.shopping-list-dishes')?.textContent).toBe(
      '<img src=x onerror=alert(1)>',
    );
    expect(
      container
        .querySelector('.shopping-list-remove')
        ?.getAttribute('aria-label'),
    ).toBe('Usuń z listy: <b>sól</b>');
  });
});
