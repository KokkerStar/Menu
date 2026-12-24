import './style.css';
import { registerServiceWorker } from './registerServiceWorker';
import { appTitle } from './domain/appTitle';
import { backupFileName, createBackup, parseBackup } from './domain/backup';
import { removeDish, updateDish, type Dish } from './domain/dish';
import { filterDishes } from './domain/filterDishes';
import { newId } from './domain/newId';
import {
  describeDayNutrition,
  describeDishNutrition,
  type MissingItem,
} from './domain/nutrition';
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
  createProduct,
  knownStores,
  removeProduct,
  saveProduct,
  searchProducts,
} from './domain/product';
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
import {
  areWeekPlansEqual,
  clearSlot,
  countDishSlots,
  countPlannedSlots,
  countShoppingDishes,
  findFirstDishSlot,
  formatSlotLabel,
  formatSlotTitle,
  hasPlannedDishes,
  keepExistingDishes,
  moveOrSwapSlot,
  setSlotDish,
  type SlotKey,
  type WeekPlan,
} from './domain/weekPlan';
import { loadDishes, saveDishes, STORAGE_KEY } from './storage/dishStorage';
import {
  loadPantry,
  PANTRY_STORAGE_KEY,
  savePantry,
} from './storage/pantryStorage';
import {
  loadProducts,
  PRODUCT_STORAGE_KEY,
  saveProducts,
} from './storage/productStorage';
import { saveAllOrNothing } from './storage/saveAllOrNothing';
import {
  loadShopping,
  saveShopping,
  SHOPPING_STORAGE_KEY,
} from './storage/shoppingStorage';
import { loadTheme, saveTheme } from './storage/themeStorage';
import {
  loadWeekPlan,
  saveWeekPlan,
  WEEK_PLAN_STORAGE_KEY,
} from './storage/weekPlanStorage';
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
import { renderDishPicker } from './ui/dishPicker';
import { downloadTextFile } from './ui/downloadTextFile';
import { renderEditDishForm, type EditDishDraft } from './ui/editDishForm';
import {
  renderHeaderActions,
  type HeaderActionsHandle,
} from './ui/headerActions';
import { renderMenu, type MenuDishError } from './ui/menuView';
import { renderPantry } from './ui/pantryView';
import { renderProductForm } from './ui/productForm';
import { renderProductsPanel } from './ui/productsPanel';
import { renderRandomPick } from './ui/randomPick';
import { renderSearchBar } from './ui/searchBar';
import { renderShoppingList } from './ui/shoppingListView';
import { renderThemePanel } from './ui/themePanel';
import { renderWeekPlan } from './ui/weekPlanView';

const EMPTY_SEARCH_MESSAGE = 'Brak dań pasujących do wyszukiwania.';
const EMPTY_AVAILABILITY_MESSAGE =
  'Do żadnego dania nie masz wszystkich składników.';
const READY_AVAILABILITY_TEXT = 'Masz wszystko';
const SAVE_BACKUP_ERROR_MESSAGE = 'Nie udało się zapisać danych w przeglądarce.';
const SAVE_COOKED_ERROR_MESSAGE = 'Nie udało się zapisać danych w przeglądarce.';
const SAVE_DISH_ERROR_MESSAGE = 'Nie udało się zapisać danych w przeglądarce.';
const SAVE_SHOPPING_ERROR_MESSAGE = 'Nie udało się zapisać listy w przeglądarce.';
const SAVE_PANTRY_ERROR_MESSAGE = 'Nie udało się zapisać listy w przeglądarce.';
const SAVE_PRODUCTS_ERROR_MESSAGE =
  'Nie udało się zapisać słownika w przeglądarce.';
const SAVE_WEEK_PLAN_ERROR_MESSAGE =
  'Nie udało się zapisać planu w przeglądarce.';
const SAVE_THEME_ERROR_MESSAGE =
  'Nie udało się zapisać wyglądu w przeglądarce.';
const CLEAR_SHOPPING_CONFIRM_MESSAGE =
  'Wyczyścić całą listę zakupów, razem z dopisanymi rzeczami? Dania na karcie zostaną.';
