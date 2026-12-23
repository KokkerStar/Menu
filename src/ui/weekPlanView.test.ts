// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Dish } from '../domain/dish';
import {
  clearSlot,
  formatSlotTitle,
  setSlotDish,
  type SlotKey,
  type WeekPlan,
} from '../domain/weekPlan';
import { saveDishes } from '../storage/dishStorage';
import { loadPantry, savePantry } from '../storage/pantryStorage';
import {
  loadShopping,
  saveShopping,
  SHOPPING_STORAGE_KEY,
} from '../storage/shoppingStorage';
import { loadWeekPlan, saveWeekPlan } from '../storage/weekPlanStorage';
import { createDialog } from './dialog';
import { renderDishPicker } from './dishPicker';
import { installDialogPolyfill } from './testing/dialogPolyfill';
import { renderWeekPlan } from './weekPlanView';

const DISHES: Dish[] = [
  { id: 'dish-1', name: 'Zupa pomidorowa', ingredients: ['pomidory'] },
  { id: 'dish-2', name: '<img src=x onerror=alert(1)>', ingredients: ['ryż'] },
];

describe('renderWeekPlan', () => {
  it('renders 7 days and 21 slot buttons with accessible empty labels and hides clear plan button when empty', () => {
    const container = document.createElement('div');
    const onSelectSlot = vi.fn();
    const onClearSlot = vi.fn();
    const onClearPlan = vi.fn();

    renderWeekPlan(container, {}, DISHES, {
      onSelectSlot,
      onClearSlot,
      onClearPlan,
    });

    const days = container.querySelectorAll('.week-plan-day');
    expect(days).toHaveLength(7);

    const slotButtons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.week-plan-slot-button'),
    );
    expect(slotButtons).toHaveLength(21);
    expect(slotButtons[0].dataset.slot).toBe('mon-breakfast');
    expect(slotButtons[0].getAttribute('aria-label')).toBe(
      'Poniedziałek, Śniadanie: puste. Wybierz danie',
    );
    expect(slotButtons[1].getAttribute('aria-label')).toBe(
      'Poniedziałek, Obiad: puste. Wybierz danie',
    );
    expect(slotButtons[20].dataset.slot).toBe('sun-dinner');
    expect(slotButtons[20].getAttribute('aria-label')).toBe(
      'Niedziela, Kolacja: puste. Wybierz danie',
    );

    expect(container.querySelector('.week-plan-clear')).toBeNull();
    expect(container.querySelectorAll('.week-plan-slot-clear')).toHaveLength(0);

    slotButtons[1].click();
    expect(onSelectSlot).toHaveBeenCalledTimes(1);
    expect(onSelectSlot).toHaveBeenCalledWith('mon-lunch');
  });

  it('renders filled slots with dish names as plain text, clear buttons with aria-label, and clear plan action', () => {
    const container = document.createElement('div');
    const onSelectSlot = vi.fn();
    const onClearSlot = vi.fn();
    const onClearPlan = vi.fn();

    renderWeekPlan(
      container,
      {
        'mon-lunch': 'dish-1',
        'wed-dinner': 'dish-2',
        'fri-breakfast': 'missing-id',
      },
      DISHES,
      { onSelectSlot, onClearSlot, onClearPlan },
    );

    const monLunchButton = container.querySelector<HTMLButtonElement>(
      '.week-plan-slot-button[data-slot="mon-lunch"]',
    );
    expect(monLunchButton?.getAttribute('aria-label')).toBe(
      'Poniedziałek, Obiad: Zupa pomidorowa. Zmień danie',
    );
    expect(
      monLunchButton?.querySelector('.week-plan-slot-dish')?.textContent,
    ).toBe('Zupa pomidorowa');

    const wedDinnerButton = container.querySelector<HTMLButtonElement>(
      '.week-plan-slot-button[data-slot="wed-dinner"]',
    );
    expect(
      wedDinnerButton?.querySelector('.week-plan-slot-dish')?.textContent,
    ).toBe('<img src=x onerror=alert(1)>');
    expect(wedDinnerButton?.querySelector('img')).toBeNull();

    const friBreakfastButton = container.querySelector<HTMLButtonElement>(
      '.week-plan-slot-button[data-slot="fri-breakfast"]',
    );
    expect(friBreakfastButton?.getAttribute('aria-label')).toBe(
      'Piątek, Śniadanie: puste. Wybierz danie',
    );

    const clearButtons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.week-plan-slot-clear'),
    );
    expect(clearButtons).toHaveLength(2);
    expect(clearButtons[0].textContent).toBe('✕');
    expect(clearButtons[0].getAttribute('aria-label')).toBe(
      'Wyczyść: Poniedziałek, Obiad',
    );
    expect(clearButtons[1].getAttribute('aria-label')).toBe(
      'Wyczyść: Środa, Kolacja',
    );

    clearButtons[0].click();
    expect(onClearSlot).toHaveBeenCalledTimes(1);
    expect(onClearSlot).toHaveBeenCalledWith('mon-lunch');

    const clearPlanButton = container.querySelector<HTMLButtonElement>(
      '.week-plan-clear',
    );
    expect(clearPlanButton?.textContent).toBe('Wyczyść plan');
    clearPlanButton?.click();
    expect(onClearPlan).toHaveBeenCalledTimes(1);
  });

  it('renders a single write error alert at the top before toolbar and grid when provided', () => {
    const container = document.createElement('div');
    renderWeekPlan(
      container,
      { 'mon-lunch': 'dish-1' },
      DISHES,
      {
        onSelectSlot: vi.fn(),
        onClearSlot: vi.fn(),
        onClearPlan: vi.fn(),
      },
      { errorMessage: 'Nie udało się zapisać planu w przeglądarce.' },
    );

    const alerts = container.querySelectorAll('[role="alert"]');
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toBe(
      'Nie udało się zapisać planu w przeglądarce.',
    );
    expect(container.firstElementChild).toBe(alerts[0]);
    expect(alerts[0].nextElementSibling?.className).toBe('week-plan-toolbar');
  });
});

