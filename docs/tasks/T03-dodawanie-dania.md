# T03 — Dodawanie dania

Gałąź: `t03-dodawanie-dania`. Wymaga zmergowanego T02.

## Cel

Pod kartą (lub nad nią) jest prosty formularz „Dodaj danie” z nazwą i składnikami. Po dodaniu danie od razu pojawia się na karcie i zostaje po odświeżeniu strony.

## Zakres

1. `src/domain/dish.ts`. Dodaj:
   - `parseIngredients(text: string): string[]`. Dzieli tekst po przecinkach i nowych liniach, przycina spacje i pomija puste elementy,
   - `createDish(name: string, ingredientsText: string, id: string): Dish | { error: string }`. Przycina nazwę. Pusta nazwa daje błąd „Podaj nazwę dania.”. Składniki mogą być puste.
   - `id` podaje wywołujący (w UI `crypto.randomUUID()`), żeby funkcja była czysta i testowalna.
2. `src/ui/addDishForm.ts`:
   - `renderAddDishForm(container: HTMLElement, onAdd: (dish: Dish) => void): void`,
   - pola: „Nazwa dania” (`input`) i „Składniki (oddziel przecinkami)” (`textarea`), przycisk „Dodaj”. Każde pole ma `<label>`,
   - błąd walidacji pokazuje się pod formularzem (`textContent`) i nie dodaje dania,
   - po udanym dodaniu formularz się czyści.
3. `src/main.ts`. Po dodaniu dania dopisz je do listy, zapisz przez `saveDishes` i ponownie wyrenderuj kartę.
4. `src/style.css`: styl formularza spójny z kartą, wygodny na telefonie (pola na całą szerokość, duży przycisk).
5. Testy:
   - `src/domain/dish.test.ts` (dopisz testy `parseIngredients` i `createDish`: spacje, puste elementy, nowe linie, pusta nazwa),
   - `src/ui/addDishForm.test.ts` (jsdom: wysłanie poprawnego formularza wywołuje `onAdd` z poprawnym daniem; pusta nazwa → komunikat i brak wywołania).

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/dish.ts`, `src/domain/dish.test.ts`
- `src/ui/addDishForm.ts`, `src/ui/addDishForm.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Mogę dodać danie z nazwą i składnikami. Pojawia się na karcie i zostaje po odświeżeniu.
- [ ] Pusta nazwa pokazuje komunikat i nie dodaje dania.
- [ ] Składniki „ jajka, , masło ,sól” zapisują się jako `["jajka", "masło", "sól"]`.
- [ ] Formularz jest dostępny (etykiety) i wygodny na telefonie.
- [ ] Brak `innerHTML` z danymi użytkownika.
