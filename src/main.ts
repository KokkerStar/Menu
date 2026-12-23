import './style.css';
import { registerServiceWorker } from './registerServiceWorker';
import { appTitle } from './domain/appTitle';
import { backupFileName, createBackup, parseBackup } from './domain/backup';
import { removeDish, updateDish, type Dish } from './domain/dish';
import { filterDishes } from './domain/filterDishes';
import {
  addToPantry,
  canCook,
  knownIngredientNames,
  missingIngredients,
  moveBoughtToPantry,
  pantryItemsForDish,
  removeFromPantry,
} from './domain/pantry';
import {
  addCustom,
  buildShoppingList,
  countToBuy,
  dropChangedBought,
  keepExisting,
  keepListed,
  removeCustom,
  splitByPantry,
  toggleBought,
  toggleSelected,
  type ShoppingItem,
} from './domain/shoppingList';
import { normalizeTheme, type ThemeSettings } from './domain/theme';
import { loadDishes, saveDishes, STORAGE_KEY } from './storage/dishStorage';
import {
  loadPantry,
  PANTRY_STORAGE_KEY,
  savePantry,
} from './storage/pantryStorage';
import { saveAllOrNothing } from './storage/saveAllOrNothing';
import {
  loadShopping,
  saveShopping,
  SHOPPING_STORAGE_KEY,
} from './storage/shoppingStorage';
import { loadTheme, saveTheme } from './storage/themeStorage';
import { renderAddDishForm } from './ui/addDishForm';
import {
  applyTheme,
  getSystemPrefersDark,
  watchSystemTheme,
} from './ui/applyTheme';
import { renderAvailabilityFilter } from './ui/availabilityFilter';
import { renderBackupPanel } from './ui/backupPanel';
import { renderCookedPanel } from './ui/cookedPanel';
import { renderCustomItemForm } from './ui/customItemForm';
import { createDialog } from './ui/dialog';
import { downloadTextFile } from './ui/downloadTextFile';
import { renderEditDishForm, type EditDishDraft } from './ui/editDishForm';
import {
  renderHeaderActions,
  type HeaderActionsHandle,
} from './ui/headerActions';
import { renderMenu, type MenuDishError } from './ui/menuView';
import { renderPantry } from './ui/pantryView';
import { renderRandomPick } from './ui/randomPick';
import { renderSearchBar } from './ui/searchBar';
import { renderShoppingList } from './ui/shoppingListView';
import { renderThemePanel } from './ui/themePanel';

const EMPTY_SEARCH_MESSAGE = 'Brak dań pasujących do wyszukiwania.';
const EMPTY_AVAILABILITY_MESSAGE =
  'Do żadnego dania nie masz wszystkich składników.';
const READY_AVAILABILITY_TEXT = 'Masz wszystko';
const SAVE_BACKUP_ERROR_MESSAGE = 'Nie udało się zapisać danych w przeglądarce.';
const SAVE_COOKED_ERROR_MESSAGE = 'Nie udało się zapisać danych w przeglądarce.';
const SAVE_DISH_ERROR_MESSAGE = 'Nie udało się zapisać danych w przeglądarce.';
const SAVE_SHOPPING_ERROR_MESSAGE = 'Nie udało się zapisać listy w przeglądarce.';
const SAVE_PANTRY_ERROR_MESSAGE = 'Nie udało się zapisać listy w przeglądarce.';
const SAVE_THEME_ERROR_MESSAGE =
  'Nie udało się zapisać wyglądu w przeglądarce.';
const CLEAR_SHOPPING_CONFIRM_MESSAGE =
  'Wyczyścić całą listę zakupów, razem z dopisanymi rzeczami? Dania na karcie zostaną.';

