# T25 — „Edytuj” i „Usuń” po prawej stronie nazwy dania

Gałąź: `t25-przyciski-dania`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Przyciski „Edytuj” i „Usuń” stoją w jednej linii z nazwą dania, także przy długiej nazwie. Dziś są w tym samym wierszu, ale długa nazwa spycha je pod spód.

## Zakres

`src/style.css`, style `.dish-header`, `.dish-name` i `.dish-actions`:

- nazwa zajmuje wolne miejsce i zawija się w swojej kolumnie, a przyciski zostają po prawej, na wysokości jej pierwszej linii,
- przyciski schodzą pod nazwę tylko wtedy, gdy zostałoby na nią mniej niż ok. `8rem`, np. przy mocno powiększonym tekście,
- bardzo długie słowo łamie się i nie rozpycha karty.

HTML, teksty, `aria-label` i kolejność fokusu się nie zmieniają, więc obecne testy zostają bez zmian. Układ sprawdza Architekt w przeglądarce.

## Pliki, które wolno zmienić lub utworzyć

- `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Przy 360 i 1280 px krótka i długa nazwa (np. „Makaron z kurczakiem i suszonymi pomidorami”) mają przyciski po prawej.
- [ ] Nic nie przewija się w bok, także przy nazwie z jednego długiego słowa i przy tekście 200%.
- [ ] Formularz edycji wygląda jak dotąd.

## Poza zakresem

Zmiana wyglądu lub wielkości przycisków, ikony zamiast tekstu.
