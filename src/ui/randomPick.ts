import { type Dish, formatIngredients } from '../domain/dish';
import { pickRandomDish } from '../domain/pickRandomDish';

const EMPTY_RANDOM_MESSAGE = 'Brak dań do losowania.';

export function renderRandomPick(
  container: HTMLElement,
  getDishes: () => Dish[],
  random?: () => number,
): void {
  const wrapper = document.createElement('div');
  wrapper.className = 'random-pick';

  const button = document.createElement('button');
  button.className = 'random-pick-button';
  button.type = 'button';
  button.textContent = 'Wylosuj danie';

  const result = document.createElement('div');
  result.className = 'random-pick-result';
  result.setAttribute('aria-live', 'polite');

  button.addEventListener('click', () => {
    const dish = pickRandomDish(getDishes(), random);
    if (!dish) {
      const empty = document.createElement('p');
      empty.className = 'random-pick-empty';
      empty.textContent = EMPTY_RANDOM_MESSAGE;
      result.replaceChildren(empty);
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
      result.replaceChildren(title, ingredients);
      return;
    }

    result.replaceChildren(title);
  });

  wrapper.append(button, result);
  container.replaceChildren(wrapper);
}
