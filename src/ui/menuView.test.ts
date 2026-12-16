// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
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
});
