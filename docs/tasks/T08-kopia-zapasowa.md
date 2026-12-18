# T08 — Kopia zapasowa dań (plik JSON)

Gałąź: `t08-kopia-zapasowa`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Mogę pobrać wszystkie dania do pliku i wczytać je z pliku, np. żeby przenieść kartę z komputera na telefon albo odzyskać ją po wyczyszczeniu przeglądarki.

## Format pliku

```json
{
  "app": "menu",
  "version": 1,
  "dishes": [{ "id": "…", "name": "…", "ingredients": ["…"] }]
}
```

Nazwa pliku: `menu-kopia-RRRR-MM-DD.json` (data lokalna).

## Zakres

1. `src/domain/dish.ts`: przenieś tu `isDish(value: unknown): value is Dish` z `src/storage/dishStorage.ts` i wyeksportuj. `dishStorage.ts` importuje tę funkcję, a jego zachowanie się nie zmienia.
2. `src/domain/backup.ts` (czyste funkcje):
   - `createBackup(dishes: Dish[]): string`: JSON w formacie powyżej, z wcięciami,
   - `parseBackup(text: string): Dish[] | { error: string }`: nie rzuca wyjątków. Zwraca błąd „To nie jest poprawny plik kopii Menu.”, gdy JSON jest uszkodzony, `app` lub `version` się nie zgadza, któreś danie ma zły format lub pustą nazwę (po `trim`) albo `id` się powtarzają. Pusta lista dań jest poprawna. Wynik zawiera tylko pola `id`, `name`, `ingredients`,
   - `backupFileName(date: Date): string`.
3. `src/ui/backupPanel.ts`:
   - `renderBackupPanel(container: HTMLElement, handlers: { onExport: () => void; onImport: (text: string) => string | null }): void`,
   - nagłówek „Kopia zapasowa”, przycisk „Pobierz kopię” i przycisk „Wczytaj kopię”, który otwiera ukryty `<input type="file" accept=".json,application/json">`,
   - po wybraniu pliku jego tekst trafia do `onImport`, a zwrócony komunikat (gdy nie jest `null`) pokazuje się w elemencie `role="status"` przez `textContent`; `null` czyści komunikat,
   - gdy pliku nie da się odczytać: „Nie udało się odczytać pliku.”,
   - po każdej próbie wartość pola pliku jest czyszczona, żeby dało się wybrać ten sam plik ponownie.
4. `src/ui/downloadTextFile.ts`: `downloadTextFile(fileName: string, text: string): void` (Blob, tymczasowy link z `download`, potem zwolnienie adresu URL).
5. `src/main.ts`:
   - panel jest na dole strony, pod formularzem dodawania,
   - eksport obejmuje **wszystkie** dania, także ukryte przez wyszukiwarkę,
   - import: najpierw `parseBackup`; błąd zwracamy jako komunikat i nic nie zmieniamy,
   - poprawny plik: `window.confirm('Wczytać kopię? Obecne dania (<N>) zostaną zastąpione daniami z pliku (<M>).')`. Rezygnacja nic nie zmienia (zwraca `null`),
   - po potwierdzeniu najpierw zapis przez `saveDishes`, potem podmiana listy, wyzerowanie `editingId` i `editDraft`, odświeżenie karty i komunikat „Wczytano dania: <M>.”. Gdy zapis rzuci wyjątek, lista zostaje bez zmian, a komunikat to „Nie udało się zapisać dań w przeglądarce.”.
6. `src/style.css`: panel spójny z kartą, ale mniej wyraźny niż formularz dodawania; wygodny od 360 px.
7. Testy:
   - `src/domain/backup.test.ts`: zapis i odczyt dają te same dania (także pustą listę i polskie znaki), każdy rodzaj błędnego pliku, nazwa pliku z datą,
   - `src/ui/backupPanel.test.ts` (jsdom): eksport, przekazanie tekstu pliku, komunikat, błąd odczytu, czyszczenie pola,
   - `src/domain/dish.test.ts`: testy `isDish`,
   - dotychczasowe testy `dishStorage` przechodzą bez zmian.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/dish.ts`, `src/domain/dish.test.ts`
- `src/domain/backup.ts`, `src/domain/backup.test.ts`
- `src/storage/dishStorage.ts`
- `src/ui/backupPanel.ts`, `src/ui/backupPanel.test.ts`
- `src/ui/downloadTextFile.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Pobrany plik wczytany w innej przeglądarce odtwarza te same dania w tej samej kolejności i zostają one po odświeżeniu.
- [ ] Zły plik pokazuje komunikat i nie zmienia dań.
- [ ] Rezygnacja w okienku potwierdzenia nie zmienia dań.
- [ ] Eksport przy wpisanym wyszukiwaniu zawiera wszystkie dania.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Łączenie dań z pliku z obecnymi, automatyczna kopia, synchronizacja między urządzeniami.
