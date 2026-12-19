// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderPantry } from './pantryView';

describe('renderPantry', () => {
  it('renders empty message without h2 heading when pantry is empty', () => {
    const container = document.createElement('div');

    renderPantry(container, [], { onRemove: vi.fn() });

    expect(container.querySelector('h2')).toBeNull();
    expect(container.querySelector('.pantry-empty')?.textContent).toBe(
      'Dopisz, co masz w lodówce i szafkach.',
    );
    expect(container.querySelector('ul')).toBeNull();
  });

  it('renders pantry items exactly as entered without h2 heading and with remove buttons and aria-labels', () => {
    const container = document.createElement('div');
    const onRemove = vi.fn();

    renderPantry(container, ['jajka', 'mąka 500 g', 'ser 2 3'], { onRemove });

    expect(container.querySelector('h2')).toBeNull();
    expect(container.querySelector('.pantry-empty')).toBeNull();

    const items = container.querySelectorAll('ul > li');
    expect(items).toHaveLength(3);

    expect(items[0].querySelector('.pantry-item-text')?.textContent).toBe(
      'jajka',
    );
    expect(items[1].querySelector('.pantry-item-text')?.textContent).toBe(
      'mąka 500 g',
    );
    expect(items[2].querySelector('.pantry-item-text')?.textContent).toBe(
      'ser 2 3',
    );

    const buttons = container.querySelectorAll<HTMLButtonElement>(
      '.pantry-remove',
    );
    expect(buttons).toHaveLength(3);
    expect(buttons[0].textContent).toBe('Usuń');
    expect(buttons[0].getAttribute('aria-label')).toBe('Usuń z domu: jajka');
    expect(buttons[1].getAttribute('aria-label')).toBe(
      'Usuń z domu: mąka 500 g',
    );
    expect(buttons[2].getAttribute('aria-label')).toBe('Usuń z domu: ser 2 3');

    buttons[1].click();
    expect(onRemove).toHaveBeenCalledWith('mąka');

    buttons[2].click();
    expect(onRemove).toHaveBeenCalledWith('ser 2');
  });

  it('replaces previous content when rendered again', () => {
    const container = document.createElement('div');

    renderPantry(container, ['jajka'], { onRemove: vi.fn() });
    renderPantry(container, [], { onRemove: vi.fn() });

    expect(container.querySelector('ul')).toBeNull();
    expect(container.querySelector('.pantry-empty')?.textContent).toBe(
      'Dopisz, co masz w lodówce i szafkach.',
    );
  });

  it('inserts item text safely without parsing HTML', () => {
    const container = document.createElement('div');

    renderPantry(container, ['<b>mąka</b> 500 g'], { onRemove: vi.fn() });

    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('.pantry-item-text')?.textContent).toBe(
      '<b>mąka</b> 500 g',
    );
    expect(
      container.querySelector('.pantry-remove')?.getAttribute('aria-label'),
    ).toBe('Usuń z domu: <b>mąka</b> 500 g');
  });

  it('renders error alert with role="alert" when errorMessage is provided and hides it when null', () => {
    const container = document.createElement('div');

    renderPantry(
      container,
      ['jajka'],
      { onRemove: vi.fn() },
      { errorMessage: 'Nie udało się zapisać listy w przeglądarce.' },
    );

    const alert = container.querySelector('.pantry-error');
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toBe(
      'Nie udało się zapisać listy w przeglądarce.',
    );

    renderPantry(
      container,
      ['jajka'],
      { onRemove: vi.fn() },
      { errorMessage: null },
    );
    expect(container.querySelector('.pantry-error')).toBeNull();
  });
});
