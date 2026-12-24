import { type Dish, formatIngredients } from '../domain/dish';
import { pickRandomDish } from '../domain/pickRandomDish';

const EMPTY_RANDOM_MESSAGE = 'Brak dań do losowania.';

export type RandomPickHandle = {
  /** Dopasowuje kartę do widocznych dań, np. po usunięciu dania lub zmianie filtra. */
  refresh: () => void;
};

export function renderRandomPick(
  container: HTMLElement,
  getDishes: () => Dish[],
  random?: () => number,
): RandomPickHandle {
  const wrapper = document.createElement('div');
  wrapper.className = 'random-pick';

  const button = document.createElement('button');
  button.className = 'random-pick-button';
  button.type = 'button';
  button.textContent = 'Wylosuj danie';

  const result = document.createElement('div');
  result.className = 'random-pick-result';
  result.hidden = true;

  const content = document.createElement('div');
  content.className = 'random-pick-content';
  content.setAttribute('aria-live', 'polite');

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'random-pick-close';
  closeButton.setAttribute('aria-label', 'Zamknij propozycję');
  closeButton.textContent = '×';

  result.append(content, closeButton);

  let shownDish: Dish | null = null;

  const clear = (): void => {
    shownDish = null;
    result.hidden = true;
    content.replaceChildren();
    document.removeEventListener('keydown', handleKeyDown);
  };

  const close = (): void => {
    const hadFocus = result.contains(document.activeElement);
    clear();
    if (hadFocus) {
      button.focus();
    }
  };

  function handleKeyDown(event: KeyboardEvent): void {
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      event.isComposing ||
      // Otwarte okno zamyka się pierwsze
      document.querySelector('dialog[open]') !== null
    ) {
      return;
    }
    event.preventDefault();
    close();
  }

  const show = (dish: Dish | null): void => {
    shownDish = dish;
    result.hidden = false;
    closeButton.hidden = dish === null;
    document.addEventListener('keydown', handleKeyDown);

    if (dish === null) {
      const empty = document.createElement('p');
      empty.className = 'random-pick-empty';
      empty.textContent = EMPTY_RANDOM_MESSAGE;
      content.replaceChildren(empty);
      return;
    }

    const title = document.createElement('p');
    title.className = 'random-pick-title';

    const prefix = document.createTextNode('Może dziś: ');
    const name = document.createElement('strong');
    name.className = 'random-pick-name';
    name.textContent = dish.name;
    title.append(prefix, name);

    if (dish.ingredients.length > 0) {
      const ingredients = document.createElement('p');
      ingredients.className = 'random-pick-ingredients';
      ingredients.textContent = formatIngredients(dish.ingredients);
      content.replaceChildren(title, ingredients);
      return;
    }

    content.replaceChildren(title);
  };

  button.addEventListener('click', () => {
    show(pickRandomDish(getDishes(), random) ?? null);
  });

  closeButton.addEventListener('click', () => {
    clear();
    button.focus();
  });

  wrapper.append(button, result);
  container.replaceChildren(wrapper);

  return {
    refresh: () => {
      if (result.hidden) {
        return;
      }

      const visibleDishes = getDishes();
      if (shownDish === null) {
        if (visibleDishes.length > 0) {
          close();
        }
        return;
      }

      const { id, name, ingredients } = shownDish;
      const current = visibleDishes.find((dish) => dish.id === id);
      if (!current) {
        close();
      } else if (
        current.name !== name ||
        formatIngredients(current.ingredients) !== formatIngredients(ingredients)
      ) {
        show(current);
      }
    },
  };
}
