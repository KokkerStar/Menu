import { formatIngredients, type Dish } from '../domain/dish';
import { filterDishes } from '../domain/filterDishes';

const EMPTY_MENU_MESSAGE = 'Karta jest pusta. Najpierw dodaj danie.';
const EMPTY_SEARCH_MESSAGE = 'Brak dań pasujących do wyszukiwania.';
const SEARCH_INPUT_ID = 'dish-picker-search';

export type DishPickerOptions = {
  currentDishId?: string | null;
  onSelect: (dishId: string) => void;
};

export function renderDishPicker(
  container: HTMLElement,
  dishes: readonly Dish[],
  options: DishPickerOptions,
): void {
  const wrapper = document.createElement('div');
  wrapper.className = 'dish-picker';

  if (dishes.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'dish-picker-empty';
    empty.textContent = EMPTY_MENU_MESSAGE;
    wrapper.append(empty);
    container.replaceChildren(wrapper);
    return;
  }

  const searchField = document.createElement('div');
  searchField.className = 'dish-picker-search';

  const label = document.createElement('label');
  label.className = 'search-label dish-picker-search-label';
  label.htmlFor = SEARCH_INPUT_ID;
  label.textContent = 'Szukaj po nazwie lub składniku';

  const input = document.createElement('input');
  input.id = SEARCH_INPUT_ID;
  input.className = 'search-input dish-picker-search-input';
  input.type = 'search';
  input.name = 'dishPickerSearch';
  input.autocomplete = 'off';

  searchField.append(label, input);

  const resultsContainer = document.createElement('div');
  resultsContainer.className = 'dish-picker-results';

  const dishList = [...dishes];
  const currentDishId = options.currentDishId ?? null;

  const renderResults = (query: string): void => {
    const matching = filterDishes(dishList, query);
    if (matching.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'dish-picker-empty';
      empty.textContent = EMPTY_SEARCH_MESSAGE;
      resultsContainer.replaceChildren(empty);
      return;
    }

    const list = document.createElement('ul');
    list.className = 'dish-picker-list';

    for (const dish of matching) {
      const item = document.createElement('li');
      item.className = 'dish-picker-item';

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'dish-picker-option';
      button.dataset.dishId = dish.id;
      if (currentDishId !== null && dish.id === currentDishId) {
        button.classList.add('dish-picker-option--selected');
        button.setAttribute('aria-current', 'true');
      }

      const name = document.createElement('span');
      name.className = 'dish-picker-name';
      name.textContent = dish.name;
      button.append(name);

      if (dish.ingredients.length > 0) {
        const ingredients = document.createElement('span');
        ingredients.className = 'dish-picker-ingredients';
        ingredients.textContent = formatIngredients(dish.ingredients);
        button.append(ingredients);
      }

      button.addEventListener('click', () => {
        options.onSelect(dish.id);
      });

      item.append(button);
      list.append(item);
    }

    resultsContainer.replaceChildren(list);
  };

  input.addEventListener('input', () => {
    renderResults(input.value);
  });

  renderResults('');

  wrapper.append(searchField, resultsContainer);
  container.replaceChildren(wrapper);
}
