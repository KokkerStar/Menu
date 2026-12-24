// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Dish } from '../domain/dish';
import { loadDishes, saveDishes } from '../storage/dishStorage';
import { renderRandomPick } from './randomPick';
import { installDialogPolyfill } from './testing/dialogPolyfill';

const pressEscape = (target: EventTarget = document.body): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
};

afterEach(() => {
  // Otwarta karta nasłuchuje na dokumencie, więc nie może przejść do następnego testu
  while (pressEscape().defaultPrevented) {
    // Każde naciśnięcie zamyka jedną kartę
  }
});

describe('renderRandomPick', () => {
  it('renders a button and an initially empty aria-live polite region', () => {
    const container = document.createElement('div');
    renderRandomPick(container, () => []);

    const button = container.querySelector<HTMLButtonElement>('button[type="button"]');
    const liveRegion = container.querySelector<HTMLElement>('[aria-live="polite"]');

    expect(button?.textContent).toBe('Wylosuj danie');
    expect(liveRegion).not.toBeNull();
    expect(liveRegion?.textContent).toBe('');
  });

  it('displays the picked dish name and ingredients on click', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: '2', name: 'Zupa pomidorowa', ingredients: ['bulion', 'pomidory', 'ryż'] },
    ];

    renderRandomPick(container, () => dishes, () => 0.9);

    const button = container.querySelector<HTMLButtonElement>('button');
    button!.click();

    const liveRegion = container.querySelector<HTMLElement>('[aria-live="polite"]');
    expect(liveRegion?.querySelector('.random-pick-title')?.textContent).toBe(
      'Może dziś: Zupa pomidorowa',
    );
    expect(liveRegion?.querySelector('strong')?.textContent).toBe('Zupa pomidorowa');
    expect(liveRegion?.querySelector('.random-pick-ingredients')?.textContent).toBe(
      'bulion, pomidory, ryż',
    );
  });

  it('shows empty message when getDishes returns an empty array', () => {
    const container = document.createElement('div');
    renderRandomPick(container, () => []);

    const button = container.querySelector<HTMLButtonElement>('button');
    button!.click();

    const liveRegion = container.querySelector<HTMLElement>('[aria-live="polite"]');
    expect(liveRegion?.textContent).toBe('Brak dań do losowania.');
  });

  it('reads current dishes from getDishes on every click', () => {
    const container = document.createElement('div');
    let visibleDishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka'] },
    ];

    renderRandomPick(container, () => visibleDishes, () => 0);

    const button = container.querySelector<HTMLButtonElement>('button');
    const liveRegion = container.querySelector<HTMLElement>('[aria-live="polite"]');

    button!.click();
    expect(liveRegion?.querySelector('.random-pick-title')?.textContent).toBe(
      'Może dziś: Jajecznica',
    );

    visibleDishes = [];
    button!.click();
    expect(liveRegion?.textContent).toBe('Brak dań do losowania.');
  });

  it('inserts dish text safely without parsing HTML', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      {
        id: 'xss',
        name: '<img src=x onerror=alert(1)>',
        ingredients: ['<b>sól</b>'],
      },
    ];

    renderRandomPick(container, () => dishes, () => 0);

    const button = container.querySelector<HTMLButtonElement>('button');
    button!.click();

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('strong')?.textContent).toBe(
      '<img src=x onerror=alert(1)>',
    );
    expect(container.querySelector('.random-pick-ingredients')?.textContent).toBe(
      '<b>sól</b>',
    );
  });
});

