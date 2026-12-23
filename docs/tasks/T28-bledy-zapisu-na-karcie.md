# T28 — Błędy zapisu na karcie dań

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t28-bledy-zapisu-na-karcie`. Wymaga zmergowanego T27.

## Cel

Gdy przeglądarka nie może zapisać danych, karta dań mówi o tym wprost i pokazuje stan, który naprawdę jest zapisany.

## Problem

Trzy miejsca w `src/main.ts` najpierw zmieniają stan w pamięci, a dopiero potem zapisują. Nikt nie obsługuje błędu zapisu:

- **„Na listę zakupów”:** zaznaczenie zostaje na ekranie, lista się nie odświeża, a po odświeżeniu strony zaznaczenie znika.
- **„Usuń”:** danie widać na karcie, choć w pamięci już go nie ma. Po odświeżeniu wraca.
- **„Zapisz” w edycji:** nic się nie dzieje i nie ma komunikatu, a zmiana po odświeżeniu znika.

Usunięcie i edycja zapisują dania i listę zakupów osobno, więc błąd przy drugim zapisie zostawia dane zapisane w połowie.

Dodawanie dania, „Ugotowane” oraz okna zakupów i „Mam w domu” już obsługują błąd zapisu.

## Zasady

1. Najpierw liczymy nowy stan, potem go zapisujemy, a pamięć i ekran zmieniamy dopiero po udanym zapisie.
2. Usunięcie i edycja zapisują dania i listę zakupów razem, przez istniejące `saveAllOrNothing`: albo zapisuje się wszystko, albo nic.
3. Nieudane zaznaczenie lub odznaczenie: pole wraca do poprzedniego stanu. Lista zakupów, odhaczenia i licznik się nie zmieniają. Przy daniu jest „Nie udało się zapisać listy w przeglądarce.”. Fokus zostaje na tym polu.
4. Nieudane usunięcie: danie zostaje na karcie, razem z zaznaczeniem. Przy daniu jest „Nie udało się zapisać danych w przeglądarce.”. Fokus zostaje na „Usuń” tego dania.
5. Nieudany zapis edycji: formularz zostaje otwarty z wpisanym tekstem i pokazuje „Nie udało się zapisać danych w przeglądarce.”. Pole nazwy nie jest wtedy oznaczone jako błędne (`aria-invalid`), bo nazwa jest poprawna.
6. Komunikat przy daniu ma `role="alert"`. Na karcie jest najwyżej jeden naraz. Znika przy następnej próbie zaznaczenia lub usunięcia oraz po kliknięciu „Edytuj” albo „Ugotowane” przy dowolnym daniu.
7. Gdy zapis się udaje, wszystko działa jak dotąd, także fokus.

## Zakres

1. `src/ui/menuView.ts`: `renderMenu` dostaje opcjonalny błąd `{ dishId: string; message: string }` i pokazuje go wewnątrz tego dania przez `textContent`.
2. `src/ui/editDishForm.ts`: formularz odróżnia błąd zapisu od błędu w nazwie.
3. `src/main.ts`: trzy miejsca z opisu problemu według zasad 1–7. `syncShoppingList` znika, jeśli nic jej już nie używa.
4. `src/style.css`: odstęp komunikatu przy daniu, w stylu obecnych `.form-error`.
5. Testy widoku i formularza: komunikat tylko przy właściwym daniu, brak komunikatu bez błędu, tekst z HTML wstawiony bezpiecznie, błąd zapisu bez `aria-invalid`, błąd nazwy z `aria-invalid`. Zachowanie `main.ts` sprawdza Architekt w przeglądarce.

Format zapisu i kopii zapasowej się nie zmienia.

## Przypadki brzegowe

- Nie udaje się tylko zapis listy zakupów, a zapis dań się udaje: usunięcie i edycja cofają się w całości.
- Ponowna próba po odzyskaniu zapisu działa bez odświeżania strony, a komunikat znika.
- Otwarty szkic edycji innego dania i otwarty panel „Ugotowane” z zaznaczeniami zostają po nieudanym zaznaczeniu lub usunięciu.
- Danie z komunikatem ukryte przez wyszukiwarkę lub filtr: komunikat jest ukryty razem z nim.
- Anulowanie pytania „Usunąć…?” niczego nie zmienia i nie pokazuje błędu.

## Pliki, które wolno zmienić lub utworzyć

- `src/main.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/ui/editDishForm.ts`, `src/ui/editDishForm.test.ts`
- `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Przy zablokowanym zapisie zaznaczenie, usunięcie i edycja pokazują błąd, a po odświeżeniu strony widać to samo co przed nim (poza komunikatem i niezapisanym szkicem edycji).
- [ ] Przy zablokowanym zapisie samej listy zakupów dania w `localStorage` zostają bez zmian.
- [ ] Po odblokowaniu zapisu te same czynności działają i usuwają komunikat.
- [ ] Przy 360 px komunikat mieści się w karcie. Jest czytelny w jasnym i ciemnym motywie.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

- Ostrzeżenie o braku zapisu już przy otwarciu strony.
- Zmiany w oknach zakupów, „Mam w domu” i ustawień.
