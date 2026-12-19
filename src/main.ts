import './style.css';
import { appTitle } from './domain/appTitle';
import { backupFileName, createBackup, parseBackup } from './domain/backup';
import { removeDish, updateDish } from './domain/dish';
import { filterDishes } from './domain/filterDishes';
import {
  buildShoppingList,
  keepExisting,
  keepListed,
  toggleBought,
  toggleSelected,
  type ShoppingItem,
} from './domain/shoppingList';
import { loadDishes, saveDishes } from './storage/dishStorage';
import { loadShopping, saveShopping } from './storage/shoppingStorage';
import { renderAddDishForm } from './ui/addDishForm';
import { renderBackupPanel } from './ui/backupPanel';
import { downloadTextFile } from './ui/downloadTextFile';
import { renderEditDishForm, type EditDishDraft } from './ui/editDishForm';
import { renderMenu } from './ui/menuView';
import { renderRandomPick } from './ui/randomPick';
import { renderSearchBar } from './ui/searchBar';
import { renderShoppingList } from './ui/shoppingListView';

const EMPTY_SEARCH_MESSAGE = 'Brak dań pasujących do wyszukiwania.';
const SAVE_BACKUP_ERROR_MESSAGE = 'Nie udało się zapisać dań w przeglądarce.';
const CLEAR_SHOPPING_CONFIRM_MESSAGE =
  'Wyczyścić listę zakupów? Dania na karcie zostaną.';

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
  const initialShopping = loadShopping(window.localStorage);
  let selectedIds = keepExisting(initialShopping.dishIds, dishes);
  const initialItems = buildShoppingList(dishes, selectedIds);
  let bought = keepListed(initialShopping.bought, initialItems);

  let query = '';
  let editingId: string | null = null;
  let editDraft: EditDishDraft | null = null;

  const shoppingSection = document.createElement('section');
  shoppingSection.className = 'shopping-section';
  shoppingSection.setAttribute('aria-label', 'Lista zakupów');

  const getVisibleDishes = () => filterDishes(dishes, query);

  const updateShoppingList = (
    items: ShoppingItem[] = buildShoppingList(dishes, selectedIds),
  ) => {
    renderShoppingList(shoppingSection, items, selectedIds.length, bought, {
      onToggleBought: (key, isBought) => {
        const currentItems = buildShoppingList(dishes, selectedIds);
        bought = keepListed(toggleBought(bought, key, isBought), currentItems);
        saveShopping(window.localStorage, { dishIds: selectedIds, bought });
        updateShoppingList(currentItems);
        const targetCheckbox = Array.from(
          shoppingSection.querySelectorAll<HTMLInputElement>(
            '.shopping-list-checkbox',
          ),
        ).find((checkbox) => checkbox.dataset.itemKey === key);
        targetCheckbox?.focus();
      },
      onClear: () => {
        if (!window.confirm(CLEAR_SHOPPING_CONFIRM_MESSAGE)) {
          return;
        }
        selectedIds = [];
        bought = [];
        saveShopping(window.localStorage, { dishIds: selectedIds, bought });
        updateMenu();
        updateShoppingList([]);
      },
    });
  };

  const syncShoppingList = () => {
    selectedIds = keepExisting(selectedIds, dishes);
    const items = buildShoppingList(dishes, selectedIds);
    bought = keepListed(bought, items);
    saveShopping(window.localStorage, { dishIds: selectedIds, bought });
    updateShoppingList(items);
  };

  const updateMenu = () => {
    const visibleDishes = getVisibleDishes();
    const emptyMessage = dishes.length > 0 ? EMPTY_SEARCH_MESSAGE : undefined;
    renderMenu(
      menuList,
      visibleDishes,
      emptyMessage,
      {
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
          selectedIds = keepExisting(selectedIds, dishes);
          const items = buildShoppingList(dishes, selectedIds);
          bought = keepListed(bought, items);
          if (editingId === id) {
            editingId = null;
            editDraft = null;
          }
          saveDishes(window.localStorage, dishes);
          saveShopping(window.localStorage, { dishIds: selectedIds, bought });
          updateMenu();
          updateShoppingList(items);
        },
      },
      {
        selectedIds,
        onToggle: (id, selected) => {
          selectedIds = toggleSelected(selectedIds, id, selected);
          syncShoppingList();
        },
      },
    );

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
            syncShoppingList();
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
  updateShoppingList(initialItems);

  card.append(header, controls, menuList);

  const addDishSection = document.createElement('section');
  addDishSection.className = 'add-dish-section';
  addDishSection.setAttribute('aria-label', 'Dodaj danie');

  renderAddDishForm(addDishSection, (newDish) => {
    dishes = [...dishes, newDish];
    saveDishes(window.localStorage, dishes);
    updateMenu();
  });

  const backupSection = document.createElement('section');
  backupSection.className = 'backup-section';
  backupSection.setAttribute('aria-label', 'Kopia zapasowa');

  renderBackupPanel(backupSection, {
    onExport: () => {
      downloadTextFile(backupFileName(new Date()), createBackup(dishes));
    },
    onImport: (text) => {
      const parsed = parseBackup(text);
      if ('error' in parsed) {
        return parsed.error;
      }

      const confirmed = window.confirm(
        `Wczytać kopię? Obecne dania (${dishes.length}) zostaną zastąpione daniami z pliku (${parsed.length}).`,
      );
      if (!confirmed) {
        return null;
      }

      try {
        saveDishes(window.localStorage, parsed);
      } catch {
        return SAVE_BACKUP_ERROR_MESSAGE;
      }

      dishes = parsed;
      selectedIds = keepExisting(selectedIds, dishes);
      const items = buildShoppingList(dishes, selectedIds);
      bought = keepListed(bought, items);
      saveShopping(window.localStorage, { dishIds: selectedIds, bought });
      editingId = null;
      editDraft = null;
      updateMenu();
      updateShoppingList(items);
      return `Wczytano dania: ${parsed.length}.`;
    },
  });

  page.append(card, shoppingSection, addDishSection, backupSection);
  app.replaceChildren(page);
}
