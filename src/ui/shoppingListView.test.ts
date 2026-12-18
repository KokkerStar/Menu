// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { ShoppingItem } from '../domain/shoppingList';
import { renderShoppingList } from './shoppingListView';

describe('renderShoppingList', () => {
  it('renders heading and empty selection message when no dishes are selected', () => {
    const container = document.createElement('div');

    renderShoppingList(container, [], 0);

    expect(container.querySelector('h2')?.textContent).toBe('Lista zakupów');
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Zaznacz dania na karcie, a ich składniki pojawią się tutaj.',
    );
    expect(container.querySelector('ul')).toBeNull();
  });

  it('renders no-ingredients message when selected dishes have no ingredients', () => {
    const container = document.createElement('div');

    renderShoppingList(container, [], 2);

    expect(container.querySelector('h2')?.textContent).toBe('Lista zakupów');
    expect(container.querySelector('.shopping-list-empty')?.textContent).toBe(
      'Wybrane dania nie mają składników.',
    );
    expect(container.querySelector('ul')).toBeNull();
  });

  it('renders selected count and ul list with ingredients and dish names', () => {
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
    ];

    renderShoppingList(container, items, 2);

    expect(container.querySelector('h2')?.textContent).toBe('Lista zakupów');
    expect(container.querySelector('.shopping-list-summary')?.textContent).toBe(
      'Wybrane dania: 2',
    );

    const listItems = container.querySelectorAll('ul > li');
    expect(listItems).toHaveLength(2);
    expect(
      listItems[0].querySelector('.shopping-list-ingredient')?.textContent,
    ).toBe('jajka');
    expect(listItems[0].querySelector('.shopping-list-dishes')?.textContent).toBe(
      'Jajecznica na maśle, Naleśniki z serem',
    );
    expect(
      listItems[1].querySelector('.shopping-list-ingredient')?.textContent,
    ).toBe('masło');
    expect(listItems[1].querySelector('.shopping-list-dishes')?.textContent).toBe(
      'Jajecznica na maśle',
    );
  });

  it('replaces previous content when rendered again', () => {
    const container = document.createElement('div');
    const items: ShoppingItem[] = [
      { key: 'sól', label: 'sól', dishNames: ['Jajecznica'] },
    ];

    renderShoppingList(container, items, 1);
    renderShoppingList(container, [], 0);

    expect(container.querySelector('ul')).toBeNull();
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

    renderShoppingList(container, items, 1);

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
