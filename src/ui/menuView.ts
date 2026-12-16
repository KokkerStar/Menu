import { type Dish, formatIngredients } from '../domain/dish';

const EMPTY_MENU_MESSAGE = 'Karta jest pusta — dodaj pierwsze danie.';

export type MenuActions = {
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
};

export function renderMenu(
  container: HTMLElement,
  dishes: Dish[],
  emptyMessage: string = EMPTY_MENU_MESSAGE,
  actions?: MenuActions,
): void {
  if (dishes.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'menu-empty';
    empty.textContent = emptyMessage;
    container.replaceChildren(empty);
    return;
  }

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

    return article;
  });

  container.replaceChildren(...items);
}
