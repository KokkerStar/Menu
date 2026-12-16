import { type Dish, formatIngredients } from '../domain/dish';

const EMPTY_MENU_MESSAGE = 'Karta jest pusta — dodaj pierwsze danie.';

export function renderMenu(
  container: HTMLElement,
  dishes: Dish[],
  emptyMessage: string = EMPTY_MENU_MESSAGE,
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

    const name = document.createElement('h2');
    name.className = 'dish-name';
    name.textContent = dish.name;

    const ingredients = document.createElement('p');
    ingredients.className = 'dish-ingredients';
    ingredients.textContent = formatIngredients(dish.ingredients);

    article.append(name, ingredients);
    return article;
  });

  container.replaceChildren(...items);
}
