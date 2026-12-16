# T04 — Wybór posiłku (wyszukiwarka i losowanie)

Gałąź: `t04-wybor-posilku`. Wymaga zmergowanego T03.

## Cel

Gdy nie wiem, co zjeść, mogę:
1. wpisać fragment nazwy albo składnika, a karta pokaże tylko pasujące dania,
2. kliknąć „Wylosuj danie”, a strona zaproponuje jedno danie spośród tych, które są teraz widoczne.

## Zakres

1. `src/domain/filterDishes.ts`:
   - `filterDishes(dishes: Dish[], query: string): Dish[]`,
   - zapytanie jest przycinane, a pusta fraza zwraca wszystkie dania,
   - wielkość liter nie ma znaczenia (`toLocaleLowerCase('pl')`),
   - danie pasuje, gdy fraza występuje w nazwie **albo** w którymkolwiek składniku,
   - kolejność dań się nie zmienia.
2. `src/domain/pickRandomDish.ts`:
   - `pickRandomDish(dishes: Dish[], random: () => number = Math.random): Dish | undefined`,
   - zwraca `undefined` dla pustej listy,
   - funkcja `random` jest parametrem, żeby dało się ją podmienić w testach.
3. `src/ui/menuView.ts`:
   - `renderMenu` dostaje opcjonalny 3. parametr `emptyMessage?: string`,
   - domyślny komunikat się nie zmienia; dzięki parametrowi przy pustym wyniku wyszukiwania można pokazać „Brak dań pasujących do wyszukiwania.”.
4. `src/ui/searchBar.ts`:
   - `renderSearchBar(container: HTMLElement, onQueryChange: (query: string) => void): void`,
   - `<input type="search">` z `<label>` „Szukaj po nazwie lub składniku”, wywołanie przy zdarzeniu `input`.
5. `src/ui/randomPick.ts`:
   - `renderRandomPick(container: HTMLElement, getDishes: () => Dish[], random?: () => number): void`,
   - przycisk „Wylosuj danie”; pod nim wynik (`aria-live="polite"`): „Może dziś: **nazwa**” i składniki mniejszym drukiem,
   - gdy lista jest pusta: „Brak dań do losowania.”,
   - tylko `textContent` i tworzenie elementów.
6. `src/main.ts`:
   - nad listą dań (wewnątrz karty, pod nagłówkiem) jest wyszukiwarka i przycisk losowania,
   - stan: pełna lista dań i aktualna fraza; karta pokazuje `filterDishes(dishes, query)`,
   - losowanie wybiera z aktualnie widocznych dań,
   - po dodaniu dania obowiązuje bieżący filtr.
7. `src/style.css`: style wyszukiwarki, przycisku i wyniku losowania, spójne z kartą i wygodne na telefonie.
8. Testy:
   - `src/domain/filterDishes.test.ts`: pusta fraza, nazwa, składnik, wielkość liter i polskie znaki (np. „ŻUR” znajduje „żurek”), brak wyników,
   - `src/domain/pickRandomDish.test.ts`: pusta lista, podmieniony `random` (0 → pierwsze danie, 0.999 → ostatnie),
   - `src/ui/searchBar.test.ts` i `src/ui/randomPick.test.ts` (jsdom),
   - `src/ui/menuView.test.ts`: dopisz test własnego `emptyMessage`.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/filterDishes.ts`, `src/domain/filterDishes.test.ts`
- `src/domain/pickRandomDish.ts`, `src/domain/pickRandomDish.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/ui/searchBar.ts`, `src/ui/searchBar.test.ts`
- `src/ui/randomPick.ts`, `src/ui/randomPick.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Wpisanie „jajk” pokazuje tylko dania z jajkami lub z „jajk” w nazwie; wyczyszczenie pola pokazuje wszystkie dania.
- [ ] Gdy nic nie pasuje, widać „Brak dań pasujących do wyszukiwania.”.
- [ ] „Wylosuj danie” pokazuje jedno z widocznych dań; przy pustej liście widać „Brak dań do losowania.”.
- [ ] Brak nowych zależności i brak `innerHTML`.
- [ ] Brak kodu na zapas (edycja to T05, lista zakupów jest poza MVP).
