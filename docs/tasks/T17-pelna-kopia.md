# T17 — Pełna kopia zapasowa

Gałąź: `t17-pelna-kopia`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Plik kopii obejmuje wszystko: dania, „Mam w domu” i listę zakupów. Po wyczyszczeniu przeglądarki albo na nowym telefonie odzyskuję cały stan. Stare pliki kopii nadal działają.

## Format pliku (wersja 2)

```json
{
  "app": "menu",
  "version": 2,
  "dishes": [{ "id": "…", "name": "…", "ingredients": ["…"] }],
  "pantry": ["mąka 1 kg"],
  "shopping": { "dishIds": ["…"], "bought": ["…"], "custom": ["…"] }
}
```

Klucze w `localStorage` i ich format się nie zmieniają. Nazwa pliku zostaje bez zmian.

## Zakres

1. `src/domain/backup.ts` (czyste funkcje):
   - `BackupData = { dishes: Dish[]; pantry: string[]; shopping: { dishIds: string[]; bought: string[]; custom: string[] } }`,
   - `createBackup(data: BackupData): string`: zawsze wersja 2, z wcięciami,
   - `parseBackup(text: string): { version: 1; dishes: Dish[] } | ({ version: 2 } & BackupData) | { error: string }`: nie rzuca wyjątków. Zasady dla dań są takie jak dotąd. W wersji 2 brak `pantry` lub `shopping` albo pole, które nie jest listą napisów, daje błąd „To nie jest poprawny plik kopii Menu.”. Inna wersja niż 1 i 2 też daje ten błąd. Puste listy są poprawne,
   - puste napisy (po `trim`) i dokładne powtórzenia w `pantry` i `shopping` są pomijane, kolejność zostaje.
2. `src/storage/saveAllOrNothing.ts`:
   - `saveAllOrNothing(storage: Storage, keys: string[], write: () => void): boolean`,
   - zapamiętuje surowe wartości `keys`, uruchamia `write` i zwraca `true`. Gdy coś rzuci wyjątek, najpierw usuwa wszystkie `keys`, potem przywraca wartości, które istniały, i zwraca `false`. Sama nie rzuca wyjątków.
3. `src/ui/backupPanel.ts`: pod nagłówkiem krótki opis „Kopia obejmuje dania, „Mam w domu” i listę zakupów.”. Reszta bez zmian.
4. `src/main.ts`:
   - eksport: aktualny stan dań (wszystkich, także ukrytych), „Mam w domu” i listy zakupów,
   - import, plik w wersji 2: `window.confirm('Wczytać kopię? Obecne dania (<N>), „Mam w domu” (<K>) i lista zakupów zostaną zastąpione danymi z pliku (dania: <M>, w domu: <L>).')`. Wszystkie trzy części są zastępowane. Wybrane dania przechodzą przez `keepExisting`, a odhaczenia przez `keepListed` na rzeczach do kupienia. Komunikat: „Wczytano dania: <M>, w domu: <L>, lista zakupów.”,
   - import, plik w wersji 1: pytanie jak dotąd, zastępowane są tylko dania. „Mam w domu” i własne pozycje zostają, a lista zakupów dopasowuje się do nowych dań jak dotąd. Komunikat: „Wczytano dania: <M>. Starsza kopia zawiera tylko dania.”,
   - w obu przypadkach zapis idzie przez `saveAllOrNothing`, a stan w pamięci zmienia się dopiero po udanym zapisie. Błąd: „Nie udało się zapisać danych w przeglądarce.” i nic się nie zmienia,
   - rezygnacja w pytaniu niczego nie zmienia,
   - po wczytaniu odświeżają się karta, lista zakupów, panel „Mam w domu” i filtr dostępności, a edycja dania się zamyka. Tekst wpisany w pozostałych formularzach zostaje.
5. `src/style.css`: styl opisu, dyskretny.
6. `README.md`: jeśli opisuje kopię zapasową, popraw opis, że obejmuje wszystkie dane.
7. Testy:
   - `backup.test.ts`: zapis i odczyt dają te same dane (też puste listy i polskie znaki), plik w wersji 1, każdy rodzaj błędu w wersji 2, pomijanie pustych i powtórzonych napisów. Dotychczasowe testy można dostosować do nowych typów, bez usuwania sprawdzanych przypadków,
   - `saveAllOrNothing.test.ts`: sukces, błąd przy każdym kolejnym zapisie, klucz, którego wcześniej nie było,
   - `backupPanel.test.ts`: opis.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/backup.ts`, `src/domain/backup.test.ts`
- `src/storage/saveAllOrNothing.ts`, `src/storage/saveAllOrNothing.test.ts`
- `src/ui/backupPanel.ts`, `src/ui/backupPanel.test.ts`
- `src/main.ts`, `src/style.css`, `README.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Kopia wczytana w pustej przeglądarce odtwarza dania, „Mam w domu”, wybrane dania, odhaczenia i własne pozycje, także po odświeżeniu.
- [ ] Stary plik (wersja 1) wczytuje dania i nie rusza „Mam w domu” ani własnych pozycji.
- [ ] Zły plik, rezygnacja i błąd zapisu niczego nie zmieniają, ani na stronie, ani w `localStorage`.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Łączenie danych z pliku z obecnymi, wybór części do wczytania, automatyczna kopia, synchronizacja między urządzeniami.
