# T11 — Własne pozycje na liście zakupów

Gałąź: `t11-wlasne-pozycje`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Dopisuję do listy zakupów rzeczy, które nie są składnikami dań, np. „papier toaletowy”. Odhaczam je tak samo jak składniki i mogę je usunąć z listy.

## Zakres

1. `src/domain/shoppingList.ts` (czyste funkcje, bez mutacji wejścia):
   - `ShoppingItem` dostaje pole `isCustom: boolean`,
   - `buildShoppingList(dishes, selectedIds, custom: string[] = [])`: najpierw składniki dań (jak dotąd), potem własne pozycje w kolejności dopisania. Gdy własna pozycja ma ten sam `key` co składnik, jest to jeden wiersz na miejscu składnika, z nazwami dań i `isCustom: true`,
   - `addCustom(custom: string[], text: string, items: ShoppingItem[]): { custom: string[]; added: number } | { error: string }`:
     - dzieli tekst przez `parseIngredients`, więc można dopisać kilka rzeczy po przecinku,
     - pusty tekst daje błąd „Wpisz, co chcesz kupić.”,
     - pomija rzeczy, które już są na liście (porównanie przez `ingredientKey`); gdy wszystkie już są, błąd „To już jest na liście.”,
   - `removeCustom(custom: string[], key: string): string[]`.
2. `src/storage/shoppingStorage.ts`:
   - format pod tym samym kluczem: `{ "dishIds": string[], "bought": string[], "custom": string[] }`,
   - każde pole jest czytane niezależnie: brakujące lub uszkodzone daje `[]` i nie kasuje pozostałych,
   - dane zapisane przez T09 i T10 wczytują się poprawnie.
3. `src/ui/shoppingListView.ts`:
   - własna pozycja (`isCustom`) ma przycisk „Usuń” z `aria-label` „Usuń z listy: <nazwa>”, poza `<label>` checkboxa; nowa obsługa `onRemoveCustom: (key: string) => void`,
   - „Wybrane dania: <N>” pokazuje się tylko, gdy N > 0,
   - „Wyczyść listę” jest widoczny, gdy wybrano danie **lub** jest własna pozycja,
   - pusta lista bez wybranych dań: „Zaznacz dania na karcie albo dopisz coś poniżej.”. Komunikat „Wybrane dania nie mają składników.” zostaje, gdy wybrano dania, ale lista jest pusta.
4. `src/ui/customItemForm.ts`: `renderCustomItemForm(container: HTMLElement, onAdd: (text: string) => string | null): void`:
   - jednowierszowe pole z `<label>` „Dopisz do listy” i przycisk „Dopisz”; Enter też dodaje,
   - `onAdd` zwraca komunikat błędu (pokazywany przez `textContent`, `role="alert"`, tekst w polu zostaje) albo `null` (pole się czyści, fokus zostaje w polu).
5. `src/main.ts`:
   - panel ma dwa osobne kontenery: lista i pod nią formularz. Formularz renderuje się raz, więc odświeżenie listy nie kasuje wpisywanego tekstu,
   - dopisanie: najpierw zapis, potem zmiana stanu. Gdy zapis rzuci wyjątek, lista zostaje bez zmian, a komunikat to „Nie udało się zapisać listy w przeglądarce.”,
   - usunięcie własnej pozycji, która jest też składnikiem wybranego dania, zostawia ją jako składnik i zachowuje odhaczenie,
   - „Wyczyść listę” usuwa też własne pozycje i pyta: `Wyczyścić całą listę zakupów, razem z dopisanymi rzeczami? Dania na karcie zostaną.`,
   - usunięcie dania i wczytanie kopii zapasowej nie ruszają własnych pozycji,
   - przy starcie nic nie jest zapisywane.
6. `src/style.css`: formularz w jednym wierszu (pole i przycisk) od 360 px, elementy klikalne co najmniej 44 px wysokości, przycisk „Usuń” dyskretny.
7. Testy dla wszystkich nowych funkcji, formularza i widoku, w tym odczyt formatów z T09 i T10.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/shoppingList.ts`, `src/domain/shoppingList.test.ts`
- `src/storage/shoppingStorage.ts`, `src/storage/shoppingStorage.test.ts`
- `src/ui/shoppingListView.ts`, `src/ui/shoppingListView.test.ts`
- `src/ui/customItemForm.ts`, `src/ui/customItemForm.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] „papier toaletowy, kawa” dopisuje dwie pozycje; zostają po odświeżeniu strony, razem z odhaczeniami.
- [ ] Można używać listy bez zaznaczania żadnego dania.
- [ ] Dopisanie czegoś, co już jest na liście, pokazuje komunikat i nie tworzy drugiej pozycji.
- [ ] Zaznaczenie dania w trakcie wpisywania nie kasuje tekstu w polu.
- [ ] Wybór i odhaczenia zapisane przed T11 nie giną.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Ilości, edycja własnej pozycji, stała lista „zawsze kupuję”, własne pozycje w kopii zapasowej.
