# T14 — Panel „Mam w domu”

Gałąź: `t14-mam-w-domu`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Prowadzę prostą listę rzeczy, które mam w domu („lodówka” i szafki). Lista zostaje po odświeżeniu strony. W T15 i T16 korzystają z niej karta dań i lista zakupów.

## Zasada

Liczy się to, **czy** coś mam, a nie ile. Ilość można wpisać („mąka 500 g”), ale jest tylko notatką: strona jej nie odejmuje ani nie porównuje.

## Zakres

1. `src/domain/pantry.ts` (czyste funkcje, bez mutacji wejścia):
   - `addToPantry(pantry: string[], text: string): { pantry: string[] } | { error: string }`:
     - dzieli tekst przez `parseIngredients`; pusty tekst daje „Wpisz, co masz w domu.”,
     - rzecz o tym samym `ingredientKey` zastępuje poprzedni wpis na jego miejscu („mąka 1 kg” zastępuje „mąka 500 g”), nowe trafiają na koniec,
   - `removeFromPantry(pantry: string[], key: string): string[]`,
   - `pantryKeys(pantry: string[]): Set<string>`,
   - `knownIngredientNames(dishes: Dish[]): string[]`: nazwy składników z dań, bez ilości i powtórzeń, alfabetycznie (`localeCompare` z `'pl'`).
2. `src/storage/pantryStorage.ts`: klucz `menu.pantry.v1`, format `{ "items": string[] }`, `loadPantry` (brak lub uszkodzone dane dają `[]`, bez wyjątku) i `savePantry`.
3. `src/ui/customItemForm.ts`: opcjonalny 3. parametr z tekstami i `id` pola (`{ inputId, label, placeholder, buttonText, suggestions?: () => string[] }`), żeby użyć tego samego formularza. Bez parametru działa jak dotąd. `suggestions` zasila `<datalist>`, odświeżany przy fokusie pola.
4. `src/ui/pantryView.ts`: `renderPantry(container, pantry, handlers: { onRemove: (key: string) => void })`: nagłówek „Mam w domu”, lista z przyciskiem „Usuń” (`aria-label` „Usuń z domu: <nazwa>”), pusty stan „Dopisz, co masz w lodówce i szafkach.”.
5. `src/main.ts`:
   - panel jest pod listą zakupów; lista i formularz mają osobne kontenery, formularz renderuje się raz,
   - etykieta pola „Dopisz do domu”, `placeholder` „np. jajka, mąka, ryż”, przycisk „Dopisz”, podpowiedzi z `knownIngredientNames`,
   - dopisanie i usunięcie: najpierw zapis, potem zmiana stanu. Błąd zapisu przy dopisywaniu: „Nie udało się zapisać listy w przeglądarce.”,
   - przy starcie nic nie jest zapisywane.
6. `src/style.css`: panel spójny z listą zakupów, elementy klikalne co najmniej 44 px, czytelny od 360 px.
7. Testy wszystkich nowych funkcji, zapisu, widoku i formularza.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/pantry.ts`, `src/domain/pantry.test.ts`
- `src/storage/pantryStorage.ts`, `src/storage/pantryStorage.test.ts`
- `src/ui/pantryView.ts`, `src/ui/pantryView.test.ts`
- `src/ui/customItemForm.ts`, `src/ui/customItemForm.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] „jajka, mąka 500 g” dopisuje dwie rzeczy; zostają po odświeżeniu strony.
- [ ] Ponowne dopisanie mąki z inną ilością nie tworzy drugiego wpisu.
- [ ] Pole podpowiada nazwy składników z moich dań.
- [ ] Lista zakupów i formularz „Dopisz do listy” działają jak dotąd.
- [ ] Brak nowych zależności i brak `innerHTML`.
