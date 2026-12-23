import type { Dish } from '../domain/dish';
import {
  DAYS,
  makeSlotKey,
  MEALS,
  type SlotKey,
  type WeekPlan,
} from '../domain/weekPlan';

const EMPTY_SLOT_PLACEHOLDER = 'Wybierz danie';
const CLEAR_PLAN_LABEL = 'Wyczyść plan';

export type WeekPlanHandlers = {
  onSelectSlot: (slot: SlotKey) => void;
  onClearSlot: (slot: SlotKey) => void;
  onClearPlan: () => void;
};

export type WeekPlanViewOptions = {
  errorMessage?: string | null;
};

export function renderWeekPlan(
  container: HTMLElement,
  plan: WeekPlan,
  dishes: readonly Dish[],
  handlers: WeekPlanHandlers,
  options?: WeekPlanViewOptions,
): void {
  const dishById = new Map<string, Dish>(dishes.map((dish) => [dish.id, dish]));
  const children: HTMLElement[] = [];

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

    for (const meal of MEALS) {
      const slot = makeSlotKey(day.id, meal.id);
      const dishId = Object.prototype.hasOwnProperty.call(plan, slot)
        ? plan[slot]
        : undefined;
      const dish = typeof dishId === 'string' ? dishById.get(dishId) : undefined;
      if (dish) {
        hasAnyDish = true;
      }

      const slotBox = document.createElement('div');
      slotBox.className = 'week-plan-slot';
      slotBox.dataset.slot = slot;
      if (dish) {
        slotBox.classList.add('week-plan-slot--filled');
      }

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

    grid.append(daySection);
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

  children.push(grid);
  container.replaceChildren(...children);
}
