// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderHeaderActions } from './headerActions';

describe('renderHeaderActions', () => {
  it('renders five dialog trigger buttons in required order with matching aria-label, title, classes, and icons', () => {
    const container = document.createElement('div');
    const handlers = {
      onAddDish: vi.fn(),
      onOpenWeekPlan: vi.fn(),
      onOpenShopping: vi.fn(),
      onOpenPantry: vi.fn(),
      onOpenSettings: vi.fn(),
    };

    renderHeaderActions(container, 0, handlers);

    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('.header-actions > button'),
    );
    expect(buttons).toHaveLength(5);

    const expected = [
      { className: 'add-dish-trigger', label: 'Dodaj danie' },
      { className: 'week-plan-trigger', label: 'Plan tygodnia' },
      { className: 'shopping-trigger', label: 'Lista zakupów' },
      { className: 'pantry-trigger', label: 'Mam w domu' },
      { className: 'settings-trigger', label: 'Ustawienia' },
    ];

    buttons.forEach((button, index) => {
      expect(button.type).toBe('button');
      expect(button.classList.contains(expected[index].className)).toBe(true);
      expect(button.getAttribute('aria-label')).toBe(expected[index].label);
      expect(button.title).toBe(expected[index].label);
      expect(button.getAttribute('aria-haspopup')).toBe('dialog');

      const svg = button.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.getAttribute('focusable')).toBe('false');
    });

    buttons[0].click();
    buttons[1].click();
    buttons[2].click();
    buttons[3].click();
    buttons[4].click();

    expect(handlers.onAddDish).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenWeekPlan).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenShopping).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenPantry).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('hides counter badge at 0, shows count up to 99, shows 99+ above 99, and keeps full count in aria-label and title', () => {
    const container = document.createElement('div');
    const handle = renderHeaderActions(container, 0, {
      onAddDish: vi.fn(),
      onOpenWeekPlan: vi.fn(),
      onOpenShopping: vi.fn(),
      onOpenPantry: vi.fn(),
      onOpenSettings: vi.fn(),
    });

    const shoppingButton = container.querySelector<HTMLButtonElement>(
      '.shopping-trigger',
    );
    const badge = shoppingButton?.querySelector<HTMLSpanElement>(
      '.shopping-trigger-badge',
    );

    expect(shoppingButton).not.toBeNull();
    expect(badge).not.toBeNull();
    expect(badge?.getAttribute('aria-hidden')).toBe('true');
    expect(badge?.hidden).toBe(true);
    expect(badge?.textContent).toBe('');
    expect(shoppingButton?.getAttribute('aria-label')).toBe('Lista zakupów');
    expect(shoppingButton?.title).toBe('Lista zakupów');

    handle.update(3);
    expect(badge?.hidden).toBe(false);
    expect(badge?.textContent).toBe('3');
    expect(shoppingButton?.getAttribute('aria-label')).toBe(
      'Lista zakupów, do kupienia: 3',
    );
    expect(shoppingButton?.title).toBe('Lista zakupów, do kupienia: 3');

    handle.update(99);
    expect(badge?.hidden).toBe(false);
    expect(badge?.textContent).toBe('99');
    expect(shoppingButton?.getAttribute('aria-label')).toBe(
      'Lista zakupów, do kupienia: 99',
    );
    expect(shoppingButton?.title).toBe('Lista zakupów, do kupienia: 99');

    handle.update(100);
    expect(badge?.hidden).toBe(false);
    expect(badge?.textContent).toBe('99+');
    expect(shoppingButton?.getAttribute('aria-label')).toBe(
      'Lista zakupów, do kupienia: 100',
    );
    expect(shoppingButton?.title).toBe('Lista zakupów, do kupienia: 100');

    handle.update(0);
    expect(badge?.hidden).toBe(true);
    expect(badge?.textContent).toBe('');
    expect(shoppingButton?.getAttribute('aria-label')).toBe('Lista zakupów');
    expect(shoppingButton?.title).toBe('Lista zakupów');
  });

  it('updates shopping button in place without recreating DOM nodes or losing focus', () => {
    const container = document.createElement('div');
    document.body.append(container);
    try {
      const handle = renderHeaderActions(container, 1, {
        onAddDish: vi.fn(),
        onOpenWeekPlan: vi.fn(),
        onOpenShopping: vi.fn(),
        onOpenPantry: vi.fn(),
        onOpenSettings: vi.fn(),
      });

      const buttonBefore = container.querySelector<HTMLButtonElement>(
        '.shopping-trigger',
      );
      const badgeBefore = container.querySelector<HTMLSpanElement>(
        '.shopping-trigger-badge',
      );
      buttonBefore?.focus();
      expect(document.activeElement).toBe(buttonBefore);

      handle.update(5);

      const buttonAfter = container.querySelector<HTMLButtonElement>(
        '.shopping-trigger',
      );
      const badgeAfter = container.querySelector<HTMLSpanElement>(
        '.shopping-trigger-badge',
      );

      expect(buttonAfter).toBe(buttonBefore);
      expect(badgeAfter).toBe(badgeBefore);
      expect(document.activeElement).toBe(buttonBefore);
    } finally {
      container.remove();
    }
  });
});
