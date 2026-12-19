import type { ShoppingItem } from '../domain/shoppingList';

const EMPTY_SELECTION_MESSAGE =
  'Zaznacz dania na karcie albo dopisz coś poniżej.';
const NO_INGREDIENTS_MESSAGE = 'Wybrane dania nie mają składników.';

export type ShoppingListHandlers = {
  onToggleBought: (key: string, isBought: boolean) => void;
  onClear: () => void;
  onRemoveCustom: (key: string) => void;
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

  const hasCustom = items.some((item) => item.isCustom);

  if (selectedCount > 0 || hasCustom) {
    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'shopping-list-clear';
    clearButton.textContent = 'Wyczyść listę';
    clearButton.addEventListener('click', () => {
      handlers?.onClear();
    });
    header.append(clearButton);
  }

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'shopping-list-empty';
    empty.textContent =
      selectedCount > 0 ? NO_INGREDIENTS_MESSAGE : EMPTY_SELECTION_MESSAGE;
    container.replaceChildren(header, empty);
    return;
  }

  const boughtSet = new Set(bought);
  const boughtCount = items.filter((item) => boughtSet.has(item.key)).length;

  const meta = document.createElement('div');
  meta.className = 'shopping-list-meta';

  if (selectedCount > 0) {
    const summary = document.createElement('p');
    summary.className = 'shopping-list-summary';
    summary.textContent = `Wybrane dania: ${selectedCount}`;
    meta.append(summary);
  }

  const progress = document.createElement('p');
  progress.className = 'shopping-list-progress';
  progress.textContent = `Kupione: ${boughtCount} z ${items.length}`;

  meta.append(progress);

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

    const main = document.createElement('span');
    main.className = 'shopping-list-main';

    const ingredient = document.createElement('span');
    ingredient.className = 'shopping-list-ingredient';
    ingredient.textContent = item.label;

    main.append(ingredient);

    if (item.amountText.length > 0) {
      const amount = document.createElement('span');
      amount.className = 'shopping-list-amount';
      amount.textContent = item.amountText;
      main.append(document.createTextNode(' '), amount);
    }

    content.append(main);

    if (item.dishNames.length > 0) {
      const dishes = document.createElement('span');
      dishes.className = 'shopping-list-dishes';
      dishes.textContent = item.dishNames.join(', ');
      content.append(document.createTextNode(' '), dishes);
    }

    label.append(checkbox, content);
    li.append(label);

    if (item.isCustom) {
      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.className = 'shopping-list-remove';
      removeButton.textContent = 'Usuń';
      removeButton.setAttribute('aria-label', `Usuń z listy: ${item.label}`);
      removeButton.addEventListener('click', () => {
        handlers?.onRemoveCustom(item.key);
      });
      li.append(removeButton);
    }

    list.append(li);
  }

  container.replaceChildren(header, meta, list);
}
