// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { Dish } from '../domain/dish';
import type { MissingItem, NutritionText } from '../domain/nutrition';
import { renderMenu } from './menuView';

describe('renderMenu', () => {
  it('renders an article.dish with h2.dish-name and p.dish-ingredients for each dish', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: '2', name: 'Zupa pomidorowa', ingredients: ['bulion', 'pomidory', 'ryż'] },
    ];

    renderMenu(container, dishes);

    const articles = container.querySelectorAll('article.dish');
    expect(articles).toHaveLength(2);

    expect(articles[0].querySelector('h2.dish-name')?.textContent).toBe('Jajecznica');
    expect(articles[0].querySelector('p.dish-ingredients')?.textContent).toBe(
      'jajka, masło',
    );

    expect(articles[1].querySelector('h2.dish-name')?.textContent).toBe(
      'Zupa pomidorowa',
    );
    expect(articles[1].querySelector('p.dish-ingredients')?.textContent).toBe(
      'bulion, pomidory, ryż',
    );
  });

  it('renders an empty state message when the dish list is empty', () => {
    const container = document.createElement('div');

    renderMenu(container, []);

    expect(container.querySelectorAll('.dish')).toHaveLength(0);
    expect(container.textContent).toBe(
      'Karta jest pusta — kliknij + u góry i dodaj pierwsze danie.',
    );
  });

  it('renders a custom emptyMessage when provided and the dish list is empty', () => {
    const container = document.createElement('div');

    renderMenu(container, [], 'Brak dań pasujących do wyszukiwania.');

    expect(container.querySelectorAll('.dish')).toHaveLength(0);
    expect(container.querySelector('.menu-empty')?.textContent).toBe(
      'Brak dań pasujących do wyszukiwania.',
    );
  });

  it('replaces previous content when rendered again', () => {
    const container = document.createElement('div');

    renderMenu(container, [{ id: '1', name: 'Tosty', ingredients: ['chleb', 'ser'] }]);
    renderMenu(container, []);

    expect(container.querySelectorAll('.dish')).toHaveLength(0);
    expect(container.textContent).toBe(
      'Karta jest pusta — kliknij + u góry i dodaj pierwsze danie.',
    );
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

    renderMenu(container, dishes);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('.dish-name')?.textContent).toBe(
      '<img src=x onerror=alert(1)>',
    );
    expect(container.querySelector('.dish-ingredients')?.textContent).toBe('<b>sól</b>');
  });

  it('does not render action buttons when actions are omitted', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [{ id: '1', name: 'Jajecznica', ingredients: ['jajka'] }];

    renderMenu(container, dishes);

    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('renders Edit and Delete buttons with aria-label and invokes callbacks with dish id when actions are provided', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: 'dish-1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: 'dish-2', name: 'Tosty', ingredients: ['chleb', 'ser'] },
    ];
    const onEdit = vi.fn<(id: string) => void>();
    const onDelete = vi.fn<(id: string) => void>();

    renderMenu(container, dishes, undefined, { onEdit, onDelete });

    const articles = container.querySelectorAll('article.dish');
    expect(articles).toHaveLength(2);

    const firstButtons = articles[0].querySelectorAll('button');
    expect(firstButtons).toHaveLength(2);
    expect(firstButtons[0].textContent).toBe('Edytuj');
    expect(firstButtons[0].getAttribute('aria-label')).toBe('Edytuj: Jajecznica');
    expect(firstButtons[1].textContent).toBe('Usuń');
    expect(firstButtons[1].getAttribute('aria-label')).toBe('Usuń: Jajecznica');

    const secondButtons = articles[1].querySelectorAll('button');
    expect(secondButtons[0].getAttribute('aria-label')).toBe('Edytuj: Tosty');
    expect(secondButtons[1].getAttribute('aria-label')).toBe('Usuń: Tosty');

    firstButtons[0].click();
    secondButtons[1].click();

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith('dish-1');
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith('dish-2');
  });

  it('does not render shopping checkboxes when selection is omitted', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [{ id: '1', name: 'Jajecznica', ingredients: ['jajka'] }];

    renderMenu(container, dishes);
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);

    renderMenu(container, dishes, undefined, {
      onEdit: vi.fn(),
      onDelete: vi.fn(),
    });
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
  });

  it('renders shopping checkboxes with labels, checked state, and calls onToggle when selection is provided', () => {
    const container = document.createElement('div');
    document.body.append(container);
    try {
      const dishes: Dish[] = [
        { id: 'dish-1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
        { id: 'dish-2', name: 'Tosty', ingredients: ['chleb', 'ser'] },
      ];
      const onToggle = vi.fn<(id: string, selected: boolean) => void>();

      renderMenu(container, dishes, undefined, undefined, {
        selectedIds: ['dish-2'],
        onToggle,
      });

      const articles = container.querySelectorAll('article.dish');
      expect(articles).toHaveLength(2);

      const firstCheckbox = articles[0].querySelector<HTMLInputElement>(
        'input[type="checkbox"]',
      );
      const secondCheckbox = articles[1].querySelector<HTMLInputElement>(
        'input[type="checkbox"]',
      );
      const firstLabel = articles[0].querySelector('label.dish-select');
      const secondLabel = articles[1].querySelector('label.dish-select');

      expect(firstCheckbox).not.toBeNull();
      expect(secondCheckbox).not.toBeNull();
      expect(firstCheckbox?.checked).toBe(false);
      expect(secondCheckbox?.checked).toBe(true);
      expect(firstCheckbox?.getAttribute('aria-label')).toBe(
        'Na listę zakupów: Jajecznica',
      );
      expect(secondCheckbox?.getAttribute('aria-label')).toBe('Na listę zakupów: Tosty');
      expect(firstLabel?.textContent).toBe('Na listę zakupów');
      expect(secondLabel?.textContent).toBe('Na listę zakupów');

      firstCheckbox!.click();
      secondCheckbox!.click();

      expect(onToggle).toHaveBeenCalledTimes(2);
      expect(onToggle).toHaveBeenNthCalledWith(1, 'dish-1', true);
      expect(onToggle).toHaveBeenNthCalledWith(2, 'dish-2', false);
    } finally {
      container.remove();
    }
  });

  it('does not render p.dish-availability when availability is omitted or returns null', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: '2', name: 'Puste', ingredients: [] },
    ];

    renderMenu(container, dishes);
    expect(container.querySelectorAll('p.dish-availability')).toHaveLength(0);

    renderMenu(container, dishes, undefined, undefined, undefined, () => null);
    expect(container.querySelectorAll('p.dish-availability')).toHaveLength(0);
  });

  it('renders p.dish-availability directly after p.dish-ingredients with ready modifier for Masz wszystko', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: '2', name: 'Naleśniki', ingredients: ['mąka', 'mleko', 'jajka'] },
      { id: '3', name: 'Woda', ingredients: [] },
    ];

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      { selectedIds: [], onToggle: vi.fn() },
      (dish) => {
        if (dish.id === '1') {
          return 'Masz wszystko';
        }
        if (dish.id === '2') {
          return 'Brakuje: mąka, mleko';
        }
        return null;
      },
    );

    const articles = container.querySelectorAll('article.dish');
    expect(articles).toHaveLength(3);

    const firstIngredients = articles[0].querySelector('p.dish-ingredients');
    const firstAvailability = articles[0].querySelector('p.dish-availability');
    expect(firstAvailability).not.toBeNull();
    expect(firstIngredients?.nextElementSibling).toBe(firstAvailability);
    expect(firstAvailability?.textContent).toBe('Masz wszystko');
    expect(firstAvailability?.classList.contains('dish-availability--ready')).toBe(
      true,
    );

    const secondIngredients = articles[1].querySelector('p.dish-ingredients');
    const secondAvailability = articles[1].querySelector('p.dish-availability');
    expect(secondAvailability).not.toBeNull();
    expect(secondIngredients?.nextElementSibling).toBe(secondAvailability);
    expect(secondAvailability?.textContent).toBe('Brakuje: mąka, mleko');
    expect(secondAvailability?.classList.contains('dish-availability--ready')).toBe(
      false,
    );

    expect(articles[2].querySelector('p.dish-availability')).toBeNull();
  });

  it('inserts availability text safely without parsing HTML', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [{ id: '1', name: 'Tosty', ingredients: ['ser'] }];

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      undefined,
      () => 'Brakuje: <b>ser</b>',
    );

    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('p.dish-availability')?.textContent).toBe(
      'Brakuje: <b>ser</b>',
    );
  });

  it('does not render Ugotowane button or footer wrapper when cooking is omitted', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: '1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
    ];

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      { selectedIds: [], onToggle: vi.fn() },
    );

    expect(container.querySelector('.dish-cooked-button')).toBeNull();
    expect(container.querySelector('.dish-footer')).toBeNull();
    expect(container.querySelector('label.dish-select')).not.toBeNull();
  });

  it('renders Ugotowane button only for dishes where isAvailable returns true and invokes onStart with dish id', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: 'dish-1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: 'dish-2', name: 'Tosty', ingredients: ['chleb', 'ser'] },
    ];
    const onStart = vi.fn<(id: string) => void>();

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      { selectedIds: [], onToggle: vi.fn() },
      undefined,
      {
        isAvailable: (dish) => dish.id === 'dish-1',
        onStart,
      },
    );

    const articles = container.querySelectorAll('article.dish');
    expect(articles).toHaveLength(2);

    const firstButton = articles[0].querySelector<HTMLButtonElement>(
      'button.dish-cooked-button',
    );
    expect(firstButton).not.toBeNull();
    expect(firstButton?.type).toBe('button');
    expect(firstButton?.textContent).toBe('Ugotowane');
    expect(firstButton?.getAttribute('aria-label')).toBe(
      'Ugotowane: Jajecznica',
    );
    expect(articles[0].querySelector('.dish-footer')).not.toBeNull();
    expect(
      articles[0].querySelector('.dish-footer label.dish-select'),
    ).not.toBeNull();

    expect(articles[1].querySelector('button.dish-cooked-button')).toBeNull();
    expect(articles[1].querySelector('.dish-footer')).toBeNull();
    expect(articles[1].querySelector('label.dish-select')).not.toBeNull();

    firstButton!.click();
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onStart).toHaveBeenCalledWith('dish-1');
  });

  it('renders Ugotowane button even when selection is omitted and handles HTML-like dish names safely', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: 'xss', name: '<b>Zupa</b>', ingredients: ['bulion'] },
    ];
    const onStart = vi.fn<(id: string) => void>();

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      undefined,
      undefined,
      {
        isAvailable: () => true,
        onStart,
      },
    );

    const button = container.querySelector<HTMLButtonElement>(
      'button.dish-cooked-button',
    );
    expect(container.querySelector('b')).toBeNull();
    expect(button?.textContent).toBe('Ugotowane');
    expect(button?.getAttribute('aria-label')).toBe('Ugotowane: <b>Zupa</b>');

    button!.click();
    expect(onStart).toHaveBeenCalledWith('xss');
  });

  it('does not render dish error when dishError is omitted or null', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: 'dish-1', name: 'Jajecznica', ingredients: ['jajka'] },
    ];

    renderMenu(container, dishes);
    expect(container.querySelectorAll('.dish-error')).toHaveLength(0);
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(0);

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      null,
    );
    expect(container.querySelectorAll('.dish-error')).toHaveLength(0);
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(0);
  });

  it('renders dish error with role="alert" only inside the matching dish', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: 'dish-1', name: 'Jajecznica', ingredients: ['jajka', 'masło'] },
      { id: 'dish-2', name: 'Tosty', ingredients: ['chleb', 'ser'] },
    ];

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      { selectedIds: [], onToggle: vi.fn() },
      undefined,
      undefined,
      {
        dishId: 'dish-2',
        message: 'Nie udało się zapisać listy w przeglądarce.',
      },
    );

    const articles = container.querySelectorAll('article.dish');
    expect(articles).toHaveLength(2);
    expect(articles[0].querySelector('.dish-error')).toBeNull();
    expect(articles[0].querySelector('[role="alert"]')).toBeNull();

    const errorEl = articles[1].querySelector<HTMLElement>('p.form-error.dish-error');
    expect(errorEl).not.toBeNull();
    expect(errorEl?.getAttribute('role')).toBe('alert');
    expect(errorEl?.textContent).toBe(
      'Nie udało się zapisać listy w przeglądarce.',
    );
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(1);
  });

  it('does not render dish error when matching dish is not in visible list', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: 'dish-1', name: 'Jajecznica', ingredients: ['jajka'] },
    ];

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      {
        dishId: 'hidden-dish',
        message: 'Nie udało się zapisać danych w przeglądarce.',
      },
    );

    expect(container.querySelectorAll('.dish-error')).toHaveLength(0);
    expect(container.querySelectorAll('[role="alert"]')).toHaveLength(0);
  });

  it('inserts dish error text safely without parsing HTML', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: 'dish-1', name: 'Tosty', ingredients: ['ser'] },
    ];

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      {
        dishId: 'dish-1',
        message: '<img src=x onerror=alert(1)>',
      },
    );

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.dish-error')?.textContent).toBe(
      '<img src=x onerror=alert(1)>',
    );
  });

  it('renders nutrition under ingredients, before availability, as plain text', () => {
    const container = document.createElement('div');
    const dishes: Dish[] = [
      { id: '1', name: 'Makaron', ingredients: ['makaron 100 g'] },
      { id: '2', name: 'Tosty', ingredients: ['ser'] },
      { id: '3', name: 'Woda', ingredients: [] },
    ];
    const cheese: MissingItem = {
      name: '<b>ser</b>',
      text: '<b>ser</b> (nie ma w słowniku)',
      action: { kind: 'add-product', name: '<b>ser</b>' },
      actionLabel: 'Dodaj do słownika: <b>ser</b>',
    };
    const oil: MissingItem = {
      name: 'oliwa',
      text: 'oliwa (brak ilości)',
      action: null,
      actionLabel: null,
    };
    const texts = new Map<string, NutritionText>([
      ['1', { summary: 'Całe danie: 350 kcal', missing: [] }],
      ['2', { summary: null, missing: [cheese, oil] }],
    ]);
    const onMissingAction = vi.fn();

    renderMenu(
      container,
      dishes,
      undefined,
      undefined,
      undefined,
      () => 'Masz wszystko',
      undefined,
      undefined,
      { describe: (dish) => texts.get(dish.id) ?? null, onMissingAction },
    );

    const lines = Array.from(container.querySelectorAll('article'), (article) =>
      Array.from(article.querySelectorAll('p'), (line) => line.textContent),
    );
    expect(lines).toEqual([
      ['makaron 100 g', 'Całe danie: 350 kcal', 'Masz wszystko'],
      [
        'ser',
        'Brak danych kcal: <b>ser</b> (nie ma w słowniku), oliwa (brak ilości)',
        'Masz wszystko',
      ],
      ['', 'Masz wszystko'],
    ]);
    expect(container.querySelector('b')).toBeNull();

    const buttons = container.querySelectorAll<HTMLButtonElement>(
      '.dish-missing-button',
    );
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-label')).toBe(cheese.actionLabel);
    buttons[0].click();
    expect(onMissingAction).toHaveBeenCalledWith('2', cheese);
  });
});
