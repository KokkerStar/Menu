import { formatIngredients, type Dish } from '../domain/dish';
import { filterDishes } from '../domain/filterDishes';
import type { DayNutritionText } from '../domain/nutrition';
import {
  DAYS,
  makeSlotKey,
  MEALS,
  type SlotKey,
  type WeekPlan,
} from '../domain/weekPlan';

const EMPTY_SLOT_PLACEHOLDER = 'Wybierz danie';
const CLEAR_PLAN_LABEL = 'Wyczyść plan';
const SIDEBAR_SEARCH_INPUT_ID = 'week-plan-dish-search';
const SIDEBAR_EMPTY_MENU_MESSAGE = 'Karta jest pusta. Najpierw dodaj danie.';
const SIDEBAR_EMPTY_SEARCH_MESSAGE = 'Brak dań pasujących do wyszukiwania.';
const DRAG_MIME_TYPE = 'application/x-menu-week-plan-drag';

type ActiveDrag =
  | { kind: 'dish'; dishId: string }
  | { kind: 'slot'; fromSlot: SlotKey; dishId: string };

const containerCleanups = new WeakMap<HTMLElement, () => void>();

export type WeekPlanHandlers = {
  onSelectSlot: (slot: SlotKey) => void;
  onClearSlot: (slot: SlotKey) => void;
  onClearPlan: () => void;
  onDropDish?: (slot: SlotKey, dishId: string) => void;
  onMoveOrSwapSlot?: (fromSlot: SlotKey, toSlot: SlotKey) => void;
};

export type WeekPlanViewOptions = {
  errorMessage?: string | null;
  /** Kalorie dnia na podstawie dań ze wszystkich posiłków. */
  describeDay?: (dishes: Dish[]) => DayNutritionText | null;
};