describe('weekPlan stacked dialogs and focus management', () => {
  let restorePolyfill: (() => void) | null = null;

  beforeEach(() => {
    restorePolyfill = installDialogPolyfill();
  });

  afterEach(() => {
    document.body.replaceChildren();
    restorePolyfill?.();
    restorePolyfill = null;
  });

  it('closes only picker on Escape, backdrop, or Zamknij and restores focus to the same slot even after re-render', () => {
    let plan: WeekPlan = {};
    let activeSlot: SlotKey | null = null;

    const trigger = document.createElement('button');
    trigger.type = 'button';

    const weekPlanDialog = createDialog({
      id: 'test-week-plan-dialog',
      title: 'Plan tygodnia',
      initialFocus: '.week-plan-slot-button',
    });

    const pickerDialog = createDialog({
      id: 'test-dish-picker-dialog',
      title: 'Wybierz danie',
      initialFocus: '#dish-picker-search',
    });
    const pickerTitle =
      pickerDialog.element.querySelector<HTMLHeadingElement>(
        '.app-dialog-title',
      );

    const focusSlot = (slot?: SlotKey) => {
      const buttons = Array.from(
        weekPlanDialog.body.querySelectorAll<HTMLButtonElement>(
          '.week-plan-slot-button',
        ),
      );
      const target =
        slot !== undefined
          ? buttons.find((button) => button.dataset.slot === slot)
          : buttons[0];
      (target ?? buttons[0])?.focus();
    };

    pickerDialog.element.addEventListener('close', () => {
      if (pickerDialog.element.open) {
        return;
      }
      const slot = activeSlot;
      activeSlot = null;
      if (slot !== null) {
        focusSlot(slot);
      }
    });

    const redraw = () => {
      renderWeekPlan(weekPlanDialog.body, plan, DISHES, {
        onSelectSlot: (slot) => {
          focusSlot(slot);
          activeSlot = slot;
          if (pickerTitle) {
            pickerTitle.textContent = formatSlotTitle(slot);
          }
          renderDishPicker(pickerDialog.body, DISHES, {
            currentDishId: plan[slot] ?? null,
            onSelect: (dishId) => {
              plan = setSlotDish(plan, slot, dishId);
              redraw();
              pickerDialog.close();
              focusSlot(slot);
            },
          });
          pickerDialog.open();
        },
        onClearSlot: (slot) => {
          plan = clearSlot(plan, slot);
          redraw();
          focusSlot(slot);
        },
        onClearPlan: () => {
          plan = {};
          redraw();
          focusSlot();
        },
      });
    };

    document.body.append(trigger, weekPlanDialog.element, pickerDialog.element);
    redraw();

    trigger.focus();
    weekPlanDialog.open();
    expect(document.activeElement).toBe(
      weekPlanDialog.body.querySelector(
        '.week-plan-slot-button[data-slot="mon-breakfast"]',
      ),
    );

    // Open picker for tue-lunch and close with Escape -> focus returns to tue-lunch
    const tueLunch = weekPlanDialog.body.querySelector<HTMLButtonElement>(
      '.week-plan-slot-button[data-slot="tue-lunch"]',
    );
    tueLunch?.click();
    expect(pickerDialog.element.open).toBe(true);
    expect(pickerTitle?.textContent).toBe('Wtorek, Obiad');
    expect(document.activeElement?.id).toBe('dish-picker-search');

    pickerDialog.body
      .querySelector('#dish-picker-search')
      ?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        }),
      );
    expect(pickerDialog.element.open).toBe(false);
    expect(weekPlanDialog.element.open).toBe(true);
    expect(document.activeElement).toBe(
      weekPlanDialog.body.querySelector(
        '.week-plan-slot-button[data-slot="tue-lunch"]',
      ),
    );

    // Open picker again and select a dish -> DOM re-renders, focus moves to new tue-lunch button
    weekPlanDialog.body
      .querySelector<HTMLButtonElement>(
        '.week-plan-slot-button[data-slot="tue-lunch"]',
      )
      ?.click();
    pickerDialog.body
      .querySelector<HTMLButtonElement>(
        '.dish-picker-option[data-dish-id="dish-1"]',
      )
      ?.click();

    expect(pickerDialog.element.open).toBe(false);
    expect(weekPlanDialog.element.open).toBe(true);
    const updatedTueLunch = weekPlanDialog.body.querySelector<HTMLButtonElement>(
      '.week-plan-slot-button[data-slot="tue-lunch"]',
    );
    expect(updatedTueLunch).not.toBe(tueLunch);
    expect(document.activeElement).toBe(updatedTueLunch);

    // Close picker via Zamknij and via backdrop -> focus stays on tue-lunch
    updatedTueLunch?.click();
    pickerDialog.element
      .querySelector<HTMLButtonElement>('button[aria-label="Zamknij"]')
      ?.click();
    expect(document.activeElement).toBe(updatedTueLunch);

    updatedTueLunch?.click();
    pickerDialog.element.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true }),
    );
    pickerDialog.element.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true }),
    );
    pickerDialog.element.dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    expect(document.activeElement).toBe(updatedTueLunch);

    // Clear single slot -> focus moves to that same slot
    weekPlanDialog.body
      .querySelector<HTMLButtonElement>(
        '.week-plan-slot-clear[data-slot="tue-lunch"]',
      )
      ?.click();
    expect(document.activeElement).toBe(
      weekPlanDialog.body.querySelector(
        '.week-plan-slot-button[data-slot="tue-lunch"]',
      ),
    );

    // Fill a slot then clear entire plan -> focus moves to first slot
    weekPlanDialog.body
      .querySelector<HTMLButtonElement>(
        '.week-plan-slot-button[data-slot="fri-dinner"]',
      )
      ?.click();
    pickerDialog.body
      .querySelector<HTMLButtonElement>(
        '.dish-picker-option[data-dish-id="dish-1"]',
      )
      ?.click();
    weekPlanDialog.body
      .querySelector<HTMLButtonElement>('.week-plan-clear')
      ?.click();
    expect(document.activeElement).toBe(
      weekPlanDialog.body.querySelector(
        '.week-plan-slot-button[data-slot="mon-breakfast"]',
      ),
    );
  });
});

