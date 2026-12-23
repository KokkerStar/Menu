// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { Dish } from '../domain/dish';
import { renderDishPicker } from './dishPicker';

const DISHES: Dish[] = [
  {
    id: 'dish-1',
    name: 'Zupa pomidorowa',
    ingredients: ['bulion', 'passata pomidorowa', 'ryż'],
  },
  {
    id: 'dish-2',
    name: 'Jajecznica na maśle',
    ingredients: ['jajka', 'masło', 'szczypiorek'],
  },
  {
    id: 'dish-3',
    name: '<b>Naleśniki</b>',
    ingredients: ['mąka', 'mleko'],
  },
];

describe('renderDishPicker', () => {
  it('shows empty menu message when there are no dishes', () => {
    const container = document.createElement('div');
    renderDishPicker(container, [], { onSelect: vi.fn() });

    expect(container.querySelector('.dish-picker-empty')?.textContent).toBe(
      'Karta jest pusta. Najpierw dodaj danie.',
    );
    expect(container.querySelector('#dish-picker-search')).toBeNull();
    expect(container.querySelectorAll('.dish-picker-option')).toHaveLength(0);
  });

  it('renders searchable dish list, escapes HTML as text, marks current dish, and selects on click', () => {
    const container = document.createElement('div');
    const onSelect = vi.fn();

    renderDishPicker(container, DISHES, {
      currentDishId: 'dish-2',
      onSelect,
    });

    const input = container.querySelector<HTMLInputElement>('#dish-picker-search');
    expect(input).not.toBeNull();

    const options = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.dish-picker-option'),
    );
    expect(options).toHaveLength(3);
    expect(options[1].classList.contains('dish-picker-option--selected')).toBe(
      true,
    );
    expect(options[1].getAttribute('aria-current')).toBe('true');

    expect(options[2].querySelector('.dish-picker-name')?.textContent).toBe(
      '<b>Naleśniki</b>',
    );
    expect(options[2].querySelector('b')).toBeNull();

    options[0].click();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('dish-1');
  });

  it('filters dishes by name and ingredient and shows empty search message when nothing matches', () => {
    const container = document.createElement('div');
    const onSelect = vi.fn();

    renderDishPicker(container, DISHES, { onSelect });

    const input = container.querySelector<HTMLInputElement>('#dish-picker-search');
    expect(input).not.toBeNull();

    if (input) {
      input.value = 'szczypiorek';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    let options = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.dish-picker-option'),
    );
    expect(options).toHaveLength(1);
    expect(options[0].dataset.dishId).toBe('dish-2');

    if (input) {
      input.value = 'pomidorowa';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    options = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.dish-picker-option'),
    );
    expect(options).toHaveLength(1);
    expect(options[0].dataset.dishId).toBe('dish-1');

    if (input) {
      input.value = 'nieistniejące danie';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    expect(container.querySelectorAll('.dish-picker-option')).toHaveLength(0);
    expect(container.querySelector('.dish-picker-empty')?.textContent).toBe(
      'Brak dań pasujących do wyszukiwania.',
    );
  });
});
