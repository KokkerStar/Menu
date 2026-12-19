import type { ShoppingItem } from '../domain/shoppingList';

const EMPTY_SELECTION_MESSAGE =
  'Zaznacz dania na karcie, a ich składniki pojawią się tutaj.';
const NO_INGREDIENTS_MESSAGE = 'Wybrane dania nie mają składników.';

export type ShoppingListHandlers = {
  onToggleBought: (key: string, isBought: boolean) => void;
  onClear: () => void;
};

export function renderShoppingList(
  container: HTMLElement,
  items: ShoppingItem[],
  selectedCount: number,
  bought: string[] = [],
  handlers?: ShoppingListHandlers,
): void {
  const header = document.createElement('div');
  header.className = 'shopping-list-header';

  const heading = document.createElement('h2');
  heading.className = 'shopping-list-heading';
  heading.textContent = 'Lista zakupów';
  header.append(heading);

  if (selectedCount > 0) {
    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'shopping-list-clear';
    clearButton.textContent = 'Wyczyść listę';
    clearButton.addEventListener('click', () => {
      handlers?.onClear();
    });
    header.append(clearButton);
  }

  if (selectedCount <= 0) {
    const empty = document.createElement('p');
    empty.className = 'shopping-list-empty';
    empty.textContent = EMPTY_SELECTION_MESSAGE;
    container.replaceChildren(header, empty);
    return;
  }

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'shopping-list-empty';
    empty.textContent = NO_INGREDIENTS_MESSAGE;
    container.replaceChildren(header, empty);
    return;
  }

  const boughtSet = new Set(bought);
  const boughtCount = items.filter((item) => boughtSet.has(item.key)).length;

  const meta = document.createElement('div');
  meta.className = 'shopping-list-meta';

  const summary = document.createElement('p');
  summary.className = 'shopping-list-summary';
  summary.textContent = `Wybrane dania: ${selectedCount}`;

  const progress = document.createElement('p');
  progress.className = 'shopping-list-progress';
  progress.textContent = `Kupione: ${boughtCount} z ${items.length}`;

  meta.append(summary, progress);

  const list = document.createElement('ul');
  list.className = 'shopping-list-items';

  for (const item of items) {
    const isBought = boughtSet.has(item.key);

    const li = document.createElement('li');
    li.className = isBought
      ? 'shopping-list-item shopping-list-item--bought'
      : 'shopping-list-item';

    const label = document.createElement('label');
    label.className = 'shopping-list-item-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'shopping-list-checkbox';
    checkbox.checked = isBought;
    checkbox.dataset.itemKey = item.key;
    checkbox.addEventListener('change', () => {
      handlers?.onToggleBought(item.key, checkbox.checked);
    });

    const content = document.createElement('span');
    content.className = 'shopping-list-item-content';

    const ingredient = document.createElement('span');
    ingredient.className = 'shopping-list-ingredient';
    ingredient.textContent = item.label;

    const dishes = document.createElement('span');
    dishes.className = 'shopping-list-dishes';
    dishes.textContent = item.dishNames.join(', ');

    content.append(ingredient, document.createTextNode(' '), dishes);
    label.append(checkbox, content);
    li.append(label);
    list.append(li);
  }

  container.replaceChildren(header, meta, list);
}
