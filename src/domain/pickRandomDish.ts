import type { Dish } from './dish';

export function pickRandomDish(
  dishes: Dish[],
  random: () => number = Math.random,
): Dish | undefined {
  if (dishes.length === 0) {
    return undefined;
  }

  const rawIndex = Math.floor(random() * dishes.length);
  const index = Math.min(Math.max(rawIndex, 0), dishes.length - 1);
  return dishes[index];
}
