export type Dish = {
  id: string;
  name: string;
  ingredients: string[];
};

export function formatIngredients(ingredients: string[]): string {
  return ingredients.join(', ');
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
