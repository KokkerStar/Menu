# T15 — Co ugotuję z tego, co mam

Gałąź: `t15-co-ugotuje`. Wymaga zmergowanego T14.

## Cel

Na karcie widzę przy każdym daniu, czego mi brakuje, i mogę pokazać tylko dania, do których mam wszystko. „Wylosuj danie” losuje wtedy z tych dań.

## Zakres

1. `src/domain/pantry.ts`:
   - `missingIngredients(dish: Dish, keys: Set<string>): string[]`: nazwy brakujących składników, bez ilości i powtórzeń, w kolejności z dania,
   - `canCook(dish: Dish, keys: Set<string>): boolean`: `true`, gdy danie ma co najmniej jeden składnik i niczego nie brakuje.
2. `src/ui/menuView.ts`: opcjonalny 6. parametr `availability?: (dish: Dish) => string | null`; tekst trafia do `<p class="dish-availability">` pod składnikami. Bez parametru widok się nie zmienia.
3. `src/main.ts`:
   - tekst: „Masz wszystko” albo „Brakuje: <składniki>”. Nie pokazuje się, gdy lista „Mam w domu” jest pusta lub danie nie ma składników,
   - pod wyszukiwarką checkbox „Tylko dania, do których mam wszystko”, widoczny, gdy lista „Mam w domu” nie jest pusta. Po opróżnieniu tej listy filtr sam się wyłącza,
   - filtr działa razem z wyszukiwarką i losowaniem; nie jest zapisywany,
   - gdy filtr nic nie znajdzie: „Do żadnego dania nie masz wszystkich składników.”,
   - dopisanie lub usunięcie rzeczy z domu odświeża kartę bez utraty szkicu edycji i tekstu w formularzach.
4. `src/ui/availabilityFilter.ts`: checkbox z etykietą, sterowany z `main.ts`.
5. `src/style.css`: „Masz wszystko” wyróżnione, „Brakuje” dyskretne; informację niesie tekst, nie sam kolor.
6. Testy funkcji, widoku i filtra.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/pantry.ts`, `src/domain/pantry.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/ui/availabilityFilter.ts`, `src/ui/availabilityFilter.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Mając jajka, masło, szczypiorek, sól i pieprz, widzę „Masz wszystko” przy jajecznicy, a przy naleśnikach czego brakuje.
- [ ] Z włączonym filtrem losowanie wybiera tylko dania, do których mam wszystko.
- [ ] Przy pustej liście „Mam w domu” karta wygląda jak przed T15.
- [ ] Brak nowych zależności i brak `innerHTML`.
