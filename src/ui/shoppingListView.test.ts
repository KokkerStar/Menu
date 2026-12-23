// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { ShoppingItem } from '../domain/shoppingList';
import { renderShoppingList } from './shoppingListView';

describe('renderShoppingList', () => {
  it('renders empty message without h2 heading and hides clear button when no dishes or custom items exist', () => {
    const container = document.createElement('div');

    renderShoppingList(container, [], 0, [], {
      onToggleBought: vi.fn(),
      onClear: vi.fn(),
      onRemoveCustom: vi.fn(),
    });

    expect(container.querySelector('h2')).toBeNull();
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Zaznacz dania na karcie, dodaj je do planu tygodnia albo kliknij „Dopisz do listy”.',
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

    expect(container.querySelector('h2')).toBeNull();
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
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: [],
        isCustom: true,
      },
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '250 g',
        quantities: [{ value: 250, unit: 'g' }],
        hasUnspecifiedAmount: false,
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
        quantities: [{ value: 5, unit: 'szt' }],
        hasUnspecifiedAmount: false,
        dishNames: ['Jajecznica na maśle', 'Naleśniki z serem'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: ['Jajecznica na maśle'],
        isCustom: true,
      },
      {
        key: 'mleko',
        label: 'mleko',
        amountText: '250 ml + 1 szklanka',
        quantities: [
          { value: 250, unit: 'ml' },
          { value: 1, unit: 'szklanka' },
        ],
        hasUnspecifiedAmount: false,
        dishNames: ['Naleśniki z serem'],
        isCustom: false,
      },
    ];

    renderShoppingList(container, items, 2, ['jajka', 'nieistniejący'], {
      onToggleBought: vi.fn(),
      onClear: vi.fn(),
      onRemoveCustom: vi.fn(),
    });

    expect(container.querySelector('h2')).toBeNull();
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
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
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
      {
        key: 'kawa',
        label: 'kawa',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: [],
        isCustom: true,
      },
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
        quantities: [],
        hasUnspecifiedAmount: true,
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
        quantities: [{ value: 1, unit: 'lyzeczka' }],
        hasUnspecifiedAmount: false,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    renderShoppingList(container, items, 1, ['sól']);
    renderShoppingList(container, [], 0, []);

    expect(container.querySelector('ul')).toBeNull();
    expect(container.querySelector('.shopping-list-clear')).toBeNull();
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Zaznacz dania na karcie, dodaj je do planu tygodnia albo kliknij „Dopisz do listy”.',
    );
  });

  it('inserts text safely without parsing HTML', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      {
        key: '<b>sól</b>',
        label: '<b>sól</b>',
        amountText: '<i>500 g</i>',
        quantities: [{ value: 500, unit: 'g' }],
        hasUnspecifiedAmount: false,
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

  it('renders atHome section under the shopping list without checkboxes and excludes it from bought counter', () => {
    const container = document.createElement('div');
    const toBuy: ShoppingItem[] = [
      {
        key: 'masło',
        label: 'masło',
        amountText: '20 g',
        quantities: [{ value: 20, unit: 'g' }],
        hasUnspecifiedAmount: false,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
      {
        key: 'szczypiorek',
        label: 'szczypiorek',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];
    const atHome: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '3 szt.',
        quantities: [{ value: 3, unit: 'szt' }],
        hasUnspecifiedAmount: false,
        dishNames: ['Jajecznica', 'Naleśniki'],
        isCustom: false,
      },
      {
        key: 'sól',
        label: 'sól',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    renderShoppingList(
      container,
      toBuy,
      2,
      ['masło', 'jajka'],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
        onMoveBoughtToPantry: vi.fn(),
      },
      { atHome },
    );

    expect(container.querySelector('.shopping-list-progress')?.textContent).toBe(
      'Kupione: 1 z 2',
    );
    expect(container.querySelectorAll('.shopping-list-items > li')).toHaveLength(
      2,
    );

    const atHomeSection = container.querySelector('.shopping-list-at-home');
    expect(atHomeSection).not.toBeNull();
    expect(
      atHomeSection?.querySelector('.shopping-list-at-home-heading')
        ?.textContent,
    ).toBe('Masz w domu');
    expect(atHomeSection?.querySelector('input[type="checkbox"]')).toBeNull();
    expect(atHomeSection?.querySelector('button')).toBeNull();

    const atHomeItems = atHomeSection?.querySelectorAll(
      '.shopping-list-at-home-item',
    );
    expect(atHomeItems).toHaveLength(2);
    expect(
      atHomeItems?.[0].querySelector('.shopping-list-ingredient')?.textContent,
    ).toBe('jajka');
    expect(
      atHomeItems?.[0].querySelector('.shopping-list-amount')?.textContent,
    ).toBe('3 szt.');
    expect(
      atHomeItems?.[0].querySelector('.shopping-list-dishes')?.textContent,
    ).toBe('Jajecznica, Naleśniki');

    expect(
      atHomeItems?.[1].querySelector('.shopping-list-ingredient')?.textContent,
    ).toBe('sól');
    expect(atHomeItems?.[1].querySelector('.shopping-list-amount')).toBeNull();
    expect(
      atHomeItems?.[1].querySelector('.shopping-list-dishes')?.textContent,
    ).toBe('Jajecznica');

    const toBuyList = container.querySelector('.shopping-list-items');
    expect(
      toBuyList &&
        atHomeSection &&
        Boolean(
          toBuyList.compareDocumentPosition(atHomeSection) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ),
    ).toBe(true);
  });

  it('renders all-at-home message, keeps clear button, hides progress and move button when toBuy is empty and atHome is non-empty', () => {
    const container = document.createElement('div');
    const onClear = vi.fn();
    const atHome: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '3 szt.',
        quantities: [{ value: 3, unit: 'szt' }],
        hasUnspecifiedAmount: false,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    renderShoppingList(
      container,
      [],
      1,
      ['jajka'],
      {
        onToggleBought: vi.fn(),
        onClear,
        onRemoveCustom: vi.fn(),
        onMoveBoughtToPantry: vi.fn(),
      },
      { atHome },
    );

    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Masz w domu wszystko z tej listy.',
    );
    expect(container.querySelector('.shopping-list-clear')?.textContent).toBe(
      'Wyczyść listę',
    );
    expect(container.querySelector('.shopping-list-progress')).toBeNull();
    expect(container.querySelector('.shopping-list-items')).toBeNull();
    expect(
      container.querySelector('.shopping-list-move-to-pantry'),
    ).toBeNull();
    expect(
      container.querySelector('.shopping-list-at-home-heading')?.textContent,
    ).toBe('Masz w domu');
    expect(
      container.querySelectorAll('.shopping-list-at-home-item'),
    ).toHaveLength(1);

    container.querySelector<HTMLButtonElement>('.shopping-list-clear')?.click();
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('shows move-to-pantry button only when at least one toBuy item is bought and triggers callback on click', () => {
    const container = document.createElement('div');
    const onMoveBoughtToPantry = vi.fn();
    const toBuy: ShoppingItem[] = [
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];
    const atHome: ShoppingItem[] = [
      {
        key: 'jajka',
        label: 'jajka',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    renderShoppingList(
      container,
      toBuy,
      1,
      ['jajka'],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
        onMoveBoughtToPantry,
      },
      { atHome },
    );
    expect(
      container.querySelector('.shopping-list-move-to-pantry'),
    ).toBeNull();

    renderShoppingList(
      container,
      toBuy,
      1,
      ['masło'],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
        onMoveBoughtToPantry,
      },
      { atHome },
    );
    const moveButton = container.querySelector<HTMLButtonElement>(
      '.shopping-list-move-to-pantry',
    );
    expect(moveButton?.textContent).toBe('Przenieś kupione do domu');
    moveButton?.click();
    expect(onMoveBoughtToPantry).toHaveBeenCalledTimes(1);
  });

  it('renders error alert with role="alert" when errorMessage is provided and hides it when null', () => {
    const container = document.createElement('div');
    const toBuy: ShoppingItem[] = [
      {
        key: 'masło',
        label: 'masło',
        amountText: '',
        quantities: [],
        hasUnspecifiedAmount: true,
        dishNames: ['Jajecznica'],
        isCustom: false,
      },
    ];

    renderShoppingList(
      container,
      toBuy,
      1,
      ['masło'],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
      },
      { errorMessage: 'Nie udało się zapisać listy w przeglądarce.' },
    );

    const alert = container.querySelector('.shopping-list-error');
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toBe(
      'Nie udało się zapisać listy w przeglądarce.',
    );

    renderShoppingList(
      container,
      toBuy,
      1,
      ['masło'],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
      },
      { errorMessage: null },
    );
    expect(container.querySelector('.shopping-list-error')).toBeNull();
  });

  it('does not render atHome section when atHome is empty and escapes HTML in atHome items', () => {
    const container = document.createElement('div');
    const atHome: ShoppingItem[] = [
      {
        key: '<b>jajka</b>',
        label: '<b>jajka</b>',
        amountText: '<i>3 szt.</i>',
        quantities: [{ value: 3, unit: 'szt' }],
        hasUnspecifiedAmount: false,
        dishNames: ['<img src=x onerror=alert(1)>'],
        isCustom: false,
      },
    ];

    renderShoppingList(container, [], 1, [], undefined, { atHome: [] });
    expect(container.querySelector('.shopping-list-at-home')).toBeNull();

    renderShoppingList(container, [], 1, [], undefined, { atHome });
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('i')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(
      container.querySelector('.shopping-list-at-home .shopping-list-ingredient')
        ?.textContent,
    ).toBe('<b>jajka</b>');
    expect(
      container.querySelector('.shopping-list-at-home .shopping-list-amount')
        ?.textContent,
    ).toBe('<i>3 szt.</i>');
    expect(
      container.querySelector('.shopping-list-at-home .shopping-list-dishes')
        ?.textContent,
    ).toBe('<img src=x onerror=alert(1)>');
  });

  it('shows planned slot count line next to selected count and hides clear button when only planned items exist', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      {
        key: 'makaron',
        label: 'makaron',
        amountText: '1 kg',
        quantities: [{ value: 1000, unit: 'g' }],
        hasUnspecifiedAmount: false,
        dishNames: ['Spaghetti ×2'],
        isCustom: false,
      },
    ];

    renderShoppingList(
      container,
      items,
      0,
      [],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
      },
      { plannedSlotCount: 2 },
    );

    expect(
      container.querySelector('.shopping-list-plan-summary')?.textContent,
    ).toBe('Z planu tygodnia: 2');
    expect(container.querySelectorAll('.shopping-list-summary')).toHaveLength(1);
    expect(container.querySelector('.shopping-list-clear')).toBeNull();
    expect(container.querySelector('.shopping-list-dishes')?.textContent).toBe(
      'Spaghetti ×2',
    );

    renderShoppingList(
      container,
      items,
      1,
      [],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
      },
      { plannedSlotCount: 2 },
    );

    const summaries = Array.from(
      container.querySelectorAll('.shopping-list-summary'),
      (el) => el.textContent,
    );
    expect(summaries).toEqual(['Wybrane dania: 1', 'Z planu tygodnia: 2']);
    expect(container.querySelector('.shopping-list-clear')).not.toBeNull();
  });

  it('shows clear button when planned items and custom items coexist, and shows no-ingredients message when planned dishes have no ingredients', () => {
    const container = document.createElement('div');
    const customItem: ShoppingItem = {
      key: 'kawa',
      label: 'kawa',
      amountText: '',
      quantities: [],
      hasUnspecifiedAmount: true,
      dishNames: [],
      isCustom: true,
    };

    renderShoppingList(
      container,
      [customItem],
      0,
      [],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
      },
      { plannedSlotCount: 3 },
    );

    expect(
      container.querySelector('.shopping-list-plan-summary')?.textContent,
    ).toBe('Z planu tygodnia: 3');
    expect(container.querySelector('.shopping-list-clear')).not.toBeNull();

    renderShoppingList(
      container,
      [],
      0,
      [],
      {
        onToggleBought: vi.fn(),
        onClear: vi.fn(),
        onRemoveCustom: vi.fn(),
      },
      { plannedSlotCount: 1 },
    );

    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Wybrane dania nie mają składników.',
    );
    expect(container.querySelector('.shopping-list-clear')).toBeNull();
  });
});
