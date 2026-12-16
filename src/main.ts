import './style.css';
import { appTitle } from './domain/appTitle';
import { removeDish, updateDish } from './domain/dish';
import { filterDishes } from './domain/filterDishes';
import { loadDishes, saveDishes } from './storage/dishStorage';
import { renderAddDishForm } from './ui/addDishForm';
import { renderEditDishForm, type EditDishDraft } from './ui/editDishForm';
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
  let editingId: string | null = null;
  let editDraft: EditDishDraft | null = null;

  const getVisibleDishes = () => filterDishes(dishes, query);

  const updateMenu = () => {
    const visibleDishes = getVisibleDishes();
    const emptyMessage = dishes.length > 0 ? EMPTY_SEARCH_MESSAGE : undefined;
    renderMenu(menuList, visibleDishes, emptyMessage, {
      onEdit: (id) => {
        editingId = id;
        editDraft = null;
        updateMenu();
        menuList.querySelector<HTMLInputElement>('#edit-dish-name-input')?.focus();
      },
      onDelete: (id) => {
        const dish = dishes.find((item) => item.id === id);
        if (!dish) {
          return;
        }
        if (!window.confirm(`Usunąć „${dish.name}”?`)) {
          return;
        }
        dishes = removeDish(dishes, id);
        if (editingId === id) {
          editingId = null;
          editDraft = null;
        }
        saveDishes(window.localStorage, dishes);
        updateMenu();
      },
    });

    if (editingId !== null) {
      const editingDish = visibleDishes.find((dish) => dish.id === editingId);
      const editingArticle = Array.from(
        menuList.querySelectorAll<HTMLElement>('article.dish'),
      ).find((article) => article.dataset.dishId === editingId);

      if (editingDish && editingArticle) {
        editingArticle.classList.add('dish--editing');
        renderEditDishForm(
          editingArticle,
          editingDish,
          (name, ingredientsText) => {
            const result = updateDish(dishes, editingDish.id, name, ingredientsText);
            if ('error' in result) {
              return result.error;
            }
            dishes = result;
            editingId = null;
            editDraft = null;
            saveDishes(window.localStorage, dishes);
            updateMenu();
            return null;
          },
          () => {
            editingId = null;
            editDraft = null;
            updateMenu();
          },
          {
            draft: editDraft ?? undefined,
            onDraftChange: (name, ingredientsText) => {
              editDraft = { name, ingredientsText };
            },
          },
        );
      }
    }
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
