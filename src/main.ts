import './style.css';
import { appTitle } from './domain/appTitle';
import { backupFileName, createBackup, parseBackup } from './domain/backup';
import { removeDish, updateDish, type Dish } from './domain/dish';
import { filterDishes } from './domain/filterDishes';
import {
  addToPantry,
  canCook,
  knownIngredientNames,
  missingIngredients,
  pantryKeys,
  removeFromPantry,
} from './domain/pantry';
import {
  addCustom,
  buildShoppingList,
  dropChangedBought,
  keepExisting,
  keepListed,
  removeCustom,
  toggleBought,
  toggleSelected,
  type ShoppingItem,
} from './domain/shoppingList';
import { loadDishes, saveDishes } from './storage/dishStorage';
import { loadPantry, savePantry } from './storage/pantryStorage';
import { loadShopping, saveShopping } from './storage/shoppingStorage';
import { renderAddDishForm } from './ui/addDishForm';
import { renderAvailabilityFilter } from './ui/availabilityFilter';
import { renderBackupPanel } from './ui/backupPanel';
import { renderCustomItemForm } from './ui/customItemForm';
import { downloadTextFile } from './ui/downloadTextFile';
import { renderEditDishForm, type EditDishDraft } from './ui/editDishForm';
import { renderMenu } from './ui/menuView';
import { renderPantry } from './ui/pantryView';
import { renderRandomPick } from './ui/randomPick';
import { renderSearchBar } from './ui/searchBar';
import { renderShoppingList } from './ui/shoppingListView';

const EMPTY_SEARCH_MESSAGE = 'Brak dań pasujących do wyszukiwania.';
const EMPTY_AVAILABILITY_MESSAGE =
  'Do żadnego dania nie masz wszystkich składników.';
