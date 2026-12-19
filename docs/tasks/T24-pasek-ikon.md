# T24 — Karta dań jako główny ekran, narzędzia w pasku ikon

Gałąź: `t24-pasek-ikon`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Na głównym ekranie jest tylko karta dań: wyszukiwarka, filtr, losowanie i lista dań. Dodawanie, zakupy, „Mam w domu” i ustawienia otwierają się z ikon w nagłówku.

## Zakres

1. `src/ui/icons.ts`: `createPlusIcon`, `createListIcon`, `createFridgeIcon` w stylu obecnej zębatki (`createElementNS`, `currentColor`, `aria-hidden="true"`, `focusable="false"`).
2. `src/ui/headerActions.ts`: pasek przycisków w nagłówku.
   - Kolejność i nazwy (`aria-label` oraz taki sam `title`): „Dodaj danie”, „Lista zakupów”, „Mam w domu”, „Ustawienia”. Każdy ma `aria-haspopup="dialog"` i pole klikalne co najmniej 44×44 px.
   - Licznik na ikonie listy: liczba rzeczy do kupienia. Przy zerze ukryty, powyżej 99 pokazuje „99+”. Ma `aria-hidden`, a pełną liczbę podaje nazwa przycisku: „Lista zakupów, do kupienia: <N>”. Przy zerze nazwa to „Lista zakupów”.
   - Widok dostaje tylko liczbę i funkcje otwierające. Zmiana licznika aktualizuje przycisk w miejscu, nie tworzy go od nowa.
3. `src/domain/shoppingList.ts`: czysta funkcja `countToBuy(toBuy: ShoppingItem[], bought: string[]): number`, czyli pozycje do kupienia, które nie są odhaczone.
4. Nagłówek: „Menu” po lewej, ikony po prawej. Przy 360 px wszystko w jednym wierszu. Przy powiększonym tekście pasek może przejść do drugiego wiersza.
5. Okna „Lista zakupów” (`id` `shopping-dialog`) i „Mam w domu” (`id` `pantry-dialog`) z `createDialog`:
   - na górze przycisk „Dopisz do listy” / „Dopisz do domu”, pod nim obecna zawartość ze wszystkimi funkcjami. Przycisk dostaje fokus po otwarciu,
   - `renderShoppingList` i `renderPantry` nie tworzą już własnego nagłówka `h2`, bo jest nim tytuł okna. „Wyczyść listę” zostaje,
   - przycisk dopisywania otwiera obecne okno dopisywania nad oknem listy. `Esc`, ✕ i kliknięcie w tło zamykają tylko górne okno, a fokus wraca na przycisk dopisywania. Lista pod spodem jest już zaktualizowana,
   - po usunięciu pozycji fokus trafia na „Usuń” następnej pozycji, a gdy jej nie ma, poprzedniej. Gdy nie ma żadnej, oraz po wyczyszczeniu lub przeniesieniu kupionych, fokus trafia na przycisk dopisywania.
6. Z głównego ekranu znikają duży przycisk „+ Dodaj danie” i dolne karty „Lista zakupów” i „Mam w domu”. „Dodano danie: <nazwa>.” pojawia się pod nagłówkiem karty.
7. `src/ui/menuView.ts`: tekst pustej karty „Karta jest pusta — kliknij + u góry i dodaj pierwsze danie.”.
8. `src/style.css`: pasek, licznik i okna; czytelne w obu motywach i we wszystkich kolorach akcentu, bez literałów kolorów poza blokami motywów; usunięte nieużywane style.
9. Testy: ikony, pasek (kolejność, nazwy, licznik 0 / 3 / 100), `countToBuy`, dwa okna jedno nad drugim, brak własnych nagłówków, tekst pustej karty. Pozostałe sprawdzane przypadki zostają.

Dane i zapis nadal łączy `main.ts`, UI nie zna `storage/`. Format danych i kopii się nie zmienia.

## Przypadki brzegowe

- Licznik odświeża się po każdej zmianie: wybór dania, odhaczenie, dopisanie, „Mam w domu”, „Ugotowane”, edycja i usunięcie dania, wczytanie kopii.
- Długa lista przewija się wewnątrz okna, a tytuł i ✕ pozostają widoczne.
- Błąd zapisu pokazuje się w otwartym oknie i niczego nie zmienia.
- Zmiany w oknie od razu odświeżają kartę pod spodem. Szkic edycji dania i teksty w formularzach zostają.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/shoppingList.ts`, `src/domain/shoppingList.test.ts`
- `src/ui/headerActions.ts`, `src/ui/headerActions.test.ts`
- `src/ui/icons.ts`, `src/ui/icons.test.ts`
- `src/ui/dialog.ts`, `src/ui/dialog.test.ts`
- `src/ui/shoppingListView.ts`, `src/ui/shoppingListView.test.ts`
- `src/ui/pantryView.ts`, `src/ui/pantryView.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Na głównym ekranie są tylko nagłówek i karta dań.
- [ ] Przy 360 px tytuł i cztery ikony są w jednym wierszu. Przy 360 i 1280 px nic nie przewija się w bok, także w oknach.
- [ ] Każde okno da się otworzyć, obsłużyć i zamknąć samą klawiaturą, a fokus wraca na jego ikonę.
- [ ] `Esc` w oknie dopisywania zamyka tylko to okno.
- [ ] Wszystkie funkcje zakupów i „Mam w domu” działają jak dotąd, a przy starcie nic nie jest zapisywane.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Dolny pasek nawigacji, kategorie dań, przenoszenie edycji dania do okna.
