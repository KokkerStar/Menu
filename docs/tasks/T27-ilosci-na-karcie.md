# T27 — Karta dań i filtr uwzględniają ilości

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t27-ilosci-na-karcie`. Wymaga zmergowanego T26.

## Cel

Przepis wymaga `makaron 500 g`, w domu jest `makaron 250 g`. Karta pokazuje „Brakuje: makaron 250 g” zamiast „Masz wszystko”, a filtr „Tylko dania, do których mam wszystko” ukrywa to danie. Karta i lista zakupów liczą braki tak samo.

## Zasady

1. Każde danie porównujemy z całym zapasem **osobno**, bez względu na to, które dania są wybrane na listę zakupów.
2. Ilości składnika powtórzonego w jednym daniu sumujemy, a potem raz odejmujemy zapas.
3. Składnika nie ma w domu: w „Brakuje:” jest sama nazwa, jak dziś („Brakuje: masło”).
4. Składnik jest w domu, ale jest go za mało: w „Brakuje:” jest nazwa i brakująca ilość („Brakuje: makaron 250 g”).
5. W domu jest tyle samo lub więcej: składnika nie brakuje.
6. **Bezpieczny fallback:** brak ilości po którejś stronie, inne jednostki lub kilka jednostek naraz działają jak dziś. Wystarczy, że nazwa jest w „Mam w domu”, a składnika nie brakuje.
7. „Masz wszystko” i filtr: danie ma co najmniej jeden składnik i niczego nie brakuje według zasad 1–6.

## Zakres

1. `src/domain/pantry.ts`:
   - `missingIngredients(dish: Dish, pantry: string[]): string[]` i `canCook(dish: Dish, pantry: string[]): boolean` przyjmują wpisy z domu zamiast zbioru kluczy,
   - brakującą ilość liczą `buildShoppingList` i `splitByPantry` z T26. Nie powstaje drugi sposób odejmowania,
   - `canCook` korzysta z `missingIngredients`, żeby „Masz wszystko” i „Brakuje:” nigdy sobie nie przeczyły,
   - `pantryKeys` znika, jeśli nic jej już nie używa.
2. `src/main.ts`: karta i filtr przekazują `pantry`. Teksty, wygląd i format zapisu się nie zmieniają.
3. Testy: każda zasada i każdy przypadek brzegowy, które dotyczą funkcji, oraz brak zmian w danych wejściowych. Obecne testy dostosowujemy do nowych sygnatur, ale sprawdzane zachowania zostają.

## Przypadki brzegowe

- `0,5 kg` w przepisie i `250g` w domu: „Brakuje: makaron 250 g”.
- `500 g` w przepisie, a w domu `makaron` bez ilości albo `makaron 1 opak.`: makaronu nie brakuje.
- `makaron` bez ilości w przepisie i `250 g` w domu: makaronu nie brakuje.
- Danie z `makaron 200 g` i `makaron 100 g`, w domu `250 g`: „Brakuje: makaron 50 g”, jeden raz.
- Kilka braków: kolejność jak w przepisie, np. „Brakuje: masło, makaron 250 g”.
- Dwa dania po `300 g`, w domu `500 g`: każde osobno ma „Masz wszystko”. Gdy oba są wybrane, na liście zakupów jest `makaron 100 g`. To celowe, bo karta odpowiada na pytanie „czy mogę ugotować to danie”.
- Ręcznie dopisane pozycje z listy zakupów nie wpływają na kartę.
- Danie bez składników: bez „Masz wszystko” i ukryte przez filtr, jak dziś.
- Ułamki nie zostawiają resztek typu `0 g`, jak w T26.
- Zmiana „Mam w domu” (dopisanie, usunięcie, „Przenieś kupione do domu”, „Ugotowane”) od razu odświeża kartę i filtr. Losowanie nadal wybiera tylko z widocznych dań.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/pantry.ts`, `src/domain/pantry.test.ts`
- `src/main.ts`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] `250 g` w domu i `500 g` w przepisie: karta pokazuje „Brakuje: makaron 250 g”, a filtr ukrywa danie.
- [ ] Po odhaczeniu i „Przenieś kupione do domu” danie ma „Masz wszystko” i filtr je pokazuje.
- [ ] Wpisy bez ilości i z różnymi jednostkami działają jak dotąd.
- [ ] Gdy na listę zakupów wybrane jest jedno danie i nie ma ręcznie dopisanych pozycji, „Brakuje:” i lista do kupienia zawierają te same składniki.
- [ ] Przycisk „Ugotowane” pojawia się przy tych samych daniach co dotąd.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

- Pokazywanie ilości przy składnikach, których w ogóle nie ma w domu.
- Przeliczanie między rodzajami jednostek (np. szklanki na gramy).
- Odejmowanie zużytych ilości po „Ugotowane”.
- Błędy zapisu na karcie dań (zaznaczanie na listę, usuwanie dania).
