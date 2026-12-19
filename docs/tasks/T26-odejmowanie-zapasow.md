# T26 — Lista zakupów odejmuje to, co mam w domu

Gałąź: `t26-odejmowanie-zapasow`. Wymaga zmergowanego T25.

## Cel

Przepis wymaga `makaron 500 g`, w domu jest `makaron 250 g`, więc na liście zakupów jest `makaron 250 g`.

`parseIngredient` z T12 czyta już `250g`, `250 g`, `0,5 kg`, `0.5 kg` i `3 jajka`, a kg i l zamienia na g i ml. Parser się nie zmienia.

## Zasady

1. Najpierw sumujemy składnik ze wszystkich wybranych dań, potem **raz** odejmujemy zapas.
2. W domu jest mniej: do kupienia trafia tylko różnica, a pozycji nie ma w „Masz w domu”.
3. W domu jest tyle samo lub więcej: pozycja trafia do „Masz w domu” z ilością potrzebną do dań, jak dziś.
4. Brak ilości po którejś stronie, inne jednostki lub kilka jednostek naraz: jak dziś, czyli całość w „Masz w domu”.
5. Pozycja dopisana ręcznie, także połączona ze składnikiem dania: jak dziś, całość do kupienia bez odejmowania.
6. **„Przenieś kupione do domu” musi dodawać ilość.** Dziś istniejący wpis się nie zmienia, więc kupiony makaron od razu wróciłby na listę.
   - Wpis z ilością: dodajemy kupioną ilość w tej samej jednostce (`250 g` + `250 g` = `makaron 500 g`). Ilości w innych jednostkach pomijamy.
   - Wpis bez ilości zostaje bez zmian, a nowa rzecz trafia do domu jako sama nazwa, jak dziś.

## Zakres

1. `src/domain/quantity.ts`: czyste funkcje pomocnicze do odejmowania i porównywania ilości w tej samej jednostce.
2. `src/domain/shoppingList.ts`:
   - `ShoppingItem` dostaje `quantities: Quantity[]` (ilości jako liczby) i `hasUnspecifiedAmount: boolean`,
   - `splitByPantry(items: ShoppingItem[], pantry: string[])` zamiast zbioru kluczy. Pozycja z różnicą ma w `toBuy` nowe `quantities` i `amountText`, a reszta pól zostaje.
3. `src/domain/pantry.ts`: czysta funkcja `moveBoughtToPantry(pantry: string[], items: ShoppingItem[]): string[]` według zasady 6. Nowy tekst wpisu to dotychczasowa nazwa i `formatQuantities`. Zastępuje `addNamesToPantry`, jeśli nic innego jej nie używa.
4. `src/main.ts`: podłączenie obu funkcji. Format zapisu i kopii zapasowej się nie zmienia.
5. Testy: każda zasada i każdy przypadek brzegowy oraz brak zmian w danych wejściowych. Obecne testy dostosowujemy do nowych typów i sygnatur, ale sprawdzane zachowania zostają.

## Przypadki brzegowe

- Dwa dania, `500 g` i `300 g`, w domu `250g`: do kupienia `550 g`. Po odznaczeniu pierwszego: `50 g`.
- `1 kg` w przepisie, `250 g` w domu: do kupienia `750 g`.
- `500 g` w przepisie, `1 opak.` w domu: całość w „Masz w domu”.
- Ułamki (`0,1 + 0,2`, `1/3`) nie zostawiają resztek typu `0 g`. Porównujemy po zaokrągleniu do 3 miejsc.
- Powtórzony wpis w „Mam w domu” (np. ze starej kopii): liczy się pierwszy, jak w „Ugotowane”.
- Zmiana brakującej ilości zdejmuje odhaczenie (zasada z T13). Licznik na ikonie liczy pozycje z nowej listy.
- Nieudany zapis przy przenoszeniu niczego nie zmienia, jak dziś.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/quantity.ts`, `src/domain/quantity.test.ts`
- `src/domain/shoppingList.ts`, `src/domain/shoppingList.test.ts`
- `src/domain/pantry.ts`, `src/domain/pantry.test.ts`
- `src/ui/shoppingListView.test.ts`
- `src/main.ts`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] `250 g` w domu i `500 g` w przepisie: na liście `makaron 250 g`.
- [ ] Po odhaczeniu i przeniesieniu w domu jest `makaron 500 g`, a makaron przechodzi do „Masz w domu”.
- [ ] Przy `500 g` lub więcej w domu nie ma go na liście do kupienia.
- [ ] Wpisy bez ilości i z różnymi jednostkami działają jak dotąd.
- [ ] Samo otwarcie strony niczego nie zapisuje.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

- Ilości na karcie dań („Brakuje:” / „Masz wszystko”) i w filtrze „Tylko dania, do których mam wszystko”. To T27, zaraz po tym zadaniu. Do tego czasu karta porównuje same nazwy.
- Przeliczanie między rodzajami jednostek (np. szklanki na gramy).
- Odejmowanie zużytych ilości po „Ugotowane”.
