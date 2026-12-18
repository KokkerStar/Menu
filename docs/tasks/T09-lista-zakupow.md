# T09 — Lista zakupów z wybranych dań

Gałąź: `t09-lista-zakupow`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Zaznaczam dania, które chcę ugotować (np. w tym tygodniu), a strona zbiera ich składniki w jedną listę bez powtórzeń. Wybór zostaje po odświeżeniu strony.

Odhaczanie kupionych rzeczy to osobne zadanie (T10).

## Zakres

1. `src/domain/shoppingList.ts` (czyste funkcje):
   - `ingredientKey(ingredient: string): string`: przycina, zamienia ciągi białych znaków na jedną spację, `toLocaleLowerCase('pl')`,
   - typ `ShoppingItem = { key: string; label: string; dishNames: string[] }`,
   - `buildShoppingList(dishes: Dish[], selectedIds: string[]): ShoppingItem[]`:
     - bierze składniki wybranych dań, w kolejności dań na karcie,
     - łączy składniki o tym samym `key`; `label` to pierwsza napotkana pisownia (przycięta),
     - `dishNames` to nazwy dań z tym składnikiem; jedno danie liczy się raz, nawet gdy składnik się w nim powtarza,
     - pomija puste składniki i nieznane `id`,
   - `toggleSelected(selectedIds: string[], id: string, selected: boolean): string[]`: bez powtórzeń i bez mutacji,
   - `keepExisting(selectedIds: string[], dishes: Dish[]): string[]`: usuwa `id` dań, których już nie ma.
2. `src/storage/shoppingStorage.ts`:
   - klucz `menu.shopping.v1`, format `{ "dishIds": string[] }`,
   - `loadSelectedIds(storage: Storage): string[]`: brak lub uszkodzone dane dają `[]`, bez wyjątku,
   - `saveSelectedIds(storage: Storage, ids: string[]): void`.
3. `src/ui/menuView.ts`: opcjonalny 5. parametr `selection?: { selectedIds: string[]; onToggle: (id: string, selected: boolean) => void }`. Gdy jest podany, każde danie ma checkbox z widoczną etykietą „Na listę zakupów” i `aria-label` „Na listę zakupów: <nazwa>”. Bez parametru widok się nie zmienia.
4. `src/ui/shoppingListView.ts`: `renderShoppingList(container: HTMLElement, items: ShoppingItem[], selectedCount: number): void`:
   - nagłówek „Lista zakupów”,
   - nic nie wybrano: „Zaznacz dania na karcie, a ich składniki pojawią się tutaj.”,
   - wybrano dania bez składników: „Wybrane dania nie mają składników.”,
   - w pozostałych przypadkach „Wybrane dania: <N>” i lista `<ul>`: składnik, a obok mniejszym drukiem nazwy dań.
5. `src/main.ts`:
   - panel jest między kartą a formularzem dodawania,
   - zaznaczenie zapisuje wybór i odświeża tylko panel listy, **bez** ponownego renderowania karty (checkbox nie traci fokusu),
   - lista obejmuje wszystkie wybrane dania, także ukryte przez wyszukiwarkę,
   - edycja dania odświeża listę; usunięcie dania i wczytanie kopii przepuszczają wybór przez `keepExisting`, zapisują go i odświeżają listę,
   - przy starcie wybór też przechodzi przez `keepExisting`.
6. `src/style.css`: panel spójny z kartą, checkbox wygodny do trafienia palcem (obszar co najmniej 44 px wysokości), układ czytelny od 360 px.
7. Testy: `shoppingList.test.ts`, `shoppingStorage.test.ts`, `shoppingListView.test.ts` i `menuView.test.ts` (checkbox tylko z `selection`, stan zaznaczenia, wywołanie `onToggle`). Obejmują powtórzenia różniące się wielkością liter i spacjami, kolejność, dania bez składników, nieznane `id` i uszkodzone dane.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/shoppingList.ts`, `src/domain/shoppingList.test.ts`
- `src/storage/shoppingStorage.ts`, `src/storage/shoppingStorage.test.ts`
- `src/ui/shoppingListView.ts`, `src/ui/shoppingListView.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Wybór jajecznicy i naleśników daje „jajka” tylko raz, z nazwami obu dań.
- [ ] Wybór zostaje po odświeżeniu strony i po użyciu wyszukiwarki.
- [ ] Usunięcie lub edycja wybranego dania od razu zmienia listę.
- [ ] Zaznaczanie w trakcie edycji innego dania nie kasuje szkicu edycji.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Ilości składników, łączenie odmian słów („jajko” i „jajka” to dwie pozycje), własne pozycje na liście, odhaczanie (T10), zapis listy w kopii zapasowej.
