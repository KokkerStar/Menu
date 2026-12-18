# T10 — Odhaczanie zakupów i czyszczenie listy

Gałąź: `t10-odhaczanie-zakupow`. Wymaga zmergowanego T09.

## Cel

W sklepie odhaczam kupione rzeczy, a po zakupach czyszczę całą listę jednym przyciskiem. Odhaczenia zostają po odświeżeniu strony.

## Zakres

1. `src/domain/shoppingList.ts`:
   - `toggleBought(bought: string[], key: string, isBought: boolean): string[]`: bez powtórzeń i bez mutacji,
   - `keepListed(bought: string[], items: ShoppingItem[]): string[]`: usuwa klucze, których nie ma już na liście.
2. `src/storage/shoppingStorage.ts`:
   - format pod tym samym kluczem `menu.shopping.v1`: `{ "dishIds": string[], "bought": string[] }`,
   - `loadShopping(storage): { dishIds: string[]; bought: string[] }` i `saveShopping(storage, state)` zastępują funkcje z T09,
   - dane zapisane przez T09 (bez `bought`) wczytują się poprawnie, z pustym `bought`.
3. `src/ui/shoppingListView.ts`:
   - każda pozycja ma checkbox z `<label>`; kupiona jest przekreślona i przygaszona, ale zostaje na swoim miejscu,
   - licznik „Kupione: <X> z <Y>”,
   - przycisk „Wyczyść listę”, widoczny tylko wtedy, gdy wybrano jakieś danie,
   - parametr z obsługą zdarzeń: `{ onToggleBought: (key: string, isBought: boolean) => void; onClear: () => void }`.
4. `src/main.ts`:
   - odhaczenie zapisuje stan i odświeża listę, a fokus zostaje na tym samym checkboxie,
   - „Wyczyść listę” pyta `window.confirm('Wyczyścić listę zakupów? Dania na karcie zostaną.')`, a po potwierdzeniu zeruje wybór i odhaczenia i odznacza dania na karcie, bez utraty szkicu edycji,
   - każda zmiana listy przepuszcza odhaczenia przez `keepListed`, więc składnik, który zniknął i wrócił, nie jest już odhaczony.
5. `src/style.css`: styl pozycji kupionej, licznika i przycisku; pozycja listy ma co najmniej 44 px wysokości.
6. Testy dla wszystkich nowych funkcji i widoku, w tym odczyt danych w formacie z T09.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/shoppingList.ts`, `src/domain/shoppingList.test.ts`
- `src/storage/shoppingStorage.ts`, `src/storage/shoppingStorage.test.ts`
- `src/ui/shoppingListView.ts`, `src/ui/shoppingListView.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Odhaczenia zostają po odświeżeniu strony.
- [ ] Wybór dań zapisany przed T10 nie ginie po aktualizacji strony.
- [ ] „Wyczyść listę” odznacza dania, ale ich nie usuwa; rezygnacja nic nie zmienia.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Własne pozycje na liście, udostępnianie listy, „lodówka”.
