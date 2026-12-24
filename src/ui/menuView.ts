import { type Dish, formatIngredients } from '../domain/dish';
import type { MissingItem, NutritionText } from '../domain/nutrition';

const EMPTY_MENU_MESSAGE =
  'Karta jest pusta — kliknij + u góry i dodaj pierwsze danie.';
const READY_AVAILABILITY_TEXT = 'Masz wszystko';

export type MenuActions = {
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
};

export type MenuSelection = {
  selectedIds: string[];
  onToggle: (id: string, selected: boolean) => void;
};

export type MenuCooking = {
  isAvailable: (dish: Dish) => boolean;
  onStart: (id: string) => void;
};

export type MenuNutrition = {
  describe: (dish: Dish) => NutritionText | null;
  onMissingAction: (dishId: string, item: MissingItem) => void;
};

export type MenuDishError = {
  dishId: string;
  message: string;
};

function createMissingLine(
  dishId: string,
  items: MissingItem[],
  onAction: MenuNutrition['onMissingAction'],
): HTMLParagraphElement {
  const line = document.createElement('p');
  line.className = 'dish-nutrition-missing';
  line.append('Brak danych kcal: ');

  items.forEach((item, index) => {
    if (index > 0) {
      line.append(', ');
    }
    if (item.action === null) {
      line.append(item.text);
      return;
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dish-missing-button';
    button.dataset.itemName = item.name;
    button.textContent = item.text;
    if (item.actionLabel !== null) {
      button.setAttribute('aria-label', item.actionLabel);
    }
    button.addEventListener('click', () => {
      // Safari nie ustawia fokusu po kliknięciu, a okno ma do niego wrócić
      button.focus();
      onAction(dishId, item);
    });
    line.append(button);
  });

  return line;
}

export function renderMenu(
  container: HTMLElement,
  dishes: Dish[],
  emptyMessage: string = EMPTY_MENU_MESSAGE,
  actions?: MenuActions,
  selection?: MenuSelection,
  availability?: (dish: Dish) => string | null,
  cooking?: MenuCooking,
  dishError?: MenuDishError | null,
  nutrition?: MenuNutrition,
): void {
  if (dishes.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'menu-empty';
    empty.textContent = emptyMessage;
    container.replaceChildren(empty);
    return;
  }

  const selectedSet = selection ? new Set(selection.selectedIds) : null;

  const items = dishes.map((dish) => {
    const article = document.createElement('article');
    article.className = 'dish';
    article.dataset.dishId = dish.id;

    const name = document.createElement('h2');
    name.className = 'dish-name';
    name.textContent = dish.name;

    const ingredients = document.createElement('p');
    ingredients.className = 'dish-ingredients';
    ingredients.textContent = formatIngredients(dish.ingredients);

    if (actions) {
      const header = document.createElement('div');
      header.className = 'dish-header';

      const actionsContainer = document.createElement('div');
      actionsContainer.className = 'dish-actions';

      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'dish-action-button';
      editButton.textContent = 'Edytuj';
      editButton.setAttribute('aria-label', `Edytuj: ${dish.name}`);
      editButton.addEventListener('click', () => {
        actions.onEdit(dish.id);
      });

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'dish-action-button dish-action-delete';
      deleteButton.textContent = 'Usuń';
      deleteButton.setAttribute('aria-label', `Usuń: ${dish.name}`);
      deleteButton.addEventListener('click', () => {
        actions.onDelete(dish.id);
      });

      actionsContainer.append(editButton, deleteButton);
      header.append(name, actionsContainer);
      article.append(header, ingredients);
    } else {
      article.append(name, ingredients);
    }

    const nutritionText = nutrition?.describe(dish) ?? null;
    if (nutrition && nutritionText !== null) {
      if (nutritionText.summary !== null) {
        const nutritionEl = document.createElement('p');
        nutritionEl.className = 'dish-nutrition';
        nutritionEl.textContent = nutritionText.summary;
        article.append(nutritionEl);
      }

      if (nutritionText.missing.length > 0) {
        article.append(
          createMissingLine(
            dish.id,
            nutritionText.missing,
            nutrition.onMissingAction,
          ),
        );
      }
    }

    if (availability) {
      const availabilityText = availability(dish);
      if (availabilityText !== null && availabilityText.length > 0) {
        const availabilityEl = document.createElement('p');
        availabilityEl.className =
          availabilityText === READY_AVAILABILITY_TEXT
            ? 'dish-availability dish-availability--ready'
            : 'dish-availability';
        availabilityEl.textContent = availabilityText;
        article.append(availabilityEl);
      }
    }

    const showCooked = cooking !== undefined && cooking.isAvailable(dish);

    let selectLabel: HTMLLabelElement | null = null;
    if (selection && selectedSet) {
      selectLabel = document.createElement('label');
      selectLabel.className = 'dish-select';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'dish-select-checkbox';
      checkbox.checked = selectedSet.has(dish.id);
      checkbox.setAttribute('aria-label', `Na listę zakupów: ${dish.name}`);
      checkbox.addEventListener('change', () => {
        selection.onToggle(dish.id, checkbox.checked);
      });

      const selectText = document.createElement('span');
      selectText.className = 'dish-select-label';
      selectText.textContent = 'Na listę zakupów';

      selectLabel.append(checkbox, selectText);
    }

    if (showCooked) {
      const footer = document.createElement('div');
      footer.className = 'dish-footer';

      if (selectLabel) {
        footer.append(selectLabel);
      }

      const cookedButton = document.createElement('button');
      cookedButton.type = 'button';
      cookedButton.className = 'dish-cooked-button';
      cookedButton.textContent = 'Ugotowane';
      cookedButton.setAttribute('aria-label', `Ugotowane: ${dish.name}`);
      cookedButton.addEventListener('click', () => {
        cooking.onStart(dish.id);
      });

      footer.append(cookedButton);
      article.append(footer);
    } else if (selectLabel) {
      article.append(selectLabel);
    }

    if (
      dishError !== undefined &&
      dishError !== null &&
      dishError.dishId === dish.id &&
      dishError.message.length > 0
    ) {
      const errorEl = document.createElement('p');
      errorEl.className = 'form-error dish-error';
      errorEl.setAttribute('role', 'alert');
      errorEl.textContent = dishError.message;
      article.append(errorEl);
    }

    return article;
  });

  container.replaceChildren(...items);
}