describe('closing the random pick card', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  function setup(initial: Dish[]) {
    let dishes = initial;
    const container = document.createElement('div');
    document.body.replaceChildren(container);
    const handle = renderRandomPick(container, () => dishes, () => 0);
    const pick = container.querySelector<HTMLButtonElement>('.random-pick-button')!;
    const card = container.querySelector<HTMLElement>('.random-pick-result')!;
    const close = container.querySelector<HTMLButtonElement>('.random-pick-close')!;
    return {
      pick,
      card,
      close,
      text: () => card.querySelector('.random-pick-content')!.textContent,
      update: (next: Dish[]) => {
        dishes = next;
        handle.refresh();
      },
    };
  }

  const eggs: Dish = { id: '1', name: 'Jajecznica', ingredients: ['jajka'] };
  const soup: Dish = { id: '2', name: 'Zupa', ingredients: [] };

  it('closes with the labelled button and moves focus to the pick button', () => {
    const { pick, card, close, text } = setup([eggs]);
    expect(card.hidden).toBe(true);

    pick.click();
    expect(card.hidden).toBe(false);
    expect(close.getAttribute('aria-label')).toBe('Zamknij propozycję');

    close.focus();
    close.click();
    expect(card.hidden).toBe(true);
    expect(text()).toBe('');
    expect(document.activeElement).toBe(pick);

    pick.click();
    expect(text()).toBe('Może dziś: Jajecznicajajka');
  });

  it('closes on Escape once and then leaves Escape alone', () => {
    const { pick, card } = setup([eggs]);
    pick.click();

    expect(pressEscape().defaultPrevented).toBe(true);
    expect(card.hidden).toBe(true);
    expect(pressEscape().defaultPrevented).toBe(false);
  });

  it('stays open on Escape while a dialog is open or the key was handled', () => {
    const { pick, card } = setup([eggs]);
    pick.click();
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);

    pressEscape();
    expect(card.hidden).toBe(false);

    dialog.remove();
    document.body.addEventListener('keydown', (event) => event.preventDefault(), {
      once: true,
    });
    pressEscape();
    expect(card.hidden).toBe(false);
  });

  it('closes when the dish is gone and stays when it is still visible', () => {
    const { pick, card, text, update } = setup([eggs, soup]);
    pick.click();

    update([eggs]);
    expect(text()).toContain('Jajecznica');

    update([{ ...eggs, name: 'Omlet' }]);
    expect(text()).toBe('Może dziś: Omletjajka');

    update([soup]);
    expect(card.hidden).toBe(true);
  });

  it('drops the empty message without a close button when dishes return', () => {
    const { pick, card, close, update } = setup([]);
    pick.click();
    expect(card.hidden).toBe(false);
    expect(close.hidden).toBe(true);

    update([eggs]);
    expect(card.hidden).toBe(true);
  });
});

describe('random pick card in main.ts', () => {
  let restorePolyfill: (() => void) | null = null;

  afterEach(() => {
    restorePolyfill?.();
    restorePolyfill = null;
    document.body.replaceChildren();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  async function bootWithPick(): Promise<HTMLElement> {
    localStorage.clear();
    saveDishes(localStorage, [
      { id: 'a', name: 'Omlet', ingredients: ['jajka'] },
      { id: 'b', name: 'Tosty', ingredients: ['chleb'] },
    ]);
    vi.resetModules();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    restorePolyfill = installDialogPolyfill();
    const app = document.createElement('div');
    app.id = 'app';
    document.body.replaceChildren(app);
    await import('../main');
    document.querySelector<HTMLButtonElement>('.random-pick-button')!.click();
    const card = document.querySelector<HTMLElement>('.random-pick-result')!;
    expect(card.textContent).toContain('Omlet');
    return card;
  }

  const search = (value: string) => {
    const input = document.querySelector<HTMLInputElement>('#menu-search-input')!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };

  it('keeps the dish on the list when the card is closed', async () => {
    const card = await bootWithPick();
    card.querySelector<HTMLButtonElement>('.random-pick-close')!.click();

    expect(card.hidden).toBe(true);
    expect(document.querySelectorAll('article.dish')).toHaveLength(2);
    expect(loadDishes(localStorage)).toHaveLength(2);
  });

  it('closes when the picked dish is deleted from the list', async () => {
    const card = await bootWithPick();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    document
      .querySelector<HTMLButtonElement>('[data-dish-id="b"] .dish-action-delete')!
      .click();
    expect(card.hidden).toBe(false);

    document
      .querySelector<HTMLButtonElement>('[data-dish-id="a"] .dish-action-delete')!
      .click();
    expect(card.hidden).toBe(true);
  });

  it('closes only when the search hides the picked dish', async () => {
    const card = await bootWithPick();
    search('jaj');
    expect(card.hidden).toBe(false);
    search('chleb');
    expect(card.hidden).toBe(true);
    search('');
    expect(card.hidden).toBe(true);
  });

  it('closes an open dialog first and the card on the next Escape', async () => {
    const card = await bootWithPick();
    document.querySelector<HTMLButtonElement>('.products-open')!.click();
    const dialog = document.querySelector<HTMLDialogElement>('#products-dialog')!;
    expect(dialog.open).toBe(true);

    pressEscape();
    expect(dialog.open).toBe(false);
    expect(card.hidden).toBe(false);

    pressEscape();
    expect(card.hidden).toBe(true);
  });
});
