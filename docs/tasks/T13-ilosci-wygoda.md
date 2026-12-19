# T13 — Ilości: podpowiedzi i odhaczenia

Gałąź: `t13-ilosci-wygoda`. Wymaga zmergowanego T12.

## Cel

1. Formularze podpowiadają, jak wpisać ilość.
2. Gdy potrzebna ilość kupionej rzeczy się zmieni, odhaczenie znika. Inaczej łatwo przeoczyć, że trzeba dokupić.

## Zakres

1. `src/ui/addDishForm.ts` i `src/ui/editDishForm.ts`: pod polem składników krótka podpowiedź „Ilość jest opcjonalna, np. mąka 500 g, mleko 0,5 l, jajka 3”, powiązana z polem przez `aria-describedby`. Etykiety pól bez zmian.
2. `src/ui/customItemForm.ts`: `placeholder` „np. kawa, woda 6 szt.”.
3. `src/domain/shoppingList.ts`: `dropChangedBought(bought: string[], before: ShoppingItem[], after: ShoppingItem[]): string[]`: usuwa odhaczenia pozycji, które są na obu listach, ale mają inny `amountText`. Bez mutacji.
4. `src/main.ts`: każda zmiana listy (zaznaczenie dania, edycja, usunięcie, wczytanie kopii, dopisanie i usunięcie własnej pozycji) stosuje `dropChangedBought`, a potem `keepListed`. Samo odhaczanie i otwarcie strony nie usuwają odhaczeń.
5. `src/style.css`: styl podpowiedzi (mniejsza, szara).
6. Testy nowej funkcji i podpowiedzi.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/shoppingList.ts`, `src/domain/shoppingList.test.ts`
- `src/ui/addDishForm.ts`, `src/ui/addDishForm.test.ts`
- `src/ui/editDishForm.ts`, `src/ui/editDishForm.test.ts`
- `src/ui/customItemForm.ts`, `src/ui/customItemForm.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Mąka 500 g odhaczona, potem zaznaczam drugie danie z mąką 250 g: jest 750 g i pozycja nie jest odhaczona.
- [ ] Składnik bez ilości zostaje odhaczony, gdy zaznaczę drugie danie z tym składnikiem, także bez ilości.
- [ ] Odhaczenia innych pozycji zostają; odświeżenie strony niczego nie odznacza.
- [ ] Brak nowych zależności i brak `innerHTML`.
