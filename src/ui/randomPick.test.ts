// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { Dish } from '../domain/dish';
import { renderRandomPick } from './randomPick';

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