let systemPrefersDark = getSystemPrefersDark(window);
let themeSettings: ThemeSettings;
try {
  themeSettings = loadTheme(window.localStorage);
} catch {
  themeSettings = normalizeTheme(undefined);
}
let resolvedTheme = applyTheme(themeSettings, systemPrefersDark, document);
let themeError: string | null = null;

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

  const headerActionsContainer = document.createElement('div');
  headerActionsContainer.className = 'header-actions-container';

  header.append(heading, headerActionsContainer);

  const addDishStatus = document.createElement('p');
  addDishStatus.className = 'form-status add-dish-status';
  addDishStatus.setAttribute('role', 'status');
  addDishStatus.hidden = true;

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

  const sameStringList = (a: string[], b: string[]): boolean =>
    a.length === b.length && a.every((item, index) => item === b[index]);

  const getSplitShoppingList = (
    targetDishes: Dish[] = dishes,
    targetSelectedIds: string[] = selectedIds,
    targetCustom: string[] = customItems,
    targetPantry: string[] = pantry,
  ) =>
    splitByPantry(
      buildShoppingList(targetDishes, targetSelectedIds, targetCustom),
      targetPantry,
    );

  const initialSplit = getSplitShoppingList(
    dishes,
    selectedIds,
    customItems,
    pantry,
  );
  let bought = keepListed(initialShopping.bought, initialSplit.toBuy);
  let shoppingNeedsBoughtSync = !sameStringList(initialShopping.bought, bought);
  let shoppingError: string | null = null;
  let pantryError: string | null = null;
  let headerActions: HeaderActionsHandle | null = null;

  let query = '';
  let onlyCanCook = false;
  let editingId: string | null = null;
  let editDraft: EditDishDraft | null = null;
  let cookingDishId: string | null = null;
  let cookedCheckedKeys: string[] = [];
  let cookedError: string | null = null;
  let dishError: MenuDishError | null = null;

  const closeCookedPanel = () => {
    cookingDishId = null;
    cookedCheckedKeys = [];
    cookedError = null;
  };

  const findDishArticle = (id: string): HTMLElement | undefined =>
    Array.from(menuList.querySelectorAll<HTMLElement>('article.dish')).find(
      (article) => article.dataset.dishId === id,
    );

  const syncCookedPanelState = () => {
    if (cookingDishId === null) {
      return;
    }
    const cookingDish = dishes.find((dish) => dish.id === cookingDishId);
    if (!cookingDish || cookingDish.id === editingId) {
      closeCookedPanel();
      return;
    }
    const items = pantryItemsForDish(cookingDish, pantry);
    if (items.length === 0) {
      closeCookedPanel();
      return;
    }
    const availableKeys = new Set(items.map((item) => item.key));
    cookedCheckedKeys = cookedCheckedKeys.filter((key) =>
      availableKeys.has(key),
    );
  };

  const shoppingSection = document.createElement('section');
  shoppingSection.className = 'shopping-section';
  shoppingSection.setAttribute('aria-label', 'Lista zakupów');

  const shoppingListContainer = document.createElement('div');
  shoppingListContainer.className = 'shopping-list-container';

  const shoppingActionContainer = document.createElement('div');
  shoppingActionContainer.className = 'shopping-action-container';

  const shoppingAddTrigger = document.createElement('button');
  shoppingAddTrigger.type = 'button';
  shoppingAddTrigger.className = 'panel-add-trigger shopping-add-trigger';
  shoppingAddTrigger.setAttribute('aria-haspopup', 'dialog');
  shoppingAddTrigger.textContent = 'Dopisz do listy';

  shoppingActionContainer.append(shoppingAddTrigger);
  shoppingSection.append(shoppingActionContainer, shoppingListContainer);

  const shoppingDialog = createDialog({
    id: 'shopping-dialog',
    title: 'Lista zakupów',
    initialFocus: '.shopping-add-trigger',
  });
  shoppingDialog.body.append(shoppingSection);

  const pantrySection = document.createElement('section');
  pantrySection.className = 'pantry-section';
  pantrySection.setAttribute('aria-label', 'Mam w domu');

  const pantryListContainer = document.createElement('div');
  pantryListContainer.className = 'pantry-list-container';

  const pantryActionContainer = document.createElement('div');
  pantryActionContainer.className = 'pantry-action-container';

  const pantryAddTrigger = document.createElement('button');
  pantryAddTrigger.type = 'button';
  pantryAddTrigger.className = 'panel-add-trigger pantry-add-trigger';
  pantryAddTrigger.setAttribute('aria-haspopup', 'dialog');
  pantryAddTrigger.textContent = 'Dopisz do domu';

  pantryActionContainer.append(pantryAddTrigger);
  pantrySection.append(pantryActionContainer, pantryListContainer);

  const pantryDialog = createDialog({
    id: 'pantry-dialog',
    title: 'Mam w domu',
    initialFocus: '.pantry-add-trigger',
  });
  pantryDialog.body.append(pantrySection);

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

  const syncShoppingAfterPantryChange = (beforeToBuy: ShoppingItem[]) => {
    const nextSplit = getSplitShoppingList();
    const nextBought = keepListed(
      dropChangedBought(bought, beforeToBuy, nextSplit.toBuy),
      nextSplit.toBuy,
    );
    const boughtChanged = !sameStringList(bought, nextBought);
    bought = nextBought;
    if (boughtChanged || shoppingNeedsBoughtSync) {
      try {
        saveShopping(window.localStorage, {
          dishIds: selectedIds,
          bought,
          custom: customItems,
        });
        shoppingNeedsBoughtSync = false;
      } catch {
        // Pantry change already saved; keep in-memory shopping state consistent
      }
    }
    shoppingError = null;
    updateShoppingList(nextSplit);
  };

  const updatePantry = () => {
    renderPantry(
      pantryListContainer,
      pantry,
      {
        onRemove: (key) => {
          const removeButtons = Array.from(
            pantryListContainer.querySelectorAll<HTMLButtonElement>(
              '.pantry-remove',
            ),
          );
          const removedIndex = removeButtons.findIndex(
            (button) => button.dataset.itemKey === key,
          );

          const nextPantry = removeFromPantry(pantry, key);
          try {
            savePantry(window.localStorage, nextPantry);
          } catch {
            pantryError = SAVE_PANTRY_ERROR_MESSAGE;
            updatePantry();
            const retryButton = Array.from(
              pantryListContainer.querySelectorAll<HTMLButtonElement>(
                '.pantry-remove',
              ),
            ).find((button) => button.dataset.itemKey === key);
            (retryButton ?? pantryAddTrigger).focus();
            return;
          }
          const beforeSplit = getSplitShoppingList();
          pantry = nextPantry;
          pantryError = null;
          updatePantry();
          syncAvailabilityFilter();
          updateMenu();
          syncShoppingAfterPantryChange(beforeSplit.toBuy);

          const nextRemoveButtons = Array.from(
            pantryListContainer.querySelectorAll<HTMLButtonElement>(
              '.pantry-remove',
            ),
          );
          if (nextRemoveButtons.length > 0) {
            const targetIndex =
              removedIndex >= 0
                ? Math.min(removedIndex, nextRemoveButtons.length - 1)
                : 0;
            nextRemoveButtons[targetIndex].focus();
          } else {
            pantryAddTrigger.focus();
          }
        },
      },
      { errorMessage: pantryError },
    );
  };

  const getVisibleDishes = () => {
    const searchedDishes = filterDishes(dishes, query);
    if (!onlyCanCook) {
      return searchedDishes;
    }
    return searchedDishes.filter((dish) => canCook(dish, pantry));
  };

  const createAvailabilityLabel = (
    currentPantry: string[],
  ): ((dish: Dish) => string | null) | undefined => {
    if (currentPantry.length === 0) {
      return undefined;
    }

    return (dish) => {
      if (canCook(dish, currentPantry)) {
        return READY_AVAILABILITY_TEXT;
      }

      const missing = missingIngredients(dish, currentPantry);
      if (missing.length === 0) {
        return null;
      }

      return `Brakuje: ${missing.join(', ')}`;
    };
  };

  const updateShoppingList = (
    split: { toBuy: ShoppingItem[]; atHome: ShoppingItem[] } = getSplitShoppingList(),
  ) => {
    headerActions?.update(countToBuy(split.toBuy, bought));

    const focusShoppingCheckbox = (key: string) => {
      const targetCheckbox = Array.from(
        shoppingListContainer.querySelectorAll<HTMLInputElement>(
          '.shopping-list-checkbox',
        ),
      ).find((checkbox) => checkbox.dataset.itemKey === key);
      (targetCheckbox ?? shoppingAddTrigger).focus();
    };

    renderShoppingList(
      shoppingListContainer,
      split.toBuy,
      selectedIds.length,
      bought,
      {
        onToggleBought: (key, isBought) => {
          const currentSplit = getSplitShoppingList();
          const nextBought = keepListed(
            toggleBought(bought, key, isBought),
            currentSplit.toBuy,
          );
          try {
            saveShopping(window.localStorage, {
              dishIds: selectedIds,
              bought: nextBought,
              custom: customItems,
            });
          } catch {
            shoppingError = SAVE_SHOPPING_ERROR_MESSAGE;
            updateShoppingList(currentSplit);
            focusShoppingCheckbox(key);
            return;
          }
          bought = nextBought;
          shoppingError = null;
          shoppingNeedsBoughtSync = false;
          updateShoppingList(currentSplit);
          focusShoppingCheckbox(key);
        },
        onRemoveCustom: (key) => {
          const removeButtons = Array.from(
            shoppingListContainer.querySelectorAll<HTMLButtonElement>(
              '.shopping-list-remove',
            ),
          );
          const removedIndex = removeButtons.findIndex(
            (button) => button.dataset.itemKey === key,
          );

          const beforeSplit = getSplitShoppingList();
          const nextCustom = removeCustom(customItems, key);
          const nextSplit = getSplitShoppingList(
            dishes,
            selectedIds,
            nextCustom,
            pantry,
          );
          const nextBought = keepListed(
            dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
            nextSplit.toBuy,
          );
          try {
            saveShopping(window.localStorage, {
              dishIds: selectedIds,
              bought: nextBought,
              custom: nextCustom,
            });
          } catch {
            shoppingError = SAVE_SHOPPING_ERROR_MESSAGE;
            updateShoppingList(beforeSplit);
            const retryButton = Array.from(
              shoppingListContainer.querySelectorAll<HTMLButtonElement>(
                '.shopping-list-remove',
              ),
            ).find((button) => button.dataset.itemKey === key);
            (retryButton ?? shoppingAddTrigger).focus();
            return;
          }
          customItems = nextCustom;
          bought = nextBought;
          shoppingError = null;
          shoppingNeedsBoughtSync = false;
          updateShoppingList(nextSplit);

          const nextRemoveButtons = Array.from(
            shoppingListContainer.querySelectorAll<HTMLButtonElement>(
              '.shopping-list-remove',
            ),
          );
          if (nextRemoveButtons.length > 0) {
            const targetIndex =
              removedIndex >= 0
                ? Math.min(removedIndex, nextRemoveButtons.length - 1)
                : 0;
            nextRemoveButtons[targetIndex].focus();
          } else {
            shoppingAddTrigger.focus();
          }
        },
        onClear: () => {
          if (!window.confirm(CLEAR_SHOPPING_CONFIRM_MESSAGE)) {
            return;
          }
          try {
            saveShopping(window.localStorage, {
              dishIds: [],
              bought: [],
              custom: [],
            });
          } catch {
            shoppingError = SAVE_SHOPPING_ERROR_MESSAGE;
            updateShoppingList();
            const clearButton = shoppingListContainer.querySelector<HTMLButtonElement>(
              '.shopping-list-clear',
            );
            (clearButton ?? shoppingAddTrigger).focus();
            return;
          }
          selectedIds = [];
          bought = [];
          customItems = [];
          dishError = null;
          shoppingError = null;
          shoppingNeedsBoughtSync = false;
          updateMenu();
          updateShoppingList({ toBuy: [], atHome: [] });
          shoppingAddTrigger.focus();
        },
        onMoveBoughtToPantry: () => {
          const currentSplit = getSplitShoppingList();
          const boughtSet = new Set(bought);
          const boughtItems = currentSplit.toBuy.filter((item) =>
            boughtSet.has(item.key),
          );
          if (boughtItems.length === 0) {
            return;
          }

          const nextPantry = moveBoughtToPantry(pantry, boughtItems);
          let nextCustom = customItems;
          for (const item of boughtItems) {
            nextCustom = removeCustom(nextCustom, item.key);
          }
          const nextBought: string[] = [];

          let previousRawPantry: string | null | undefined;
          try {
            previousRawPantry = window.localStorage.getItem(PANTRY_STORAGE_KEY);
          } catch {
            previousRawPantry = undefined;
          }

          const focusMoveButtonOnError = () => {
            const moveButton = shoppingListContainer.querySelector<HTMLButtonElement>(
              '.shopping-list-move-to-pantry',
            );
            (moveButton ?? shoppingAddTrigger).focus();
          };

          try {
            savePantry(window.localStorage, nextPantry);
          } catch {
            shoppingError = SAVE_SHOPPING_ERROR_MESSAGE;
            updateShoppingList(currentSplit);
            focusMoveButtonOnError();
            return;
          }

          try {
            saveShopping(window.localStorage, {
              dishIds: selectedIds,
              bought: nextBought,
              custom: nextCustom,
            });
          } catch {
            try {
              if (previousRawPantry === null) {
                window.localStorage.removeItem(PANTRY_STORAGE_KEY);
              } else if (previousRawPantry !== undefined) {
                window.localStorage.setItem(
                  PANTRY_STORAGE_KEY,
                  previousRawPantry,
                );
              } else {
                savePantry(window.localStorage, pantry);
              }
            } catch {
              // Ignore rollback storage failure
            }
            shoppingError = SAVE_SHOPPING_ERROR_MESSAGE;
            updateShoppingList(currentSplit);
            focusMoveButtonOnError();
            return;
          }

          pantry = nextPantry;
          customItems = nextCustom;
          bought = nextBought;
          pantryError = null;
          shoppingError = null;
          shoppingNeedsBoughtSync = false;
          updatePantry();
          syncAvailabilityFilter();
          updateMenu();
          updateShoppingList();
          shoppingAddTrigger.focus();
        },
      },
      {
        atHome: split.atHome,
        errorMessage: shoppingError,
      },
    );
  };

  const renderCurrentCookedPanel = (
    panelContainer: HTMLElement,
    dish: Dish,
  ) => {
    const items = pantryItemsForDish(dish, pantry);
    renderCookedPanel(panelContainer, {
      dishName: dish.name,
      items,
      checkedKeys: cookedCheckedKeys,
      errorMessage: cookedError,
      onToggle: (key, checked) => {
        if (checked) {
          if (!cookedCheckedKeys.includes(key)) {
            cookedCheckedKeys = [...cookedCheckedKeys, key];
          }
        } else {
          cookedCheckedKeys = cookedCheckedKeys.filter((item) => item !== key);
        }

        if (cookedError !== null) {
          cookedError = null;
          renderCurrentCookedPanel(panelContainer, dish);
          const targetCheckbox = Array.from(
            panelContainer.querySelectorAll<HTMLInputElement>(
              '.cooked-panel-checkbox',
            ),
          ).find((checkbox) => checkbox.dataset.itemKey === key);
          targetCheckbox?.focus();
        }
      },
      onSave: () => {
        if (cookingDishId === null) {
          return;
        }
        const targetDishId = cookingDishId;
        const targetDish = dishes.find((item) => item.id === targetDishId);
        if (!targetDish) {
          closeCookedPanel();
          updateMenu();
          return;
        }

        const beforeSplit = getSplitShoppingList();
        const currentKeys = new Set(
          pantryItemsForDish(targetDish, pantry).map((item) => item.key),
        );
        let nextPantry = pantry;
        for (const key of cookedCheckedKeys) {
          if (currentKeys.has(key)) {
            nextPantry = removeFromPantry(nextPantry, key);
          }
        }
        const nextSelectedIds = toggleSelected(
          selectedIds,
          targetDishId,
          false,
        );
        const nextSplit = getSplitShoppingList(
          dishes,
          nextSelectedIds,
          customItems,
          nextPantry,
        );
        const nextBought = keepListed(
          dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
          nextSplit.toBuy,
        );

        const saved = saveAllOrNothing(
          window.localStorage,
          [PANTRY_STORAGE_KEY, SHOPPING_STORAGE_KEY],
          () => {
            savePantry(window.localStorage, nextPantry);
            saveShopping(window.localStorage, {
              dishIds: nextSelectedIds,
              bought: nextBought,
              custom: customItems,
            });
          },
        );
        if (!saved) {
          cookedError = SAVE_COOKED_ERROR_MESSAGE;
          renderCurrentCookedPanel(panelContainer, targetDish);
          panelContainer
            .querySelector<HTMLButtonElement>('.cooked-panel-save')
            ?.focus();
          return;
        }

        pantry = nextPantry;
        selectedIds = nextSelectedIds;
        bought = nextBought;
        dishError = null;
        pantryError = null;
        shoppingError = null;
        shoppingNeedsBoughtSync = false;
        closeCookedPanel();
        updatePantry();
        syncAvailabilityFilter();
        updateMenu();
        updateShoppingList(nextSplit);

        const targetArticle = findDishArticle(targetDishId);
        if (targetArticle) {
          const cookedButton = targetArticle.querySelector<HTMLButtonElement>(
            '.dish-cooked-button',
          );
          if (cookedButton) {
            cookedButton.focus();
          } else {
            targetArticle
              .querySelector<HTMLInputElement>('.dish-select-checkbox')
              ?.focus();
          }
        }
      },
      onCancel: () => {
        const targetDishId = cookingDishId;
        closeCookedPanel();
        updateMenu();
        if (targetDishId !== null) {
          findDishArticle(targetDishId)
            ?.querySelector<HTMLButtonElement>('.dish-cooked-button')
            ?.focus();
        }
      },
    });
  };

  const updateMenu = () => {
    syncCookedPanelState();
    const searchedDishes = filterDishes(dishes, query);
    const visibleDishes = onlyCanCook
      ? searchedDishes.filter((dish) => canCook(dish, pantry))
      : searchedDishes;
    const emptyMessage =
      dishes.length === 0
        ? undefined
        : searchedDishes.length === 0
          ? EMPTY_SEARCH_MESSAGE
          : EMPTY_AVAILABILITY_MESSAGE;
    const cooking =
      pantry.length === 0
        ? undefined
        : {
            isAvailable: (dish: Dish) =>
              dish.id !== editingId &&
              pantryItemsForDish(dish, pantry).length > 0,
            onStart: (id: string) => {
              const dish = dishes.find((item) => item.id === id);
              if (!dish || id === editingId) {
                return;
              }
              if (pantryItemsForDish(dish, pantry).length === 0) {
                return;
              }
              dishError = null;
              cookingDishId = id;
              cookedCheckedKeys = [];
              cookedError = null;
              updateMenu();
              findDishArticle(id)
                ?.querySelector<HTMLInputElement>('.cooked-panel-checkbox')
                ?.focus();
            },
          };
    renderMenu(
      menuList,
      visibleDishes,
      emptyMessage,
      {
        onEdit: (id) => {
          if (cookingDishId === id) {
            closeCookedPanel();
          }
          dishError = null;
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
          const beforeSplit = getSplitShoppingList();
          const nextDishes = removeDish(dishes, id);
          const nextSelectedIds = keepExisting(selectedIds, nextDishes);
          const nextSplit = getSplitShoppingList(
            nextDishes,
            nextSelectedIds,
            customItems,
            pantry,
          );
          const nextBought = keepListed(
            dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
            nextSplit.toBuy,
          );

          const saved = saveAllOrNothing(
            window.localStorage,
            [STORAGE_KEY, SHOPPING_STORAGE_KEY],
            () => {
              saveDishes(window.localStorage, nextDishes);
              saveShopping(window.localStorage, {
                dishIds: nextSelectedIds,
                bought: nextBought,
                custom: customItems,
              });
            },
          );
          if (!saved) {
            dishError = {
              dishId: id,
              message: SAVE_DISH_ERROR_MESSAGE,
            };
            updateMenu();
            findDishArticle(id)
              ?.querySelector<HTMLButtonElement>('.dish-action-delete')
              ?.focus();
            return;
          }

          dishes = nextDishes;
          selectedIds = nextSelectedIds;
          bought = nextBought;
          if (editingId === id) {
            editingId = null;
            editDraft = null;
          }
          if (cookingDishId === id) {
            closeCookedPanel();
          }
          dishError = null;
          shoppingError = null;
          shoppingNeedsBoughtSync = false;
          updateMenu();
          updateShoppingList(nextSplit);
        },
      },
      {
        selectedIds,
        onToggle: (id, selected) => {
          const beforeSplit = getSplitShoppingList();
          const nextSelectedIds = keepExisting(
            toggleSelected(selectedIds, id, selected),
            dishes,
          );
          const nextSplit = getSplitShoppingList(
            dishes,
            nextSelectedIds,
            customItems,
            pantry,
          );
          const nextBought = keepListed(
            dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
            nextSplit.toBuy,
          );

          try {
            saveShopping(window.localStorage, {
              dishIds: nextSelectedIds,
              bought: nextBought,
              custom: customItems,
            });
          } catch {
            dishError = {
              dishId: id,
              message: SAVE_SHOPPING_ERROR_MESSAGE,
            };
            updateMenu();
            findDishArticle(id)
              ?.querySelector<HTMLInputElement>('.dish-select-checkbox')
              ?.focus();
            return;
          }

          const hadDishError = dishError !== null;
          selectedIds = nextSelectedIds;
          bought = nextBought;
          dishError = null;
          shoppingError = null;
          shoppingNeedsBoughtSync = false;
          if (hadDishError) {
            updateMenu();
            findDishArticle(id)
              ?.querySelector<HTMLInputElement>('.dish-select-checkbox')
              ?.focus();
          }
          updateShoppingList(nextSplit);
        },
      },
      createAvailabilityLabel(pantry),
      cooking,
      dishError,
    );

    if (editingId !== null) {
      const editingDish = visibleDishes.find((dish) => dish.id === editingId);
      const editingArticle = findDishArticle(editingId);

      if (editingDish && editingArticle) {
        editingArticle.classList.add('dish--editing');
        renderEditDishForm(
          editingArticle,
          editingDish,
          (name, ingredientsText) => {
            const result = updateDish(dishes, editingDish.id, name, ingredientsText);
            if ('error' in result) {
              return { kind: 'name', message: result.error };
            }
            const beforeSplit = getSplitShoppingList();
            const nextDishes = result;
            const nextSelectedIds = keepExisting(selectedIds, nextDishes);
            const nextSplit = getSplitShoppingList(
              nextDishes,
              nextSelectedIds,
              customItems,
              pantry,
            );
            const nextBought = keepListed(
              dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
              nextSplit.toBuy,
            );

            const saved = saveAllOrNothing(
              window.localStorage,
              [STORAGE_KEY, SHOPPING_STORAGE_KEY],
              () => {
                saveDishes(window.localStorage, nextDishes);
                saveShopping(window.localStorage, {
                  dishIds: nextSelectedIds,
                  bought: nextBought,
                  custom: customItems,
                });
              },
            );
            if (!saved) {
              return { kind: 'save', message: SAVE_DISH_ERROR_MESSAGE };
            }

            dishes = nextDishes;
            selectedIds = nextSelectedIds;
            bought = nextBought;
            editingId = null;
            editDraft = null;
            dishError = null;
            shoppingError = null;
            shoppingNeedsBoughtSync = false;
            updateMenu();
            updateShoppingList(nextSplit);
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

    if (cookingDishId !== null) {
      const cookingDish = visibleDishes.find((dish) => dish.id === cookingDishId);
      const cookingArticle = findDishArticle(cookingDishId);

      if (cookingDish && cookingArticle && cookingDish.id !== editingId) {
        const panelContainer = document.createElement('div');
        panelContainer.className = 'cooked-panel-container';
        cookingArticle.append(panelContainer);
        renderCurrentCookedPanel(panelContainer, cookingDish);
      }
    }
  };

  renderSearchBar(searchContainer, (nextQuery) => {
    query = nextQuery;
    updateMenu();
  });

  renderRandomPick(randomPickContainer, getVisibleDishes);
  updateMenu();
  updateShoppingList(initialSplit);

  const shoppingCustomDialog = createDialog({
    id: 'shopping-custom-dialog',
    title: 'Dopisz do listy',
    initialFocus: '#custom-item-input',
  });

  const shoppingCustomForm = renderCustomItemForm(
    shoppingCustomDialog.body,
    (text) => {
      const beforeSplit = getSplitShoppingList();
      const result = addCustom(customItems, text, beforeSplit.toBuy);
      if ('error' in result) {
        return result.error;
      }

      const nextCustom = result.custom;
      const nextSplit = getSplitShoppingList(
        dishes,
        selectedIds,
        nextCustom,
        pantry,
      );
      const nextBought = keepListed(
        dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
        nextSplit.toBuy,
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
      shoppingError = null;
      shoppingNeedsBoughtSync = false;
      updateShoppingList(nextSplit);
      return null;
    },
  );

  shoppingAddTrigger.addEventListener('click', () => {
    shoppingCustomForm.clearStatus();
    shoppingCustomDialog.open();
  });

  updatePantry();

  const pantryCustomDialog = createDialog({
    id: 'pantry-custom-dialog',
    title: 'Dopisz do domu',
    initialFocus: '#pantry-item-input',
  });

  const pantryCustomForm = renderCustomItemForm(
    pantryCustomDialog.body,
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

      const beforeSplit = getSplitShoppingList();
      pantry = result.pantry;
      pantryError = null;
      updatePantry();
      syncAvailabilityFilter();
      updateMenu();
      syncShoppingAfterPantryChange(beforeSplit.toBuy);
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

  pantryAddTrigger.addEventListener('click', () => {
    pantryCustomForm.clearStatus();
    pantryCustomDialog.open();
  });

  card.append(header, addDishStatus, controls, menuList);

  const addDishDialog = createDialog({
    id: 'add-dish-dialog',
    title: 'Dodaj danie',
    initialFocus: '#dish-name-input',
  });

  renderAddDishForm(addDishDialog.body, (newDish) => {
    const nextDishes = [...dishes, newDish];
    try {
      saveDishes(window.localStorage, nextDishes);
    } catch {
      return SAVE_DISH_ERROR_MESSAGE;
    }

    dishes = nextDishes;
    updateMenu();
    addDishDialog.close();
    addDishStatus.textContent = `Dodano danie: ${newDish.name}.`;
    addDishStatus.hidden = false;
    return null;
  });

  const settingsDialog = createDialog({
    id: 'settings-dialog',
    title: 'Ustawienia',
    initialFocus: 'input[name="theme-mode"]:checked',
  });

  const settingsSections = document.createElement('div');
  settingsSections.className = 'settings-sections';

  const themeSection = document.createElement('section');
  themeSection.className = 'settings-section theme-section';
  themeSection.setAttribute('aria-label', 'Wygląd');

  const themePanel = renderThemePanel(
    themeSection,
    {
      settings: themeSettings,
      resolvedMode: resolvedTheme,
      errorMessage: themeError,
    },
    (nextSettings) => {
      themeSettings = nextSettings;
      resolvedTheme = applyTheme(themeSettings, systemPrefersDark, document);
      try {
        saveTheme(window.localStorage, themeSettings);
        themeError = null;
      } catch {
        themeError = SAVE_THEME_ERROR_MESSAGE;
      }
      themePanel.update({
        settings: themeSettings,
        resolvedMode: resolvedTheme,
        errorMessage: themeError,
      });
    },
  );

  watchSystemTheme((prefersDark) => {
    systemPrefersDark = prefersDark;
    if (themeSettings.mode !== 'system') {
      return;
    }
    resolvedTheme = applyTheme(themeSettings, systemPrefersDark, document);
    themePanel.update({
      settings: themeSettings,
      resolvedMode: resolvedTheme,
      errorMessage: themeError,
    });
  }, window);

  const backupSection = document.createElement('section');
  backupSection.className = 'settings-section backup-section';
  backupSection.setAttribute('aria-label', 'Kopia zapasowa');

  const backupPanel = renderBackupPanel(backupSection, {
    onExport: () => {
      downloadTextFile(
        backupFileName(new Date()),
        createBackup({
          dishes,
          pantry,
          shopping: {
            dishIds: selectedIds,
            bought,
            custom: customItems,
          },
        }),
      );
    },
    onImport: (text) => {
      const parsed = parseBackup(text);
      if ('error' in parsed) {
        return parsed.error;
      }

      if (parsed.version === 2) {
        const confirmed = window.confirm(
          `Wczytać kopię? Obecne dania (${dishes.length}), „Mam w domu” (${pantry.length}) i lista zakupów zostaną zastąpione danymi z pliku (dania: ${parsed.dishes.length}, w domu: ${parsed.pantry.length}).`,
        );
        if (!confirmed) {
          return null;
        }

        const nextDishes = parsed.dishes;
        const nextPantry = parsed.pantry;
        const nextSelectedIds = keepExisting(parsed.shopping.dishIds, nextDishes);
        const nextCustom = parsed.shopping.custom;
        const nextSplit = getSplitShoppingList(
          nextDishes,
          nextSelectedIds,
          nextCustom,
          nextPantry,
        );
        const nextBought = keepListed(parsed.shopping.bought, nextSplit.toBuy);

        const saved = saveAllOrNothing(
          window.localStorage,
          [STORAGE_KEY, PANTRY_STORAGE_KEY, SHOPPING_STORAGE_KEY],
          () => {
            saveDishes(window.localStorage, nextDishes);
            savePantry(window.localStorage, nextPantry);
            saveShopping(window.localStorage, {
              dishIds: nextSelectedIds,
              bought: nextBought,
              custom: nextCustom,
            });
          },
        );
        if (!saved) {
          return SAVE_BACKUP_ERROR_MESSAGE;
        }

        dishes = nextDishes;
        pantry = nextPantry;
        selectedIds = nextSelectedIds;
        customItems = nextCustom;
        bought = nextBought;
        editingId = null;
        editDraft = null;
        closeCookedPanel();
        dishError = null;
        pantryError = null;
        shoppingError = null;
        shoppingNeedsBoughtSync = false;
        updatePantry();
        syncAvailabilityFilter();
        updateMenu();
        updateShoppingList(nextSplit);
        return `Wczytano dania: ${nextDishes.length}, w domu: ${nextPantry.length}, lista zakupów.`;
      }

      const confirmed = window.confirm(
        `Wczytać kopię? Obecne dania (${dishes.length}) zostaną zastąpione daniami z pliku (${parsed.dishes.length}).`,
      );
      if (!confirmed) {
        return null;
      }

      const beforeSplit = getSplitShoppingList();
      const nextDishes = parsed.dishes;
      const nextSelectedIds = keepExisting(selectedIds, nextDishes);
      const nextSplit = getSplitShoppingList(
        nextDishes,
        nextSelectedIds,
        customItems,
        pantry,
      );
      const nextBought = keepListed(
        dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
        nextSplit.toBuy,
      );

      const saved = saveAllOrNothing(
        window.localStorage,
        [STORAGE_KEY, SHOPPING_STORAGE_KEY],
        () => {
          saveDishes(window.localStorage, nextDishes);
          saveShopping(window.localStorage, {
            dishIds: nextSelectedIds,
            bought: nextBought,
            custom: customItems,
          });
        },
      );
      if (!saved) {
        return SAVE_BACKUP_ERROR_MESSAGE;
      }

      dishes = nextDishes;
      selectedIds = nextSelectedIds;
      bought = nextBought;
      editingId = null;
      editDraft = null;
      closeCookedPanel();
      dishError = null;
      pantryError = null;
      shoppingError = null;
      shoppingNeedsBoughtSync = false;
      updatePantry();
      syncAvailabilityFilter();
      updateMenu();
      updateShoppingList(nextSplit);
      return `Wczytano dania: ${nextDishes.length}. Starsza kopia zawiera tylko dania.`;
    },
  });

  settingsSections.append(themeSection, backupSection);
  settingsDialog.body.append(settingsSections);

  headerActions = renderHeaderActions(
    headerActionsContainer,
    countToBuy(initialSplit.toBuy, bought),
    {
      onAddDish: () => {
        addDishStatus.textContent = '';
        addDishStatus.hidden = true;
        addDishDialog.open();
      },
      onOpenShopping: () => {
        if (shoppingError !== null) {
          shoppingError = null;
          updateShoppingList();
        }
        shoppingDialog.open();
      },
      onOpenPantry: () => {
        if (pantryError !== null) {
          pantryError = null;
          updatePantry();
        }
        pantryDialog.open();
      },
      onOpenSettings: () => {
        backupPanel.clearStatus();
        settingsDialog.open();
      },
    },
  );

  page.append(
    card,
    addDishDialog.element,
    shoppingDialog.element,
    pantryDialog.element,
    shoppingCustomDialog.element,
    pantryCustomDialog.element,
    settingsDialog.element,
  );
  app.replaceChildren(page);
}

registerServiceWorker();
