// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { Dish } from '../domain/dish';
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
    expect(container.textContent).toBe('Karta jest pusta — dodaj pierwsze danie.');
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
    expect(container.textContent).toBe('Karta jest pusta — dodaj pierwsze danie.');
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
});
