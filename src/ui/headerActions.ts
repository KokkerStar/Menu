import {
  createCalendarIcon,
  createFridgeIcon,
  createGearIcon,
  createListIcon,
  createPlusIcon,
} from './icons';

const ADD_DISH_LABEL = 'Dodaj danie';
const WEEK_PLAN_LABEL = 'Plan tygodnia';
const SHOPPING_LABEL = 'Lista zakupów';
const PANTRY_LABEL = 'Mam w domu';
const SETTINGS_LABEL = 'Ustawienia';

export type HeaderActionsHandlers = {
  onAddDish: () => void;
  onOpenWeekPlan: () => void;
  onOpenShopping: () => void;
  onOpenPantry: () => void;
  onOpenSettings: () => void;
};

export type HeaderActionsHandle = {
  update: (toBuyCount: number) => void;
};

function createActionButton(
  className: string,
  label: string,
  icon: SVGSVGElement,
  onClick: () => void,
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `header-action-button ${className}`;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.setAttribute('aria-haspopup', 'dialog');
  button.append(icon);
  button.addEventListener('click', onClick);
  return button;
}

export function renderHeaderActions(
  container: HTMLElement,
  toBuyCount: number,
  handlers: HeaderActionsHandlers,
): HeaderActionsHandle {
  const bar = document.createElement('div');
  bar.className = 'header-actions';

  const addDishButton = createActionButton(
    'add-dish-trigger',
    ADD_DISH_LABEL,
    createPlusIcon(),
    handlers.onAddDish,
  );

  const weekPlanButton = createActionButton(
    'week-plan-trigger',
    WEEK_PLAN_LABEL,
    createCalendarIcon(),
    handlers.onOpenWeekPlan,
  );

  const shoppingButton = createActionButton(
    'shopping-trigger',
    SHOPPING_LABEL,
    createListIcon(),
    handlers.onOpenShopping,
  );

  const badge = document.createElement('span');
  badge.className = 'shopping-trigger-badge';
  badge.setAttribute('aria-hidden', 'true');
  shoppingButton.append(badge);

  const pantryButton = createActionButton(
    'pantry-trigger',
    PANTRY_LABEL,
    createFridgeIcon(),
    handlers.onOpenPantry,
  );

  const settingsButton = createActionButton(
    'settings-trigger',
    SETTINGS_LABEL,
    createGearIcon(),
    handlers.onOpenSettings,
  );

  const update = (nextCount: number): void => {
    const safeCount = Number.isFinite(nextCount)
      ? Math.max(0, Math.floor(nextCount))
      : 0;

    if (safeCount === 0) {
      shoppingButton.setAttribute('aria-label', SHOPPING_LABEL);
      shoppingButton.title = SHOPPING_LABEL;
      badge.textContent = '';
      badge.hidden = true;
      return;
    }

    const label = `${SHOPPING_LABEL}, do kupienia: ${safeCount}`;
    shoppingButton.setAttribute('aria-label', label);
    shoppingButton.title = label;
    badge.textContent = safeCount > 99 ? '99+' : String(safeCount);
    badge.hidden = false;
  };

  update(toBuyCount);

  bar.append(
    addDishButton,
    weekPlanButton,
    shoppingButton,
    pantryButton,
    settingsButton,
  );
  container.replaceChildren(bar);

  return { update };
}
