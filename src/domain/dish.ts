export type Dish = {
  id: string;
  name: string;
  ingredients: string[];
  /** Na ile porcji jest przepis. Brak oznacza „nie podano”. */
  servings?: number;
};

export type DishInputError = { error: string; field?: 'servings' };

const MAX_SERVINGS = 50;
const SERVINGS_ERROR = `Podaj całą liczbę porcji od 1 do ${MAX_SERVINGS} albo zostaw puste.`;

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

function isDigit(char: string | undefined): boolean {
  return char !== undefined && char >= '0' && char <= '9';
}

export function parseIngredients(text: string): string[] {
  const result: string[] = [];
  let start = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const isNewline = ch === '\n' || ch === '\r';
    const isSeparatorComma =
      ch === ',' && !(isDigit(text[i - 1]) && isDigit(text[i + 1]));

    if (isNewline || isSeparatorComma) {
      const part = text.slice(start, i).trim();
      if (part.length > 0) {
        result.push(part);
      }
      start = i + 1;
    }
  }

  const tail = text.slice(start).trim();
  if (tail.length > 0) {
    result.push(tail);
  }

  return result;
}

/** Dopisuje składnik na końcu, bez pustych pozycji i bez zmiany reszty tekstu. */
export function appendIngredient(text: string, ingredient: string): string {
  const current = text.replace(/[ \t]+$/, '');
  if (current.trim().length === 0) {
    return ingredient;
  }
  if (/[\r\n]$/.test(current)) {
    return current + ingredient;
  }
  return `${current}${current.endsWith(',') ? ' ' : ', '}${ingredient}`;
}

/** Zwraca poprawną liczbę porcji albo undefined. */
export function readServings(value: unknown): number | undefined {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_SERVINGS
    ? value
    : undefined;
}

export function createDish(
  name: string,
  ingredientsText: string,
  id: string,
  servingsText = '',
): Dish | DishInputError {
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    return { error: 'Podaj nazwę dania.' };
  }

  const dish: Dish = {
    id,
    name: trimmedName,
    ingredients: parseIngredients(ingredientsText),
  };

  const trimmedServings = servingsText.trim();
  if (trimmedServings.length > 0) {
    const servings = /^\d+$/.test(trimmedServings)
      ? readServings(Number(trimmedServings))
      : undefined;
    if (servings === undefined) {
      return { error: SERVINGS_ERROR, field: 'servings' };
    }
    dish.servings = servings;
  }

  return dish;
}

export function updateDish(
  dishes: Dish[],
  id: string,
  name: string,
  ingredientsText: string,
  servingsText = '',
): Dish[] | DishInputError {
  const updated = createDish(name, ingredientsText, id, servingsText);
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
