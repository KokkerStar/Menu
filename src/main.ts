import './style.css';
import { appTitle } from './domain/appTitle';
import { loadDishes } from './storage/dishStorage';
import { renderMenu } from './ui/menuView';

const app = document.querySelector<HTMLDivElement>('#app');

if (app) {
  const card = document.createElement('main');
  card.className = 'menu-card';

  const header = document.createElement('header');
  header.className = 'menu-header';

  const heading = document.createElement('h1');
  heading.textContent = appTitle();
  header.append(heading);

  const menuList = document.createElement('section');
  menuList.className = 'menu-list';
  menuList.setAttribute('aria-label', 'Lista dań');

  const dishes = loadDishes(window.localStorage);
  renderMenu(menuList, dishes);

  card.append(header, menuList);
  app.replaceChildren(card);
}