export function renderWeekPlan(
  container: HTMLElement,
  plan: WeekPlan,
  dishes: readonly Dish[],
  handlers: WeekPlanHandlers,
  options?: WeekPlanViewOptions,
): void {
  const existingSearchInput = container.querySelector<HTMLInputElement>(
    `#${SIDEBAR_SEARCH_INPUT_ID}`,
  );
  const preservedSearchQuery = existingSearchInput?.value ?? '';
  const preservedSidebarScroll =
    container.querySelector<HTMLElement>('.week-plan-sidebar-results')
      ?.scrollTop ?? 0;

  containerCleanups.get(container)?.();
  containerCleanups.delete(container);

  const dishById = new Map<string, Dish>(dishes.map((dish) => [dish.id, dish]));
  const dishList = [...dishes];
  const children: HTMLElement[] = [];

  let activeDrag: ActiveDrag | null = null;
  let draggingElement: HTMLElement | null = null;
  let draggingClass = '';
  let currentDropSlot: HTMLElement | null = null;
  let attachedDialog: HTMLDialogElement | null = null;

  const clearDropTarget = (): void => {
    if (currentDropSlot !== null) {
      currentDropSlot.classList.remove('week-plan-slot--drop-target');
      currentDropSlot = null;
    }
  };

  const handleDragKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || activeDrag === null) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    clearDragState();
  };

  const handleDialogCancel = (event: Event): void => {
    if (activeDrag === null) {
      return;
    }
    event.preventDefault();
    clearDragState();
  };

  const clearDragState = (): void => {
    clearDropTarget();
    if (draggingElement !== null && draggingClass.length > 0) {
      draggingElement.classList.remove(draggingClass);
    }
    draggingElement = null;
    draggingClass = '';
    activeDrag = null;
    document.removeEventListener('keydown', handleDragKeyDown, true);
    if (attachedDialog !== null) {
      attachedDialog.removeEventListener('cancel', handleDialogCancel);
      attachedDialog = null;
    }
  };

  const startDrag = (
    payload: ActiveDrag,
    sourceElement: HTMLElement,
    sourceDraggingClass: string,
    event: DragEvent,
  ): void => {
    if (!dishById.has(payload.dishId)) {
      event.preventDefault();
      return;
    }
    clearDragState();
    activeDrag = payload;
    draggingElement = sourceElement;
    draggingClass = sourceDraggingClass;
    sourceElement.classList.add(sourceDraggingClass);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed =
        payload.kind === 'dish' ? 'copy' : 'move';
      event.dataTransfer.setData(DRAG_MIME_TYPE, JSON.stringify(payload));
    }
    document.addEventListener('keydown', handleDragKeyDown, true);
    const dialog = container.closest('dialog');
    if (dialog instanceof HTMLDialogElement) {
      attachedDialog = dialog;
      dialog.addEventListener('cancel', handleDialogCancel);
    }
  };

  const canDropOnSlot = (slot: SlotKey): boolean => {
    if (activeDrag === null) {
      return false;
    }
    if (!dishById.has(activeDrag.dishId)) {
      return false;
    }
    if (activeDrag.kind === 'slot' && activeDrag.fromSlot === slot) {
      return false;
    }
    return true;
  };

  containerCleanups.set(container, clearDragState);

  let hasAnyDish = false;
  const grid = document.createElement('div');
  grid.className = 'week-plan-grid';

  for (const day of DAYS) {
    const daySection = document.createElement('section');
    daySection.className = 'week-plan-day';
    daySection.dataset.day = day.id;

    const heading = document.createElement('h3');
    heading.className = 'week-plan-day-heading';
    heading.textContent = day.label;
    daySection.append(heading);
    const dayDishes: Dish[] = [];

    for (const meal of MEALS) {
      const slot = makeSlotKey(day.id, meal.id);
      const dishId = Object.prototype.hasOwnProperty.call(plan, slot)
        ? plan[slot]
        : undefined;
      const dish = typeof dishId === 'string' ? dishById.get(dishId) : undefined;
      if (dish) {
        hasAnyDish = true;
        dayDishes.push(dish);
      }

      const slotBox = document.createElement('div');
      slotBox.className = 'week-plan-slot';
      slotBox.dataset.slot = slot;
      if (dish) {
        slotBox.classList.add('week-plan-slot--filled');
      }

      slotBox.addEventListener('dragenter', (event) => {
        if (!canDropOnSlot(slot)) {
          return;
        }
        event.preventDefault();
        if (currentDropSlot !== slotBox) {
          clearDropTarget();
          currentDropSlot = slotBox;
          slotBox.classList.add('week-plan-slot--drop-target');
        }
      });

      slotBox.addEventListener('dragover', (event) => {
        if (!canDropOnSlot(slot)) {
          return;
        }
        event.preventDefault();
        if (event.dataTransfer) {
          event.dataTransfer.dropEffect =
            activeDrag?.kind === 'dish' ? 'copy' : 'move';
        }
        if (currentDropSlot !== slotBox) {
          clearDropTarget();
          currentDropSlot = slotBox;
          slotBox.classList.add('week-plan-slot--drop-target');
        }
      });

      slotBox.addEventListener('dragleave', (event) => {
        const related = event.relatedTarget as Node | null;
        if (related !== null && slotBox.contains(related)) {
          return;
        }
        if (currentDropSlot === slotBox) {
          clearDropTarget();
        }
      });

      slotBox.addEventListener('drop', (event) => {
        if (!canDropOnSlot(slot) || activeDrag === null) {
          clearDragState();
          return;
        }
        event.preventDefault();
        const drag = activeDrag;
        clearDragState();
        if (drag.kind === 'dish') {
          handlers.onDropDish?.(slot, drag.dishId);
        } else if (drag.fromSlot !== slot) {
          handlers.onMoveOrSwapSlot?.(drag.fromSlot, slot);
        }
      });

      const slotButton = document.createElement('button');
      slotButton.type = 'button';
      slotButton.className = 'week-plan-slot-button';
      slotButton.dataset.slot = slot;
      slotButton.setAttribute('aria-haspopup', 'dialog');
      slotButton.setAttribute(
        'aria-label',
        dish
          ? `${day.label}, ${meal.label}: ${dish.name}. Zmień danie`
          : `${day.label}, ${meal.label}: puste. Wybierz danie`,
      );

      const mealLabel = document.createElement('span');
      mealLabel.className = 'week-plan-slot-meal';
      mealLabel.setAttribute('aria-hidden', 'true');
      mealLabel.textContent = meal.label;
      slotButton.append(mealLabel);

      if (dish) {
        const dishName = document.createElement('span');
        dishName.className = 'week-plan-slot-dish';
        dishName.textContent = dish.name;
        slotButton.append(dishName);

        slotButton.draggable = true;
        slotButton.addEventListener('dragstart', (event) => {
          startDrag(
            { kind: 'slot', fromSlot: slot, dishId: dish.id },
            slotBox,
            'week-plan-slot--dragging',
            event,
          );
        });
        slotButton.addEventListener('dragend', () => {
          clearDragState();
        });
      } else {
        const placeholder = document.createElement('span');
        placeholder.className = 'week-plan-slot-placeholder';
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.textContent = EMPTY_SLOT_PLACEHOLDER;
        slotButton.append(placeholder);
      }

      slotButton.addEventListener('click', () => {
        handlers.onSelectSlot(slot);
      });

      slotBox.append(slotButton);

      if (dish) {
        const clearButton = document.createElement('button');
        clearButton.type = 'button';
        clearButton.className = 'week-plan-slot-clear';
        clearButton.dataset.slot = slot;
        clearButton.setAttribute(
          'aria-label',
          `Wyczyść: ${day.label}, ${meal.label}`,
        );
        clearButton.textContent = '✕';
        clearButton.addEventListener('click', () => {
          handlers.onClearSlot(slot);
        });
        slotBox.append(clearButton);
      }

      daySection.append(slotBox);
    }

    const nutrition = options?.describeDay?.(dayDishes) ?? null;
    if (nutrition !== null) {
      const nutritionBox = document.createElement('div');
      nutritionBox.className = 'week-plan-day-nutrition';
      for (const [className, text] of [
        ['week-plan-day-kcal', nutrition.summary],
        ['week-plan-day-missing', nutrition.missing],
      ] as const) {
        if (text !== null) {
          const line = document.createElement('p');
          line.className = className;
          line.textContent = text;
          nutritionBox.append(line);
        }
      }
      daySection.append(nutritionBox);
    }

    grid.append(daySection);
  }

  const sidebar = document.createElement('aside');
  sidebar.className = 'week-plan-sidebar';
  sidebar.setAttribute('aria-label', 'Lista dań do przeciągnięcia');

  const sidebarHeading = document.createElement('h3');
  sidebarHeading.className = 'week-plan-sidebar-heading';
  sidebarHeading.textContent = 'Dania';
  sidebar.append(sidebarHeading);

  if (dishList.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'week-plan-sidebar-empty';
    empty.textContent = SIDEBAR_EMPTY_MENU_MESSAGE;
    sidebar.append(empty);
  } else {
    const hint = document.createElement('p');
    hint.className = 'week-plan-sidebar-hint';
    hint.textContent = 'Przeciągnij danie na pole planu.';
    sidebar.append(hint);

    const searchField = document.createElement('div');
    searchField.className = 'week-plan-sidebar-search';

    const searchLabel = document.createElement('label');
    searchLabel.className = 'search-label week-plan-sidebar-search-label';
    searchLabel.htmlFor = SIDEBAR_SEARCH_INPUT_ID;
    searchLabel.textContent = 'Szukaj po nazwie lub składniku';

    const searchInput = document.createElement('input');
    searchInput.id = SIDEBAR_SEARCH_INPUT_ID;
    searchInput.className = 'search-input week-plan-sidebar-search-input';
    searchInput.type = 'search';
    searchInput.name = 'weekPlanDishSearch';
    searchInput.autocomplete = 'off';
    searchInput.value = preservedSearchQuery;

    searchField.append(searchLabel, searchInput);
    sidebar.append(searchField);

    const resultsContainer = document.createElement('div');
    resultsContainer.className = 'week-plan-sidebar-results';

    const renderSidebarDishes = (query: string): void => {
      const matching = filterDishes(dishList, query);
      if (matching.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'week-plan-sidebar-empty';
        empty.textContent = SIDEBAR_EMPTY_SEARCH_MESSAGE;
        resultsContainer.replaceChildren(empty);
        return;
      }

      const list = document.createElement('ul');
      list.className = 'week-plan-sidebar-list';

      for (const dish of matching) {
        const item = document.createElement('li');
        item.className = 'week-plan-sidebar-dish';
        item.draggable = true;
        item.dataset.dishId = dish.id;

        const name = document.createElement('span');
        name.className = 'week-plan-sidebar-dish-name';
        name.textContent = dish.name;
        item.append(name);

        if (dish.ingredients.length > 0) {
          const ingredients = document.createElement('span');
          ingredients.className = 'week-plan-sidebar-dish-ingredients';
          ingredients.textContent = formatIngredients(dish.ingredients);
          item.append(ingredients);
        }

        item.addEventListener('dragstart', (event) => {
          startDrag(
            { kind: 'dish', dishId: dish.id },
            item,
            'week-plan-sidebar-dish--dragging',
            event,
          );
        });
        item.addEventListener('dragend', () => {
          clearDragState();
        });

        list.append(item);
      }

      resultsContainer.replaceChildren(list);
    };

    searchInput.addEventListener('input', () => {
      renderSidebarDishes(searchInput.value);
    });

    renderSidebarDishes(preservedSearchQuery);
    sidebar.append(resultsContainer);
  }

  const errorMessage = options?.errorMessage ?? null;
  if (errorMessage !== null && errorMessage.length > 0) {
    const error = document.createElement('p');
    error.className = 'form-error week-plan-error';
    error.setAttribute('role', 'alert');
    error.textContent = errorMessage;
    children.push(error);
  }

  if (hasAnyDish) {
    const toolbar = document.createElement('div');
    toolbar.className = 'week-plan-toolbar';

    const clearPlanButton = document.createElement('button');
    clearPlanButton.type = 'button';
    clearPlanButton.className = 'week-plan-clear';
    clearPlanButton.textContent = CLEAR_PLAN_LABEL;
    clearPlanButton.addEventListener('click', () => {
      handlers.onClearPlan();
    });

    toolbar.append(clearPlanButton);
    children.push(toolbar);
  }

  const layout = document.createElement('div');
  layout.className = 'week-plan-layout';
  layout.append(grid, sidebar);
  children.push(layout);

  container.replaceChildren(...children);

  if (preservedSidebarScroll > 0) {
    const sidebarResults = container.querySelector<HTMLElement>(
      '.week-plan-sidebar-results',
    );
    if (sidebarResults) {
      sidebarResults.scrollTop = preservedSidebarScroll;
    }
  }
}
