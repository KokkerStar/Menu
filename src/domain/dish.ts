export type Dish = {
  id: string;
  name: string;
  ingredients: string[];
};

export function isDish(value: unknown): value is Dish {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    Array.isArray(candidate.ingredients) &&
    candidate.ingredients.every((item) => typeof item === 'string')
  );
}

export function formatIngredients(ingredients: string[]): string {
  return ingredients.join(', ');
}

export function ingredientsToText(ingredients: string[]): string {
  return ingredients.join(', ');
}

export function parseIngredients(text: string): string[] {
  return text
    .split(/[,\r\n]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function createDish(
  name: string,
  ingredientsText: string,
  id: string,
): Dish | { error: string } {
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    return { error: 'Podaj nazwę dania.' };
  }

  return {
    id,
    name: trimmedName,
    ingredients: parseIngredients(ingredientsText),
  };
}

export function updateDish(
  dishes: Dish[],
  id: string,
  name: string,
  ingredientsText: string,
): Dish[] | { error: string } {
  const updated = createDish(name, ingredientsText, id);
  if ('error' in updated) {
    return updated;
  }

  return dishes.map((dish) => (dish.id === id ? updated : dish));
}

export function removeDish(dishes: Dish[], id: string): Dish[] {
  return dishes.filter((dish) => dish.id !== id);
}

export function sampleDishes(): Dish[] {
  return [
    {
      id: 'sample-spaghetti-bolognese',
      name: 'Spaghetti bolognese',
      ingredients: [
        'makaron spaghetti',
        'mięso mielone',
        'pomidory krojone',
        'cebula',
        'czosnek',
        'oliwa',
      ],
    },
    {
      id: 'sample-jajecznica',
      name: 'Jajecznica na maśle',
      ingredients: ['jajka', 'masło', 'szczypiorek', 'sól', 'pieprz'],
    },
    {
      id: 'sample-zupa-pomidorowa',
      name: 'Zupa pomidorowa',
      ingredients: ['bulion', 'passata pomidorowa', 'śmietana', 'ryż', 'bazylia'],
    },
    {
      id: 'sample-nalesniki',
      name: 'Naleśniki z serem',
      ingredients: ['mąka', 'mleko', 'jajka', 'twaróg', 'cukier waniliowy'],
    },
  ];
}
