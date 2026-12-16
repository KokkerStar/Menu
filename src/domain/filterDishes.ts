import type { Dish } from './dish';

export function filterDishes(dishes: Dish[], query: string): Dish[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('pl');
  if (normalizedQuery.length === 0) {
    return [...dishes];
  }

  return dishes.filter(
    (dish) =>
      dish.name.toLocaleLowerCase('pl').includes(normalizedQuery) ||
      dish.ingredients.some((ingredient) =>
        ingredient.toLocaleLowerCase('pl').includes(normalizedQuery),
      ),
  );
}
