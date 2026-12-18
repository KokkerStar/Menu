import type { ShoppingItem } from '../domain/shoppingList';

const EMPTY_SELECTION_MESSAGE =
  'Zaznacz dania na karcie, a ich składniki pojawią się tutaj.';
const NO_INGREDIENTS_MESSAGE = 'Wybrane dania nie mają składników.';

export function renderShoppingList(
  container: HTMLElement,
  items: ShoppingItem[],
  selectedCount: number,
): void {
  const heading = document.createElement('h2');
  heading.className = 'shopping-list-heading';
  heading.textContent = 'Lista zakupów';

  if (selectedCount <= 0) {
    const empty = document.createElement('p');
    empty.className = 'shopping-list-empty';
    empty.textContent = EMPTY_SELECTION_MESSAGE;
    container.replaceChildren(heading, empty);
    return;
  }

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'shopping-list-empty';
    empty.textContent = NO_INGREDIENTS_MESSAGE;
    container.replaceChildren(heading, empty);
    return;
  }

  const summary = document.createElement('p');
  summary.className = 'shopping-list-summary';
  summary.textContent = `Wybrane dania: ${selectedCount}`;

  const list = document.createElement('ul');
  list.className = 'shopping-list-items';

  for (const item of items) {
    const li = document.createElement('li');
    li.className = 'shopping-list-item';

    const ingredient = document.createElement('span');
    ingredient.className = 'shopping-list-ingredient';
    ingredient.textContent = item.label;

    const dishes = document.createElement('span');
    dishes.className = 'shopping-list-dishes';
    dishes.textContent = item.dishNames.join(', ');

    li.append(ingredient, document.createTextNode(' '), dishes);
    list.append(li);
  }

  container.replaceChildren(heading, summary, list);
}
