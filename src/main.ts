import './style.css';
import { appTitle } from './domain/appTitle';
import { filterDishes } from './domain/filterDishes';
import { loadDishes, saveDishes } from './storage/dishStorage';
import { renderAddDishForm } from './ui/addDishForm';
import { renderMenu } from './ui/menuView';
import { renderRandomPick } from './ui/randomPick';
import { renderSearchBar } from './ui/searchBar';

const EMPTY_SEARCH_MESSAGE = 'Brak dań pasujących do wyszukiwania.';

const app = document.querySelector<HTMLDivElement>('#app');

if (app) {
  const page = document.createElement('main');
  page.className = 'menu-page';

  const card = document.createElement('section');
  card.className = 'menu-card';

  const header = document.createElement('header');
  header.className = 'menu-header';

  const heading = document.createElement('h1');
  heading.textContent = appTitle();
  header.append(heading);

  const controls = document.createElement('section');
  controls.className = 'menu-controls';
  controls.setAttribute('aria-label', 'Wybór posiłku');

  const searchContainer = document.createElement('div');
  const randomPickContainer = document.createElement('div');
  controls.append(searchContainer, randomPickContainer);

  const menuList = document.createElement('section');
  menuList.className = 'menu-list';
  menuList.setAttribute('aria-label', 'Lista dań');

  let dishes = loadDishes(window.localStorage);
  let query = '';

  const getVisibleDishes = () => filterDishes(dishes, query);

  const updateMenu = () => {
    const visibleDishes = getVisibleDishes();
    const emptyMessage = dishes.length > 0 ? EMPTY_SEARCH_MESSAGE : undefined;
    renderMenu(menuList, visibleDishes, emptyMessage);
  };

  renderSearchBar(searchContainer, (nextQuery) => {
    query = nextQuery;
    updateMenu();
  });

  renderRandomPick(randomPickContainer, getVisibleDishes);
  updateMenu();

  card.append(header, controls, menuList);

  const addDishSection = document.createElement('section');
  addDishSection.className = 'add-dish-section';
  addDishSection.setAttribute('aria-label', 'Dodaj danie');

  renderAddDishForm(addDishSection, (newDish) => {
    dishes = [...dishes, newDish];
    saveDishes(window.localStorage, dishes);
    updateMenu();
  });

  page.append(card, addDishSection);
  app.replaceChildren(page);
}
