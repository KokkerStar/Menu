# T16 — Lista zakupów wie, co mam w domu

Gałąź: `t16-zakupy-i-dom`. Wymaga zmergowanego T15.

## Cel

Składniki, które mam w domu, schodzą z listy rzeczy do kupienia, a po zakupach jednym przyciskiem przenoszę kupione rzeczy do „Mam w domu”.

## Zakres

1. `src/domain/shoppingList.ts`:
   - `splitByPantry(items: ShoppingItem[], keys: Set<string>): { toBuy: ShoppingItem[]; atHome: ShoppingItem[] }`. Własna pozycja (`isCustom`) zawsze jest w `toBuy`: dopisuję ją, gdy chcę coś kupić mimo zapasu.
2. `src/ui/shoppingListView.ts`:
   - `atHome` to osobna część „Masz w domu” pod listą: nazwa, potrzebna ilość i nazwy dań, bez checkboxów; nie liczy się do „Kupione: X z Y”,
   - gdy wszystko jest w domu: „Masz w domu wszystko z tej listy.”,
   - przycisk „Przenieś kupione do domu”, widoczny, gdy coś jest odhaczone.
3. `src/main.ts`:
   - odhaczenia dotyczą tylko `toBuy`; `keepListed` i `dropChangedBought` działają na `toBuy`,
   - dopisanie do listy rzeczy, która jest w „Masz w domu”, działa i przenosi ją do kupienia (`addCustom` porównuje z `toBuy`),
   - „Przenieś kupione do domu”: każda odhaczona pozycja trafia do „Mam w domu” (sama nazwa, bez ilości; istniejący wpis zostaje bez zmian), a własne odhaczone pozycje i odhaczenia znikają z listy. Wybrane dania zostają. Bez pytania o potwierdzenie,
   - zapis „Mam w domu” następuje przed zmianą listy zakupów; błąd zapisu niczego nie zmienia i pokazuje „Nie udało się zapisać listy w przeglądarce.” (`role="alert"`),
   - zmiana „Mam w domu” odświeża listę zakupów.
4. `src/style.css`: część „Masz w domu” dyskretna, przycisk co najmniej 44 px.
5. Testy funkcji i widoku.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/shoppingList.ts`, `src/domain/shoppingList.test.ts`
- `src/domain/pantry.ts`, `src/domain/pantry.test.ts`
- `src/ui/shoppingListView.ts`, `src/ui/shoppingListView.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Mam w domu jajka, zaznaczam jajecznicę: jajka są w części „Masz w domu”, reszta do kupienia.
- [ ] Po odhaczeniu masła i „Przenieś kupione do domu” masło jest w „Mam w domu”, a karta dań od razu to uwzględnia.
- [ ] Usunięcie jajek z domu przywraca je na listę do kupienia, nieodhaczone.
- [ ] Przy pustej liście „Mam w domu” lista zakupów działa jak dotąd.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem (T14–T16)

Odejmowanie ilości, daty ważności, „ugotowałem, odejmij składniki”, „Mam w domu” w kopii zapasowej.
