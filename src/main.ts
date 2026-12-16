import './style.css';
import { appTitle } from './domain/appTitle';
import { loadDishes, saveDishes } from './storage/dishStorage';
import { renderAddDishForm } from './ui/addDishForm';
import { renderMenu } from './ui/menuView';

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

  const menuList = document.createElement('section');
  menuList.className = 'menu-list';
  menuList.setAttribute('aria-label', 'Lista dań');

  let dishes = loadDishes(window.localStorage);
  renderMenu(menuList, dishes);

  card.append(header, menuList);

  const addDishSection = document.createElement('section');
  addDishSection.className = 'add-dish-section';
  addDishSection.setAttribute('aria-label', 'Dodaj danie');

  renderAddDishForm(addDishSection, (newDish) => {
    dishes = [...dishes, newDish];
    saveDishes(window.localStorage, dishes);
    renderMenu(menuList, dishes);
  });

  page.append(card, addDishSection);
  app.replaceChildren(page);
}