const CLEAR_WEEK_PLAN_CONFIRM_MESSAGE = 'Wyczyścić cały plan tygodnia?';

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
  let products = loadProducts(window.localStorage);
  const getProductSuggestions = () =>
    searchProducts(products, '').map(({ name, ingredientNames }) => ({
      name,
      ingredient: ingredientNames[0] ?? name,
    }));
  const initialShopping = loadShopping(window.localStorage);
  let selectedIds = keepExisting(initialShopping.dishIds, dishes);
  let customItems = initialShopping.custom;
  let weekPlan = keepExistingDishes(loadWeekPlan(window.localStorage), dishes);

  const sameStringList = (a: string[], b: string[]): boolean =>
    a.length === b.length && a.every((item, index) => item === b[index]);

  const getSplitShoppingList = (
    targetDishes: Dish[] = dishes,
    targetSelectedIds: string[] = selectedIds,
    targetCustom: string[] = customItems,
    targetPantry: string[] = pantry,
    targetWeekPlan: WeekPlan = weekPlan,
  ) =>
    splitByPantry(
      buildShoppingList(
        targetDishes,
        countShoppingDishes(targetWeekPlan, targetSelectedIds),
        targetCustom,
      ),
      targetPantry,
    );

  const initialSplit = getSplitShoppingList(
    dishes,
    selectedIds,
    customItems,
    pantry,
    weekPlan,
  );
  let bought = keepListed(initialShopping.bought, initialSplit.toBuy);
  let shoppingNeedsBoughtSync = !sameStringList(initialShopping.bought, bought);
  let shoppingError: string | null = null;
  let pantryError: string | null = null;
  let weekPlanError: string | null = null;
  let activePickerSlot: SlotKey | null = null;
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

  const weekPlanSection = document.createElement('section');
  weekPlanSection.className = 'week-plan-section';
  weekPlanSection.setAttribute('aria-label', 'Plan tygodnia');

  const weekPlanDialog = createDialog({
    id: 'week-plan-dialog',
    title: 'Plan tygodnia',
    initialFocus: '.week-plan-slot-button',
  });
  weekPlanDialog.element.classList.add('week-plan-dialog');
  weekPlanDialog.body.append(weekPlanSection);

  const dishPickerDialog = createDialog({
    id: 'dish-picker-dialog',
    title: 'Wybierz danie',
    initialFocus: '#dish-picker-search',
  });
  dishPickerDialog.element.classList.add('dish-picker-dialog');
  const dishPickerTitle =
    dishPickerDialog.element.querySelector<HTMLHeadingElement>(
      '.app-dialog-title',
    );

  const focusWeekPlanSlot = (slot?: SlotKey): void => {
    if (!weekPlanDialog.element.open) {
      return;
    }
    const buttons = Array.from(
      weekPlanSection.querySelectorAll<HTMLButtonElement>(
        '.week-plan-slot-button',
      ),
    );
    const target =
      slot !== undefined
        ? buttons.find((button) => button.dataset.slot === slot)
        : buttons[0];
    (target ?? buttons[0])?.focus();
  };

  dishPickerDialog.element.addEventListener('close', () => {
    if (dishPickerDialog.element.open) {
      return;
    }
    const slotToFocus = activePickerSlot;
    activePickerSlot = null;
    if (slotToFocus === null || !weekPlanDialog.element.open) {
      return;
    }
    const activeElement = document.activeElement;
    const focusInsideWeekPlan =
      activeElement !== null &&
      activeElement !== weekPlanDialog.element &&
      weekPlanDialog.element.contains(activeElement);
    if (!focusInsideWeekPlan) {
      focusWeekPlanSlot(slotToFocus);
    }
  });

  const commitWeekPlanChange = (
    nextWeekPlan: WeekPlan,
  ): { toBuy: ShoppingItem[]; atHome: ShoppingItem[] } | null => {
    const beforeSplit = getSplitShoppingList();
    const nextSplit = getSplitShoppingList(
      dishes,
      selectedIds,
      customItems,
      pantry,
      nextWeekPlan,
    );
    const nextBought = keepListed(
      dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
      nextSplit.toBuy,
    );
    const saved = saveAllOrNothing(
      window.localStorage,
      [WEEK_PLAN_STORAGE_KEY, SHOPPING_STORAGE_KEY],
      () => {
        saveWeekPlan(window.localStorage, nextWeekPlan);
        saveShopping(window.localStorage, {
          dishIds: selectedIds,
          bought: nextBought,
          custom: customItems,
        });
      },
    );
    if (!saved) {
      return null;
    }

    weekPlan = nextWeekPlan;
    bought = nextBought;
    weekPlanError = null;
    shoppingError = null;
    shoppingNeedsBoughtSync = false;
    return nextSplit;
  };

  const openDishPicker = (slot: SlotKey): void => {
    if (weekPlanError !== null) {
      weekPlanError = null;
      updateWeekPlan();
    }
    focusWeekPlanSlot(slot);
    activePickerSlot = slot;
    if (dishPickerTitle) {
      dishPickerTitle.textContent = formatSlotTitle(slot);
    }
    renderDishPicker(dishPickerDialog.body, dishes, {
      currentDishId: weekPlan[slot] ?? null,
      onSelect: (dishId) => {
        const targetSlot = activePickerSlot;
        if (targetSlot === null) {
          return;
        }
        if (weekPlan[targetSlot] === dishId) {
          if (weekPlanError !== null) {
            weekPlanError = null;
            updateWeekPlan();
          }
          activePickerSlot = null;
          dishPickerDialog.close();
          focusWeekPlanSlot(targetSlot);
          return;
        }
        const nextWeekPlan = setSlotDish(weekPlan, targetSlot, dishId);
        const nextSplit = commitWeekPlanChange(nextWeekPlan);
        if (nextSplit === null) {
          weekPlanError = SAVE_WEEK_PLAN_ERROR_MESSAGE;
          updateWeekPlan();
          activePickerSlot = null;
          dishPickerDialog.close();
          focusWeekPlanSlot(targetSlot);
          return;
        }
        updateWeekPlan();
        updateShoppingList(nextSplit);
        if (cookingDishId !== null) {
          updateMenu();
        }
        activePickerSlot = null;
        dishPickerDialog.close();
        focusWeekPlanSlot(targetSlot);
      },
    });
    dishPickerDialog.open();
    if (dishes.length === 0) {
      dishPickerDialog.element
        .querySelector<HTMLButtonElement>('.app-dialog-close')
        ?.focus();
    }
  };

  const updateWeekPlan = (): void => {
    renderWeekPlan(
      weekPlanSection,
      weekPlan,
      dishes,
      {
        onSelectSlot: (slot) => {
          openDishPicker(slot);
        },
        onClearSlot: (slot) => {
          const nextWeekPlan = clearSlot(weekPlan, slot);
          const nextSplit = commitWeekPlanChange(nextWeekPlan);
          if (nextSplit === null) {
            weekPlanError = SAVE_WEEK_PLAN_ERROR_MESSAGE;
            updateWeekPlan();
            const retryButton = Array.from(
              weekPlanSection.querySelectorAll<HTMLButtonElement>(
                '.week-plan-slot-clear',
              ),
            ).find((button) => button.dataset.slot === slot);
            if (retryButton) {
              retryButton.focus();
            } else {
              focusWeekPlanSlot(slot);
            }
            return;
          }
          updateWeekPlan();
          updateShoppingList(nextSplit);
          if (cookingDishId !== null) {
            updateMenu();
          }
          focusWeekPlanSlot(slot);
        },
        onClearPlan: () => {
          if (!window.confirm(CLEAR_WEEK_PLAN_CONFIRM_MESSAGE)) {
            return;
          }
          const nextWeekPlan: WeekPlan = {};
          const nextSplit = commitWeekPlanChange(nextWeekPlan);
          if (nextSplit === null) {
            weekPlanError = SAVE_WEEK_PLAN_ERROR_MESSAGE;
            updateWeekPlan();
            const clearButton =
              weekPlanSection.querySelector<HTMLButtonElement>(
                '.week-plan-clear',
              );
            if (clearButton) {
              clearButton.focus();
            } else {
              focusWeekPlanSlot();
            }
            return;
          }
          updateWeekPlan();
          updateShoppingList(nextSplit);
          if (cookingDishId !== null) {
            updateMenu();
          }
          focusWeekPlanSlot();
        },
        onDropDish: (slot, dishId) => {
          if (!dishes.some((dish) => dish.id === dishId)) {
            return;
          }
          const nextWeekPlan = setSlotDish(weekPlan, slot, dishId);
          if (areWeekPlansEqual(weekPlan, nextWeekPlan)) {
            return;
          }
          const nextSplit = commitWeekPlanChange(nextWeekPlan);
          if (nextSplit === null) {
            weekPlanError = SAVE_WEEK_PLAN_ERROR_MESSAGE;
            updateWeekPlan();
            return;
          }
          updateWeekPlan();
          updateShoppingList(nextSplit);
          if (cookingDishId !== null) {
            updateMenu();
          }
        },
        onMoveOrSwapSlot: (fromSlot, toSlot) => {
          if (fromSlot === toSlot) {
            return;
          }
          const nextWeekPlan = moveOrSwapSlot(weekPlan, fromSlot, toSlot);
          if (areWeekPlansEqual(weekPlan, nextWeekPlan)) {
            return;
          }
          const nextSplit = commitWeekPlanChange(nextWeekPlan);
          if (nextSplit === null) {
            weekPlanError = SAVE_WEEK_PLAN_ERROR_MESSAGE;
            updateWeekPlan();
            return;
          }
          updateWeekPlan();
          updateShoppingList(nextSplit);
          if (cookingDishId !== null) {
            updateMenu();
          }
        },
      },
      {
        errorMessage: weekPlanError,
        describeDay: (dayDishes) => describeDayNutrition(dayDishes, products),
      },
    );
  };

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
          const confirmMessage = hasPlannedDishes(weekPlan)
            ? `${CLEAR_SHOPPING_CONFIRM_MESSAGE} Rzeczy z planu tygodnia zostaną.`
            : CLEAR_SHOPPING_CONFIRM_MESSAGE;
          if (!window.confirm(confirmMessage)) {
            return;
          }
          const beforeSplit = getSplitShoppingList();
          const nextSelectedIds: string[] = [];
          const nextCustom: string[] = [];
          const nextSplit = getSplitShoppingList(
            dishes,
            nextSelectedIds,
            nextCustom,
            pantry,
            weekPlan,
          );
          const nextBought = keepListed(
            dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
            nextSplit.toBuy,
          );
          try {
            saveShopping(window.localStorage, {
              dishIds: nextSelectedIds,
              bought: nextBought,
              custom: nextCustom,
            });
          } catch {
            shoppingError = SAVE_SHOPPING_ERROR_MESSAGE;
            updateShoppingList(beforeSplit);
            const clearButton = shoppingListContainer.querySelector<HTMLButtonElement>(
              '.shopping-list-clear',
            );
            (clearButton ?? shoppingAddTrigger).focus();
            return;
          }
          selectedIds = nextSelectedIds;
          bought = nextBought;
          customItems = nextCustom;
          dishError = null;
          shoppingError = null;
          shoppingNeedsBoughtSync = false;
          updateMenu();
          updateShoppingList(nextSplit);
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

          const focusMoveButtonOnError = () => {
            const moveButton = shoppingListContainer.querySelector<HTMLButtonElement>(
              '.shopping-list-move-to-pantry',
            );
            (moveButton ?? shoppingAddTrigger).focus();
          };

          const saved = saveAllOrNothing(
            window.localStorage,
            [PANTRY_STORAGE_KEY, SHOPPING_STORAGE_KEY],
            () => {
              savePantry(window.localStorage, nextPantry);
              saveShopping(window.localStorage, {
                dishIds: selectedIds,
                bought: nextBought,
                custom: nextCustom,
              });
            },
          );
          if (!saved) {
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
        plannedSlotCount: countPlannedSlots(weekPlan),
      },
    );
  };

  const renderCurrentCookedPanel = (
    panelContainer: HTMLElement,
    dish: Dish,
  ) => {
    const items = pantryItemsForDish(dish, pantry);
    const plannedSlot = findFirstDishSlot(weekPlan, dish.id);
    const clearedSlotLabel =
      plannedSlot !== null ? formatSlotLabel(plannedSlot) : null;
    renderCookedPanel(panelContainer, {
      dishName: dish.name,
      items,
      checkedKeys: cookedCheckedKeys,
      errorMessage: cookedError,
      clearedSlotLabel,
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
        const slotToClear = findFirstDishSlot(weekPlan, targetDishId);
        const nextWeekPlan =
          slotToClear !== null ? clearSlot(weekPlan, slotToClear) : weekPlan;
        const nextSplit = getSplitShoppingList(
          dishes,
          nextSelectedIds,
          customItems,
          nextPantry,
          nextWeekPlan,
        );
        const nextBought = keepListed(
          dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
          nextSplit.toBuy,
        );

        const keysToSave =
          slotToClear !== null
            ? [PANTRY_STORAGE_KEY, SHOPPING_STORAGE_KEY, WEEK_PLAN_STORAGE_KEY]
            : [PANTRY_STORAGE_KEY, SHOPPING_STORAGE_KEY];

        const saved = saveAllOrNothing(
          window.localStorage,
          keysToSave,
          () => {
            savePantry(window.localStorage, nextPantry);
            saveShopping(window.localStorage, {
              dishIds: nextSelectedIds,
              bought: nextBought,
              custom: customItems,
            });
            if (slotToClear !== null) {
              saveWeekPlan(window.localStorage, nextWeekPlan);
            }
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
        weekPlan = nextWeekPlan;
        dishError = null;
        pantryError = null;
        shoppingError = null;
        weekPlanError = null;
        shoppingNeedsBoughtSync = false;
        closeCookedPanel();
        updatePantry();
        syncAvailabilityFilter();
        updateMenu();
        updateShoppingList(nextSplit);
        if (slotToClear !== null) {
          updateWeekPlan();
        }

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
          const plannedSlotsCount = countDishSlots(weekPlan, id);
          const confirmMessage =
            plannedSlotsCount > 0
              ? `Usunąć „${dish.name}”? Zniknie też z planu tygodnia (pola: ${plannedSlotsCount}).`
              : `Usunąć „${dish.name}”?`;
          if (!window.confirm(confirmMessage)) {
            return;
          }
          const beforeSplit = getSplitShoppingList();
          const nextDishes = removeDish(dishes, id);
          const nextSelectedIds = keepExisting(selectedIds, nextDishes);
          const nextWeekPlan = keepExistingDishes(weekPlan, nextDishes);
          const nextSplit = getSplitShoppingList(
            nextDishes,
            nextSelectedIds,
            customItems,
            pantry,
            nextWeekPlan,
          );
          const nextBought = keepListed(
            dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
            nextSplit.toBuy,
          );

          const saved = saveAllOrNothing(
            window.localStorage,
            [STORAGE_KEY, SHOPPING_STORAGE_KEY, WEEK_PLAN_STORAGE_KEY],
            () => {
              saveDishes(window.localStorage, nextDishes);
              saveShopping(window.localStorage, {
                dishIds: nextSelectedIds,
                bought: nextBought,
                custom: customItems,
              });
              saveWeekPlan(window.localStorage, nextWeekPlan);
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
          weekPlan = nextWeekPlan;
          if (editingId === id) {
            editingId = null;
            editDraft = null;
          }
          if (cookingDishId === id) {
            closeCookedPanel();
          }
          dishError = null;
          shoppingError = null;
          weekPlanError = null;
          shoppingNeedsBoughtSync = false;
          updateMenu();
          updateShoppingList(nextSplit);
          updateWeekPlan();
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
      {
        describe: (dish) => describeDishNutrition(dish, products),
        onMissingAction: openProductFormFromCard,
      },
    );

    if (editingId !== null) {
      const editingDish = visibleDishes.find((dish) => dish.id === editingId);
      const editingArticle = findDishArticle(editingId);

      if (editingDish && editingArticle) {
        editingArticle.classList.add('dish--editing');
        renderEditDishForm(
          editingArticle,
          editingDish,
          ({ name, ingredientsText, servingsText }) => {
            const result = updateDish(
              dishes,
              editingDish.id,
              name,
              ingredientsText,
              servingsText,
            );
            if ('error' in result) {
              return { kind: result.field ?? 'name', message: result.error };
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
            updateWeekPlan();
            return null;
          },
          () => {
            editingId = null;
            editDraft = null;
            updateMenu();
          },
          {
            draft: editDraft ?? undefined,
            onDraftChange: (draft) => {
              editDraft = draft;
            },
            products: getProductSuggestions(),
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

    randomPick.refresh();
  };

  renderSearchBar(searchContainer, (nextQuery) => {
    query = nextQuery;
    updateMenu();
  });

  const randomPick = renderRandomPick(randomPickContainer, getVisibleDishes);
  updateMenu();
  updateShoppingList(initialSplit);
  updateWeekPlan();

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

  const handleAddDish = (newDish: Dish): string | null => {
    const nextDishes = [...dishes, newDish];
    try {
      saveDishes(window.localStorage, nextDishes);
    } catch {
      return SAVE_DISH_ERROR_MESSAGE;
    }

    dishes = nextDishes;
    updateMenu();
    updateWeekPlan();
    addDishDialog.close();
    addDishStatus.textContent = `Dodano danie: ${newDish.name}.`;
    addDishStatus.hidden = false;
    return null;
  };
  const addDishForm = renderAddDishForm(addDishDialog.body, handleAddDish, {
    getProducts: getProductSuggestions,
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
          weekPlan,
          products,
        }),
      );
    },
    onImport: (text) => {
      const parsed = parseBackup(text);
      if ('error' in parsed) {
        return parsed.error;
      }

      if (parsed.version !== 1) {
        const nextProducts = parsed.version === 4 ? parsed.products : null;
        const confirmed = window.confirm(
          parsed.version === 4
            ? `Wczytać kopię? Obecne dania (${dishes.length}), „Mam w domu” (${pantry.length}), lista zakupów, plan tygodnia i słownik produktów (${products.length}) zostaną zastąpione danymi z pliku (dania: ${parsed.dishes.length}, w domu: ${parsed.pantry.length}, pola planu: ${countPlannedSlots(parsed.weekPlan)}, produkty: ${parsed.products.length}).`
            : parsed.version === 3
              ? `Wczytać kopię? Obecne dania (${dishes.length}), „Mam w domu” (${pantry.length}), lista zakupów i plan tygodnia zostaną zastąpione danymi z pliku (dania: ${parsed.dishes.length}, w domu: ${parsed.pantry.length}, pola planu: ${countPlannedSlots(parsed.weekPlan)}).`
              : `Wczytać kopię? Obecne dania (${dishes.length}), „Mam w domu” (${pantry.length}) i lista zakupów zostaną zastąpione danymi z pliku (dania: ${parsed.dishes.length}, w domu: ${parsed.pantry.length}).`,
        );
        if (!confirmed) {
          return null;
        }

        const nextDishes = parsed.dishes;
        const nextPantry = parsed.pantry;
        const nextSelectedIds = keepExisting(parsed.shopping.dishIds, nextDishes);
        const nextCustom = parsed.shopping.custom;
        const nextWeekPlan =
          parsed.version === 2
            ? keepExistingDishes(weekPlan, nextDishes)
            : parsed.weekPlan;
        const nextSplit = getSplitShoppingList(
          nextDishes,
          nextSelectedIds,
          nextCustom,
          nextPantry,
          nextWeekPlan,
        );
        const nextBought = keepListed(parsed.shopping.bought, nextSplit.toBuy);

        const saved = saveAllOrNothing(
          window.localStorage,
          [
            STORAGE_KEY,
            PANTRY_STORAGE_KEY,
            SHOPPING_STORAGE_KEY,
            WEEK_PLAN_STORAGE_KEY,
            PRODUCT_STORAGE_KEY,
          ],
          () => {
            saveDishes(window.localStorage, nextDishes);
            savePantry(window.localStorage, nextPantry);
            saveShopping(window.localStorage, {
              dishIds: nextSelectedIds,
              bought: nextBought,
              custom: nextCustom,
            });
            saveWeekPlan(window.localStorage, nextWeekPlan);
            if (nextProducts !== null) {
              saveProducts(window.localStorage, nextProducts);
            }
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
        weekPlan = nextWeekPlan;
        if (nextProducts !== null) {
          products = nextProducts;
          closeProductForm();
          productsPanel.update(products);
        }
        editingId = null;
        editDraft = null;
        closeCookedPanel();
        dishError = null;
        pantryError = null;
        shoppingError = null;
        weekPlanError = null;
        shoppingNeedsBoughtSync = false;
        updatePantry();
        syncAvailabilityFilter();
        updateMenu();
        updateShoppingList(nextSplit);
        updateWeekPlan();
        const loadedText = `Wczytano dania: ${nextDishes.length}, w domu: ${nextPantry.length}, lista zakupów`;
        if (nextProducts !== null) {
          return `${loadedText}, plan tygodnia i słownik produktów: ${nextProducts.length}.`;
        }
        return parsed.version === 3
          ? `${loadedText} i plan tygodnia. Starsza kopia nie zawiera słownika produktów ani porcji.`
          : `${loadedText}. Starsza kopia nie zawiera słownika produktów, porcji ani planu tygodnia.`;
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
      const nextWeekPlan = keepExistingDishes(weekPlan, nextDishes);
      const nextSplit = getSplitShoppingList(
        nextDishes,
        nextSelectedIds,
        customItems,
        pantry,
        nextWeekPlan,
      );
      const nextBought = keepListed(
        dropChangedBought(bought, beforeSplit.toBuy, nextSplit.toBuy),
        nextSplit.toBuy,
      );

      const saved = saveAllOrNothing(
        window.localStorage,
        [STORAGE_KEY, SHOPPING_STORAGE_KEY, WEEK_PLAN_STORAGE_KEY],
        () => {
          saveDishes(window.localStorage, nextDishes);
          saveShopping(window.localStorage, {
            dishIds: nextSelectedIds,
            bought: nextBought,
            custom: customItems,
          });
          saveWeekPlan(window.localStorage, nextWeekPlan);
        },
      );
      if (!saved) {
        return SAVE_BACKUP_ERROR_MESSAGE;
      }

      dishes = nextDishes;
      selectedIds = nextSelectedIds;
      bought = nextBought;
      weekPlan = nextWeekPlan;
      editingId = null;
      editDraft = null;
      closeCookedPanel();
      dishError = null;
      pantryError = null;
      shoppingError = null;
      weekPlanError = null;
      shoppingNeedsBoughtSync = false;
      updatePantry();
      syncAvailabilityFilter();
      updateMenu();
      updateShoppingList(nextSplit);
      updateWeekPlan();
      return `Wczytano dania: ${nextDishes.length}. Starsza kopia zawiera tylko dania, bez słownika produktów, porcji i planu tygodnia.`;
    },
  });

  const productsDialog = createDialog({
    id: 'products-dialog',
    title: 'Słownik produktów',
    initialFocus: '.products-add',
  });
  const productFormDialog = createDialog({
    id: 'product-form-dialog',
    title: 'Dodaj produkt',
    initialFocus: '#product-name',
  });

  // Przypadkowo zamknięty formularz zachowuje wpisane dane do zapisu lub „Anuluj”
  let productFormTarget: string | null = null;
  // Składnik na karcie, z którego otwarto formularz. Null oznacza „Ustawienia”.
  let productFormOrigin: { dishId: string; itemName: string } | null = null;

  const missingButtons = (dishId: string): HTMLButtonElement[] =>
    Array.from(
      findDishArticle(dishId)?.querySelectorAll<HTMLButtonElement>(
        '.dish-missing-button',
      ) ?? [],
    );

  const closeProductForm = (): void => {
    productFormTarget = null;
    productFormDialog.close();
    productFormDialog.body.replaceChildren();
  };

  const openProductForm = (id: string | null, initialName?: string): void => {
    productsPanel.clearMessages();
    productFormOrigin = null;
    const target = id ?? `new:${initialName ?? ''}`;
    if (productFormTarget !== target) {
      const product = products.find((item) => item.id === id) ?? null;
      const title =
        productFormDialog.element.querySelector<HTMLHeadingElement>(
          '.app-dialog-title',
        );
      if (title) {
        title.textContent = product ? 'Edytuj produkt' : 'Dodaj produkt';
      }
      renderProductForm(productFormDialog.body, {
        product,
        initialName,
        stores: knownStores(products),
        onSave: (input) => {
          const result = createProduct(input, product?.id ?? newId(), products);
          if ('errors' in result) {
            return result.errors;
          }

          const nextProducts = saveProduct(products, result.product);
          try {
            saveProducts(window.localStorage, nextProducts);
          } catch {
            return SAVE_PRODUCTS_ERROR_MESSAGE;
          }

          const origin = productFormOrigin;
          const namesBefore = origin
            ? missingButtons(origin.dishId).map(({ dataset }) => dataset.itemName)
            : [];
          products = nextProducts;
          updateMenu();
          updateWeekPlan();
          productsPanel.update(products);
          closeProductForm();
          if (origin) {
            const laterNames = namesBefore.slice(
              namesBefore.indexOf(origin.itemName) + 1,
            );
            const buttons = missingButtons(origin.dishId);
            const next =
              buttons.find(({ dataset }) =>
                laterNames.includes(dataset.itemName),
              ) ??
              buttons[0] ??
              findDishArticle(origin.dishId)?.querySelector<HTMLButtonElement>(
                '.dish-action-button',
              );
            next?.focus();
            return null;
          }

          productsPanel.showStatus(
            `${product ? 'Zapisano' : 'Dodano'} produkt: ${result.product.name}.`,
          );
          if (product) {
            productsPanel.focusProduct(product.id);
          } else {
            productsPanel.focusAdd();
          }
          return null;
        },
        onCancel: closeProductForm,
      });
      productFormTarget = target;
    }
    productFormDialog.open();
  };

  function openProductFormFromCard(dishId: string, item: MissingItem): void {
    const { action } = item;
    if (action === null) {
      return;
    }

    const isNew = action.kind === 'add-product';
    openProductForm(
      isNew ? null : action.productId,
      isNew ? action.name : undefined,
    );
    productFormOrigin = { dishId, itemName: item.name };
    productFormDialog.body
      .querySelector<HTMLInputElement>(
        `#product-${isNew ? 'kcal' : action.unit}`,
      )
      ?.focus();
  }

  const productsPanel = renderProductsPanel(productsDialog.body, products, {
    onAdd: () => openProductForm(null),
    onEdit: (id) => openProductForm(id),
    onRemove: (id) => {
      const product = products.find((item) => item.id === id);
      if (
        !product ||
        !window.confirm(`Usunąć produkt „${product.name}” ze słownika?`)
      ) {
        return;
      }

      const nextProducts = removeProduct(products, id);
      try {
        saveProducts(window.localStorage, nextProducts);
      } catch {
        productsPanel.showError(SAVE_PRODUCTS_ERROR_MESSAGE);
        return;
      }

      products = nextProducts;
      updateMenu();
      updateWeekPlan();
      if (productFormTarget === id) {
        closeProductForm();
      }
      productsPanel.update(products);
      productsPanel.showStatus(`Usunięto produkt: ${product.name}.`);
      productsPanel.focusAdd();
    },
  });
  productsDialog.body.classList.add('products-panel');

  const productsSection = document.createElement('section');
  productsSection.className = 'products-section';
  productsSection.setAttribute('aria-label', 'Słownik produktów');
  const productsHeading = document.createElement('h3');
  productsHeading.className = 'backup-heading';
  productsHeading.textContent = 'Słownik produktów';
  const productsDescription = document.createElement('p');
  productsDescription.className = 'backup-description';
  productsDescription.textContent =
    'Produkty z kaloriami z etykiety, zapisane w tej przeglądarce.';
  const productsOpenButton = document.createElement('button');
  productsOpenButton.type = 'button';
  productsOpenButton.className = 'backup-button products-open';
  productsOpenButton.textContent = 'Otwórz słownik';
  productsOpenButton.addEventListener('click', () => {
    productsPanel.clearMessages();
    productsDialog.open();
  });
  productsSection.append(
    productsHeading,
    productsDescription,
    productsOpenButton,
  );

  settingsSections.append(themeSection, productsSection, backupSection);
  settingsDialog.body.append(settingsSections);

  headerActions = renderHeaderActions(
    headerActionsContainer,
    countToBuy(initialSplit.toBuy, bought),
    {
      onAddDish: () => {
        addDishStatus.textContent = '';
        addDishStatus.hidden = true;
        addDishForm.refreshProducts();
        addDishDialog.open();
      },
      onOpenWeekPlan: () => {
        if (weekPlanError !== null) {
          weekPlanError = null;
          updateWeekPlan();
        }
        weekPlanDialog.open();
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
    weekPlanDialog.element,
    dishPickerDialog.element,
    shoppingDialog.element,
    pantryDialog.element,
    shoppingCustomDialog.element,
    pantryCustomDialog.element,
    settingsDialog.element,
    productsDialog.element,
    productFormDialog.element,
  );
  app.replaceChildren(page);
}

// Safari na iPhonie pokazuje stan :active dopiero, gdy strona słucha dotyku.
document.addEventListener('touchstart', () => {}, { passive: true });

registerServiceWorker();
