# T05 — Edycja i usuwanie dania

Gałąź: `t05-edycja-usuwanie`. Wymaga zmergowanego T04.

## Cel

Przy każdym daniu na karcie są dwa małe przyciski: „Edytuj” i „Usuń”. Edycja otwiera formularz w miejscu tej pozycji, a usuwanie wymaga potwierdzenia. Zmiany zapisują się w przeglądarce.

Przy okazji naprawiamy znaną drobnostkę: dodawanie dania ma działać także przez zwykłe `http://` (np. `http://192.168…` na telefonie), gdzie `crypto.randomUUID()` jest niedostępne.

## Zakres

1. `src/domain/dish.ts`. Dodaj:
   - `ingredientsToText(ingredients: string[]): string`, która łączy składniki przez `", "` (do wypełnienia formularza edycji),
   - `updateDish(dishes: Dish[], id: string, name: string, ingredientsText: string): Dish[] | { error: string }`. Działa jak `createDish` (pusta nazwa daje „Podaj nazwę dania.”), zachowuje `id` i kolejność. Nieznane `id` zwraca listę bez zmian,
   - `removeDish(dishes: Dish[], id: string): Dish[]`,
   - funkcje nie modyfikują przekazanej tablicy, tylko zwracają nową.
2. `src/domain/newId.ts`:
   - `newId(): string`. Używa `crypto.randomUUID()`, gdy jest dostępne. W przeciwnym razie składa id z `Date.now()` i `Math.random()` (np. `"id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)`).
   - `src/ui/addDishForm.ts` używa `newId()` zamiast `crypto.randomUUID()`.
3. `src/ui/menuView.ts`:
   - `renderMenu(container, dishes, emptyMessage?, actions?)`, gdzie `actions` ma postać `{ onEdit: (id: string) => void; onDelete: (id: string) => void }`,
   - gdy `actions` są podane, każde `article.dish` ma przyciski „Edytuj” i „Usuń” z `aria-label`, np. „Edytuj: Jajecznica”,
   - bez `actions` widok wygląda jak dotąd (dotychczasowe testy przechodzą).
4. `src/ui/editDishForm.ts`:
   - `renderEditDishForm(container: HTMLElement, dish: Dish, onSave: (name: string, ingredientsText: string) => string | null, onCancel: () => void): void`,
   - pola wypełnione aktualną nazwą i `ingredientsToText`, przyciski „Zapisz” i „Anuluj”, pola z `<label>`,
   - `onSave` zwraca komunikat błędu (pokazywany pod formularzem przez `textContent`) albo `null`, gdy się udało.
5. `src/main.ts`:
   - stan `editingId: string | null`; edytowana pozycja pokazuje formularz edycji zamiast nazwy i składników,
   - „Usuń” pyta `window.confirm('Usunąć „<nazwa>”?')`, a po potwierdzeniu usuwa danie, zapisuje i odświeża kartę,
   - zapis i anulowanie edycji zamykają formularz; wyszukiwarka i losowanie z T04 działają dalej.
6. `src/style.css`: małe, dyskretne przyciski akcji, które nie przytłaczają karty; formularz edycji spójny z formularzem dodawania.
7. Testy:
   - `src/domain/dish.test.ts`: `ingredientsToText`, `updateDish` (sukces, pusta nazwa, nieznane id, brak mutacji), `removeDish`,
   - `src/domain/newId.test.ts`: z `crypto.randomUUID` i bez niego (np. przez `vi.stubGlobal`); kolejne id są różne,
   - `src/ui/menuView.test.ts`: przyciski pojawiają się tylko z `actions`, kliknięcie wywołuje callback z właściwym `id`,
   - `src/ui/editDishForm.test.ts` (jsdom): wypełnione pola, zapis, błąd, anulowanie.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/dish.ts`, `src/domain/dish.test.ts`
- `src/domain/newId.ts`, `src/domain/newId.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/ui/editDishForm.ts`, `src/ui/editDishForm.test.ts`
- `src/ui/addDishForm.ts`, `src/ui/addDishForm.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Mogę zmienić nazwę i składniki dania. Zmiana zostaje po odświeżeniu strony.
- [ ] Pusta nazwa przy edycji pokazuje komunikat i nie zapisuje zmiany.
- [ ] „Usuń” pyta o potwierdzenie; po „Anuluj” danie zostaje.
- [ ] Dodawanie dania działa, gdy `crypto.randomUUID` jest niedostępne (test).
- [ ] Brak nowych zależności i brak `innerHTML`.
