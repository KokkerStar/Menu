# T36 — Porcje i podpowiedzi produktów

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t36-porcje-i-podpowiedzi`. Wymaga zmergowanego T35.

## Cel

Widzę kalorie jednej porcji, a przy wpisywaniu dania mogę wybrać produkt ze słownika.

## Zasady

1. Danie ma opcjonalną liczbę porcji: `servings?: number`, całkowitą od 1 do 50. Puste pole oznacza „nie podano”.
2. Z liczbą porcji karta zaczyna od porcji: „Porcja: 420 kcal (całe danie: 1680 kcal, porcje: 4)”. Bez niej zostaje linia z T35. Białko, tłuszcz i węglowodany też są wtedy na porcję.
3. Niepełna suma zostaje niepełna: „Porcja: co najmniej 210 kcal”.
4. Dzielimy pełną wartość całego dania i dopiero wynik zaokrąglamy.
5. **Porcje nie zmieniają listy zakupów ani planu.** Składniki nadal dotyczą całego przepisu.
6. Klucz `menu.dishes.v1` zostaje. Dania bez porcji wczytują się jak dotąd. Błędna wartość porcji jest pomijana, a danie zostaje.
7. Pod polem składników w dodawaniu i edycji jest pole „Dodaj ze słownika” z podpowiedziami. Wybór dopisuje pierwszą „nazwę w przepisach”, a gdy jej nie ma, nazwę produktu. Ilość dopisuję sam. Przy pustym słowniku pola nie ma.
8. Dopisanie nie zmienia tekstu, który już jest w polu, i zachowuje przecinki między składnikami.

## Zakres

1. `src/domain/dish.ts`: `servings` w tworzeniu i edycji oraz dopisanie składnika do tekstu.
2. `src/domain/nutrition.ts`: wartości na porcję i teksty.
3. `src/storage/dishStorage.ts`: odczyt i zapis porcji.
4. `src/ui/addDishForm.ts`, `src/ui/editDishForm.ts`: pole „Liczba porcji (opcjonalnie)” i „Dodaj ze słownika”. Szkic edycji (T07) obejmuje porcje.
5. `src/main.ts`, `src/style.css`: podłączenie.
6. Testy zasad i przypadków brzegowych.

## Przypadki brzegowe

- Porcje `0`, `2,5`, `51` i `abc`: błąd przy polu, a reszta formularza zostaje.
- Usunięcie liczby porcji przy edycji wraca do linii „Całe danie”.
- 1000 kcal na 3 porcje: 333 kcal.
- Składniki zakończone przecinkiem, nową linią albo puste: dopisanie nie tworzy pustej pozycji.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/dish.ts`, `src/domain/nutrition.ts`, `src/storage/dishStorage.ts` i ich testy
- `src/ui/addDishForm.ts`, `src/ui/editDishForm.ts` i ich testy
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Porcje zostają po odświeżeniu, a stare dania wczytują się bez zmian.
- [ ] Lista zakupów jest taka sama przed ustawieniem porcji i po nim.
- [ ] Pliki w `src/ui/` (poza testami) nie importują z `src/storage/`.
- [ ] Obsługa klawiaturą, brak poziomego przewijania przy 360 px, nowych zależności i `innerHTML`.

## Poza zakresem

Skalowanie przepisu do liczby osób, porcje w planie tygodnia.
