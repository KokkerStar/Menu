import type { ShoppingItem } from '../domain/shoppingList';

const EMPTY_SELECTION_MESSAGE =
  'Zaznacz dania na karcie, dodaj je do planu tygodnia albo kliknij „Dopisz do listy”.';
const NO_INGREDIENTS_MESSAGE = 'Wybrane dania nie mają składników.';
const ALL_AT_HOME_MESSAGE = 'Masz w domu wszystko z tej listy.';
const AT_HOME_HEADING = 'Masz w domu';
const MOVE_TO_PANTRY_BUTTON_TEXT = 'Przenieś kupione do domu';

export type ShoppingListHandlers = {
  onToggleBought: (key: string, isBought: boolean) => void;
  onClear: () => void;
  onRemoveCustom: (key: string) => void;
  onMoveBoughtToPantry?: () => void;
};

export type ShoppingListOptions = {
  atHome?: ShoppingItem[];
  errorMessage?: string | null;
  plannedSlotCount?: number;
};

function createItemContent(item: ShoppingItem): HTMLSpanElement {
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

  return content;
}

function createAtHomeSection(atHome: ShoppingItem[]): HTMLDivElement {
  const section = document.createElement('div');
  section.className = 'shopping-list-at-home';

  const heading = document.createElement('h3');
  heading.className = 'shopping-list-at-home-heading';
  heading.textContent = AT_HOME_HEADING;

  const list = document.createElement('ul');
  list.className = 'shopping-list-at-home-items';

  for (const item of atHome) {
    const li = document.createElement('li');
    li.className = 'shopping-list-at-home-item';
    li.append(createItemContent(item));
    list.append(li);
  }

  section.append(heading, list);
  return section;
}

function createErrorAlert(errorMessage: string): HTMLParagraphElement {
  const error = document.createElement('p');
  error.className = 'form-error shopping-list-error';
  error.setAttribute('role', 'alert');
  error.textContent = errorMessage;
  return error;
}

export function renderShoppingList(
  container: HTMLElement,
  items: ShoppingItem[],
  selectedCount: number,
  bought: string[] = [],
  handlers?: ShoppingListHandlers,
  options?: ShoppingListOptions,
): void {
  const atHome = options?.atHome ?? [];
  const errorMessage = options?.errorMessage ?? null;
  const plannedSlotCount = options?.plannedSlotCount ?? 0;

  const hasCustom =
    items.some((item) => item.isCustom) || atHome.some((item) => item.isCustom);

  const createClearButton = (): HTMLButtonElement => {
    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'shopping-list-clear';
    clearButton.textContent = 'Wyczyść listę';
    clearButton.addEventListener('click', () => {
      handlers?.onClear();
    });
    return clearButton;
  };

  const children: HTMLElement[] = [];

  if (items.length === 0) {
    if (selectedCount > 0 || hasCustom) {
      const header = document.createElement('div');
      header.className = 'shopping-list-header shopping-list-header--actions-only';
      header.append(createClearButton());
      children.push(header);
    }

    const empty = document.createElement('p');
    empty.className = 'shopping-list-empty';
    empty.textContent =
      atHome.length > 0
        ? ALL_AT_HOME_MESSAGE
        : selectedCount > 0 || plannedSlotCount > 0
          ? NO_INGREDIENTS_MESSAGE
          : EMPTY_SELECTION_MESSAGE;
    children.push(empty);

    if (errorMessage !== null && errorMessage.length > 0) {
      children.push(createErrorAlert(errorMessage));
    }

    if (atHome.length > 0) {
      children.push(createAtHomeSection(atHome));
    }

    container.replaceChildren(...children);
    return;
  }

  const boughtSet = new Set(bought);
  const boughtCount = items.filter((item) => boughtSet.has(item.key)).length;

  const header = document.createElement('div');
  header.className = 'shopping-list-header';

  const meta = document.createElement('div');
  meta.className = 'shopping-list-meta';

  if (selectedCount > 0) {
    const summary = document.createElement('p');
    summary.className = 'shopping-list-summary';
    summary.textContent = `Wybrane dania: ${selectedCount}`;
    meta.append(summary);
  }

  if (plannedSlotCount > 0) {
    const plannedSummary = document.createElement('p');
    plannedSummary.className = 'shopping-list-summary shopping-list-plan-summary';
    plannedSummary.textContent = `Z planu tygodnia: ${plannedSlotCount}`;
    meta.append(plannedSummary);
  }

  const progress = document.createElement('p');
  progress.className = 'shopping-list-progress';
  progress.textContent = `Kupione: ${boughtCount} z ${items.length}`;

  meta.append(progress);
  header.append(meta);

  if (selectedCount > 0 || hasCustom) {
    header.append(createClearButton());
  }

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

    label.append(checkbox, createItemContent(item));
    li.append(label);

    if (item.isCustom) {
      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.className = 'shopping-list-remove';
      removeButton.textContent = 'Usuń';
      removeButton.dataset.itemKey = item.key;
      removeButton.setAttribute('aria-label', `Usuń z listy: ${item.label}`);
      removeButton.addEventListener('click', () => {
        handlers?.onRemoveCustom(item.key);
      });
      li.append(removeButton);
    }

    list.append(li);
  }

  children.push(header, list);

  if (boughtCount > 0) {
    const moveButton = document.createElement('button');
    moveButton.type = 'button';
    moveButton.className = 'shopping-list-move-to-pantry';
    moveButton.textContent = MOVE_TO_PANTRY_BUTTON_TEXT;
    moveButton.addEventListener('click', () => {
      handlers?.onMoveBoughtToPantry?.();
    });
    children.push(moveButton);
  }

  if (errorMessage !== null && errorMessage.length > 0) {
    children.push(createErrorAlert(errorMessage));
  }

  if (atHome.length > 0) {
    children.push(createAtHomeSection(atHome));
  }

  container.replaceChildren(...children);
}