describe('WeekPlan and shopping list integration in main.ts', () => {
  let restorePolyfill: (() => void) | null = null;

  afterEach(() => {
    restorePolyfill?.();
    restorePolyfill = null;
    document.body.replaceChildren();
    document.head.replaceChildren();
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  async function bootApp() {
    vi.resetModules();
    restorePolyfill = installDialogPolyfill();
    document.body.replaceChildren();
    const app = document.createElement('div');
    app.id = 'app';
    document.body.append(app);
    await import('../main');
  }

  it('includes planned dishes on shopping list and badge on startup without writing to localStorage', async () => {
    const dishes: Dish[] = [
      { id: 'pasta', name: 'Spaghetti', ingredients: ['makaron 500 g', 'sól'] },
    ];
    saveDishes(window.localStorage, dishes);
    savePantry(window.localStorage, ['makaron 300 g']);
    saveWeekPlan(window.localStorage, {
      'mon-lunch': 'pasta',
      'thu-lunch': 'pasta',
    });

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    await bootApp();

    expect(setItemSpy).not.toHaveBeenCalled();

    const badge = document.querySelector<HTMLElement>('.shopping-trigger-badge');
    expect(badge?.hidden).toBe(false);
    expect(badge?.textContent).toBe('2');

    expect(
      document.querySelector('.shopping-list-plan-summary')?.textContent,
    ).toBe('Z planu tygodnia: 2');
    expect(document.querySelector('.shopping-list-clear')).toBeNull();

    const items = Array.from(
      document.querySelectorAll('.shopping-list-items > li'),
      (li) => ({
        ingredient: li.querySelector('.shopping-list-ingredient')?.textContent,
        amount: li.querySelector('.shopping-list-amount')?.textContent ?? '',
        dishes: li.querySelector('.shopping-list-dishes')?.textContent ?? '',
      }),
    );
    expect(items).toEqual([
      { ingredient: 'makaron', amount: '700 g', dishes: 'Spaghetti ×2' },
      { ingredient: 'sól', amount: '', dishes: 'Spaghetti ×2' },
    ]);
  });

  it('updates shopping list, badge, and bought marks on plan change and rolls back on save failure', async () => {
    const dishes: Dish[] = [
      { id: 'pasta', name: 'Spaghetti', ingredients: ['makaron 500 g', 'sól'] },
    ];
    saveDishes(window.localStorage, dishes);
    savePantry(window.localStorage, ['makaron 300 g']);
    saveWeekPlan(window.localStorage, {
      'mon-lunch': 'pasta',
      'thu-lunch': 'pasta',
    });
    saveShopping(window.localStorage, {
      dishIds: [],
      bought: ['makaron', 'sól'],
      custom: [],
    });

    await bootApp();

    // Clearing one slot changes makaron 700 g -> 200 g (drops bought), keeps sól bought
    const clearMonLunch = document.querySelector<HTMLButtonElement>(
      '.week-plan-slot-clear[data-slot="mon-lunch"]',
    );
    clearMonLunch?.click();

    const badge = document.querySelector<HTMLElement>('.shopping-trigger-badge');
    expect(badge?.textContent).toBe('1');
    expect(
      document.querySelector('.shopping-list-plan-summary')?.textContent,
    ).toBe('Z planu tygodnia: 1');

    const makaronCheckbox = document.querySelector<HTMLInputElement>(
      '.shopping-list-checkbox[data-item-key="makaron"]',
    );
    const solCheckbox = document.querySelector<HTMLInputElement>(
      '.shopping-list-checkbox[data-item-key="sól"]',
    );
    expect(makaronCheckbox?.checked).toBe(false);
    expect(solCheckbox?.checked).toBe(true);
    expect(
      makaronCheckbox
        ?.closest('li')
        ?.querySelector('.shopping-list-amount')?.textContent,
    ).toBe('200 g');

    // Failing save on shopping key rolls back week plan and leaves memory + UI unchanged
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === SHOPPING_STORAGE_KEY) {
        throw new Error('QuotaExceededError');
      }
      originalSetItem.call(this, key, value);
    });

    const clearThuLunch = document.querySelector<HTMLButtonElement>(
      '.week-plan-slot-clear[data-slot="thu-lunch"]',
    );
    clearThuLunch?.click();

    expect(document.querySelector('.week-plan-error')?.textContent).toBe(
      'Nie udało się zapisać planu w przeglądarce.',
    );
    expect(loadWeekPlan(window.localStorage)).toEqual({ 'thu-lunch': 'pasta' });
    expect(
      document.querySelector('.shopping-list-plan-summary')?.textContent,
    ).toBe('Z planu tygodnia: 1');
    expect(badge?.textContent).toBe('1');
  });

  it('keeps planned items on clear shopping list and appends plan notice to confirm dialog', async () => {
    const dishes: Dish[] = [
      { id: 'pasta', name: 'Spaghetti', ingredients: ['makaron 500 g'] },
      { id: 'soup', name: 'Zupa', ingredients: ['pomidory'] },
    ];
    saveDishes(window.localStorage, dishes);
    saveWeekPlan(window.localStorage, { 'mon-lunch': 'pasta' });
    saveShopping(window.localStorage, {
      dishIds: ['soup'],
      bought: ['makaron', 'pomidory'],
      custom: ['kawa'],
    });

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await bootApp();

    const clearButton = document.querySelector<HTMLButtonElement>(
      '.shopping-list-clear',
    );
    expect(clearButton).not.toBeNull();
    clearButton?.click();

    expect(confirmSpy).toHaveBeenCalledWith(
      'Wyczyścić całą listę zakupów, razem z dopisanymi rzeczami? Dania na karcie zostaną. Rzeczy z planu tygodnia zostaną.',
    );

    // Planned item makaron stays (and keeps bought mark because amount did not change)
    const keys = Array.from(
      document.querySelectorAll<HTMLInputElement>('.shopping-list-checkbox'),
      (cb) => ({ key: cb.dataset.itemKey, checked: cb.checked }),
    );
    expect(keys).toEqual([{ key: 'makaron', checked: true }]);
    expect(document.querySelector('.shopping-list-clear')).toBeNull();
    expect(loadWeekPlan(window.localStorage)).toEqual({ 'mon-lunch': 'pasta' });
  });

  it('announces and clears first planned slot on Ugotowane and refreshes open cooked panel after plan change', async () => {
    const dishes: Dish[] = [
      { id: 'pasta', name: 'Spaghetti', ingredients: ['makaron 500 g'] },
    ];
    saveDishes(window.localStorage, dishes);
    savePantry(window.localStorage, ['makaron 500 g']);
    saveWeekPlan(window.localStorage, {
      'mon-lunch': 'pasta',
      'wed-dinner': 'pasta',
    });
    saveShopping(window.localStorage, {
      dishIds: ['pasta'],
      bought: [],
      custom: [],
    });

    await bootApp();

    // Open Ugotowane panel -> announces poniedziałek, obiad
    document
      .querySelector<HTMLButtonElement>('.dish-cooked-button')
      ?.click();
    expect(
      document.querySelector('.cooked-panel-plan-note')?.textContent,
    ).toBe('W planie zostanie wyczyszczone: poniedziałek, obiad.');

    // Clear mon-lunch while panel is open -> panel updates to środa, kolacja
    document
      .querySelector<HTMLButtonElement>(
        '.week-plan-slot-clear[data-slot="mon-lunch"]',
      )
      ?.click();
    expect(
      document.querySelector('.cooked-panel-plan-note')?.textContent,
    ).toBe('W planie zostanie wyczyszczone: środa, kolacja.');

    // Save Ugotowane (checking makaron as used up) -> clears wed-dinner, unselects dish, removes makaron from pantry
    const cookedCheckbox = document.querySelector<HTMLInputElement>(
      '.cooked-panel-checkbox[data-item-key="makaron"]',
    );
    cookedCheckbox?.click();
    document
      .querySelector<HTMLButtonElement>('.cooked-panel-save')
      ?.click();

    expect(loadWeekPlan(window.localStorage)).toEqual({});
    expect(loadPantry(window.localStorage)).toEqual([]);
    expect(loadShopping(window.localStorage)).toEqual({
      dishIds: [],
      bought: [],
      custom: [],
    });
    expect(document.querySelector('.shopping-list-items')).toBeNull();
    expect(
      document.querySelector<HTMLElement>('.shopping-trigger-badge')?.hidden,
    ).toBe(true);
  });
});
