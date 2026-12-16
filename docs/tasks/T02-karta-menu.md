# T02 — Karta menu (model, zapis lokalny, wyświetlanie)

Gałąź: `t02-karta-menu`. Wymaga zmergowanego T01.

## Cel

Strona pokazuje kartę menu z daniami: duża, wyraźna nazwa, a pod nią mniejszym drukiem składniki oddzielone przecinkami. Dania są czytane z `localStorage`. Przy pierwszym uruchomieniu (brak danych) pojawia się kilka przykładowych dań.

## Zakres

1. `src/domain/dish.ts`:
   - typ `Dish = { id: string; name: string; ingredients: string[] }`,
   - `formatIngredients(ingredients: string[]): string`, która łączy składniki przez `", "`,
   - `sampleDishes(): Dish[]`, która zwraca 3–4 przykładowe dania (np. spaghetti bolognese, jajecznica, zupa pomidorowa).
2. `src/storage/dishStorage.ts`:
   - stała `STORAGE_KEY = "menu.dishes.v1"`,
   - `loadDishes(storage: Storage): Dish[]`. Gdy klucza brak, zwraca `sampleDishes()`. Gdy JSON jest uszkodzony lub ma zły format, zwraca `[]` i nie rzuca wyjątku,
   - `saveDishes(storage: Storage, dishes: Dish[]): void`.
   - Funkcje dostają `Storage` jako argument, żeby dało się je testować bez przeglądarki.
3. `src/ui/menuView.ts`:
   - `renderMenu(container: HTMLElement, dishes: Dish[]): void`. Każde danie to `<article class="dish">` z `<h2 class="dish-name">` i `<p class="dish-ingredients">`,
   - pusta lista daje komunikat „Karta jest pusta — dodaj pierwsze danie.”,
   - tekst wstawiany tylko przez `textContent` (bez `innerHTML` z danymi).
4. `src/main.ts` wczytuje dania z `localStorage` i renderuje kartę pod nagłówkiem.
5. `src/style.css` ma styl karty restauracyjnej: elegancki font nagłówków (systemowy serif), wyraźna nazwa, składniki mniejsze i szare, odstępy między pozycjami, układ czytelny na telefonie (od 360 px szerokości).
6. Testy:
   - `src/domain/dish.test.ts` (formatowanie składników, przykładowe dania mają niepuste nazwy i unikalne `id`),
   - `src/storage/dishStorage.test.ts` (brak danych → przykłady; zapis → odczyt daje to samo; uszkodzony JSON → `[]`). Użyj prostej atrapy `Storage` w teście,
   - `src/ui/menuView.test.ts` (środowisko `jsdom`: renderuje właściwą liczbę `.dish`; pusta lista → komunikat).
   - Wolno dodać zależność deweloperską `jsdom` i ustawić środowisko testu komentarzem `// @vitest-environment jsdom` w pliku testu.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/dish.ts`, `src/domain/dish.test.ts`
- `src/storage/dishStorage.ts`, `src/storage/dishStorage.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/main.ts`, `src/style.css`
- `package.json`, `package-lock.json` (tylko dodanie `jsdom` do `devDependencies`)

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Przy pierwszym uruchomieniu widać przykładowe dania. Nazwa jest wyraźnie większa niż składniki.
- [ ] Dane czytane są spod klucza `menu.dishes.v1`.
- [ ] Uszkodzone dane w `localStorage` nie psują strony.
- [ ] Brak `innerHTML` z danymi użytkownika.
- [ ] Strona jest czytelna na wąskim ekranie (360 px).