const READY_AVAILABILITY_TEXT = 'Masz wszystko';
const SAVE_BACKUP_ERROR_MESSAGE = 'Nie udało się zapisać dań w przeglądarce.';
const SAVE_SHOPPING_ERROR_MESSAGE = 'Nie udało się zapisać listy w przeglądarce.';
const SAVE_PANTRY_ERROR_MESSAGE = 'Nie udało się zapisać listy w przeglądarce.';
const CLEAR_SHOPPING_CONFIRM_MESSAGE =
  'Wyczyścić całą listę zakupów, razem z dopisanymi rzeczami? Dania na karcie zostaną.';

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
  const availabilityFilterContainer = document.createElement('div');
  availabilityFilterContainer.className = 'availability-filter-container';
  const randomPickContainer = document.createElement('div');
  controls.append(
    searchContainer,
    availabilityFilterContainer,
    randomPickContainer,
  );

  const menuList = document.createElement('section');
  menuList.className = 'menu-list';
  menuList.setAttribute('aria-label', 'Lista dań');

  let dishes = loadDishes(window.localStorage);
  let pantry = loadPantry(window.localStorage);
  const initialShopping = loadShopping(window.localStorage);
  let selectedIds = keepExisting(initialShopping.dishIds, dishes);
  let customItems = initialShopping.custom;
  const initialItems = buildShoppingList(dishes, selectedIds, customItems);
  let bought = keepListed(initialShopping.bought, initialItems);

  let query = '';
  let onlyCanCook = false;
  let editingId: string | null = null;
  let editDraft: EditDishDraft | null = null;

  const shoppingSection = document.createElement('section');
  shoppingSection.className = 'shopping-section';
  shoppingSection.setAttribute('aria-label', 'Lista zakupów');

  const shoppingListContainer = document.createElement('div');
  shoppingListContainer.className = 'shopping-list-container';

  const customItemFormContainer = document.createElement('div');
  customItemFormContainer.className = 'custom-item-form-container';

  shoppingSection.append(shoppingListContainer, customItemFormContainer);

  const pantrySection = document.createElement('section');
  pantrySection.className = 'pantry-section';
  pantrySection.setAttribute('aria-label', 'Mam w domu');

  const pantryListContainer = document.createElement('div');
  pantryListContainer.className = 'pantry-list-container';

  const pantryFormContainer = document.createElement('div');
  pantryFormContainer.className = 'pantry-form-container';

  pantrySection.append(pantryListContainer, pantryFormContainer);

  const availabilityFilter = renderAvailabilityFilter(
    availabilityFilterContainer,
    (checked) => {
      onlyCanCook = checked;
      updateMenu();
    },
    { visible: pantry.length > 0, checked: onlyCanCook },
  );

  const syncAvailabilityFilter = () => {
    const hasPantry = pantry.length > 0;
    if (!hasPantry) {
      onlyCanCook = false;
    }
    availabilityFilter.update({
      visible: hasPantry,
      checked: onlyCanCook,
    });
  };

  const updatePantry = () => {
    renderPantry(pantryListContainer, pantry, {
      onRemove: (key) => {
        const nextPantry = removeFromPantry(pantry, key);
        try {
          savePantry(window.localStorage, nextPantry);
        } catch {
          return;
        }
        pantry = nextPantry;
        updatePantry();
        syncAvailabilityFilter();
        updateMenu();
      },
    });
  };

  const getVisibleDishes = () => {
    const searchedDishes = filterDishes(dishes, query);
    if (!onlyCanCook) {
      return searchedDishes;
    }
    const keys = pantryKeys(pantry);
    return searchedDishes.filter((dish) => canCook(dish, keys));
  };

  const createAvailabilityLabel = (
    keys: Set<string>,
  ): ((dish: Dish) => string | null) | undefined => {
    if (pantry.length === 0) {
      return undefined;
    }

    return (dish) => {
      if (canCook(dish, keys)) {
        return READY_AVAILABILITY_TEXT;
      }

      const missing = missingIngredients(dish, keys);
      if (missing.length === 0) {
        return null;
      }

      return `Brakuje: ${missing.join(', ')}`;
    };
  };

  const updateShoppingList = (
    items: ShoppingItem[] = buildShoppingList(dishes, selectedIds, customItems),
  ) => {
    renderShoppingList(shoppingListContainer, items, selectedIds.length, bought, {
      onToggleBought: (key, isBought) => {
        const currentItems = buildShoppingList(dishes, selectedIds, customItems);
        bought = keepListed(toggleBought(bought, key, isBought), currentItems);
        saveShopping(window.localStorage, {
          dishIds: selectedIds,
          bought,
          custom: customItems,
        });
        updateShoppingList(currentItems);
        const targetCheckbox = Array.from(
          shoppingListContainer.querySelectorAll<HTMLInputElement>(
            '.shopping-list-checkbox',
          ),
        ).find((checkbox) => checkbox.dataset.itemKey === key);
        targetCheckbox?.focus();
      },
      onRemoveCustom: (key) => {
        const beforeItems = buildShoppingList(dishes, selectedIds, customItems);
        customItems = removeCustom(customItems, key);
        const nextItems = buildShoppingList(dishes, selectedIds, customItems);
        bought = keepListed(
          dropChangedBought(bought, beforeItems, nextItems),
          nextItems,
        );
        saveShopping(window.localStorage, {
          dishIds: selectedIds,
          bought,
          custom: customItems,
        });
        updateShoppingList(nextItems);
      },
      onClear: () => {
        if (!window.confirm(CLEAR_SHOPPING_CONFIRM_MESSAGE)) {
          return;
        }
        selectedIds = [];
        bought = [];
        customItems = [];
        saveShopping(window.localStorage, {
          dishIds: selectedIds,
          bought,
          custom: customItems,
        });
        updateMenu();
        updateShoppingList([]);
      },
    });
  };

  const syncShoppingList = (beforeItems: ShoppingItem[]) => {
    selectedIds = keepExisting(selectedIds, dishes);
    const items = buildShoppingList(dishes, selectedIds, customItems);
    bought = keepListed(dropChangedBought(bought, beforeItems, items), items);
    saveShopping(window.localStorage, {
      dishIds: selectedIds,
      bought,
      custom: customItems,
    });
    updateShoppingList(items);
  };

  const updateMenu = () => {
    const searchedDishes = filterDishes(dishes, query);
    const keys = pantryKeys(pantry);
    const visibleDishes = onlyCanCook
      ? searchedDishes.filter((dish) => canCook(dish, keys))
      : searchedDishes;
    const emptyMessage =
      dishes.length === 0
        ? undefined
        : searchedDishes.length === 0
          ? EMPTY_SEARCH_MESSAGE
          : EMPTY_AVAILABILITY_MESSAGE;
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
          const beforeItems = buildShoppingList(dishes, selectedIds, customItems);
          dishes = removeDish(dishes, id);
          selectedIds = keepExisting(selectedIds, dishes);
          const items = buildShoppingList(dishes, selectedIds, customItems);
          bought = keepListed(
            dropChangedBought(bought, beforeItems, items),
            items,
          );
          if (editingId === id) {
            editingId = null;
            editDraft = null;
          }
          saveDishes(window.localStorage, dishes);
          saveShopping(window.localStorage, {
            dishIds: selectedIds,
            bought,
            custom: customItems,
          });
          updateMenu();
          updateShoppingList(items);
        },
      },
      {
        selectedIds,
        onToggle: (id, selected) => {
          const beforeItems = buildShoppingList(dishes, selectedIds, customItems);
          selectedIds = toggleSelected(selectedIds, id, selected);
          syncShoppingList(beforeItems);
        },
      },
      createAvailabilityLabel(keys),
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
            const beforeItems = buildShoppingList(dishes, selectedIds, customItems);
            dishes = result;
            editingId = null;
            editDraft = null;
            saveDishes(window.localStorage, dishes);
            updateMenu();
            syncShoppingList(beforeItems);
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

  renderCustomItemForm(customItemFormContainer, (text) => {
    const beforeItems = buildShoppingList(dishes, selectedIds, customItems);
    const result = addCustom(customItems, text, beforeItems);
    if ('error' in result) {
      return result.error;
    }

    const nextCustom = result.custom;
    const nextItems = buildShoppingList(dishes, selectedIds, nextCustom);
    const nextBought = keepListed(
      dropChangedBought(bought, beforeItems, nextItems),
      nextItems,
    );
    try {
      saveShopping(window.localStorage, {
        dishIds: selectedIds,
        bought: nextBought,
        custom: nextCustom,
      });
    } catch {
      return SAVE_SHOPPING_ERROR_MESSAGE;
    }

    customItems = nextCustom;
    bought = nextBought;
    updateShoppingList(nextItems);
    return null;
  });

  updatePantry();

  renderCustomItemForm(
    pantryFormContainer,
    (text) => {
      const result = addToPantry(pantry, text);
      if ('error' in result) {
        return result.error;
      }

      try {
        savePantry(window.localStorage, result.pantry);
      } catch {
        return SAVE_PANTRY_ERROR_MESSAGE;
      }

      pantry = result.pantry;
      updatePantry();
      syncAvailabilityFilter();
      updateMenu();
      return null;
    },
    {
      inputId: 'pantry-item-input',
      label: 'Dopisz do domu',
      placeholder: 'np. jajka, mąka, ryż',
      buttonText: 'Dopisz',
      suggestions: () => knownIngredientNames(dishes),
    },
  );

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

      const beforeItems = buildShoppingList(dishes, selectedIds, customItems);
      dishes = parsed;
      selectedIds = keepExisting(selectedIds, dishes);
      const items = buildShoppingList(dishes, selectedIds, customItems);
      bought = keepListed(
        dropChangedBought(bought, beforeItems, items),
        items,
      );
      saveShopping(window.localStorage, {
        dishIds: selectedIds,
        bought,
        custom: customItems,
      });
      editingId = null;
      editDraft = null;
      updateMenu();
      updateShoppingList(items);
      return `Wczytano dania: ${parsed.length}.`;
    },
  });

  page.append(
    card,
    shoppingSection,
    pantrySection,
    addDishSection,
    backupSection,
  );
  app.replaceChildren(page);
}
