# T32 — Plan tygodnia w kopii zapasowej

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t32-plan-w-kopii`. Wymaga zmergowanego T31.

## Cel

Plik kopii znów obejmuje wszystko, razem z planem tygodnia. Stare pliki nadal działają.

## Zasady

1. Nowe kopie mają wersję 3: pola z wersji 2 i `"weekPlan": { "slots": { "mon-lunch": "<id dania>" } }`.
2. Wczytanie wersji 3 zastępuje dania, „Mam w domu”, listę zakupów i plan, wszystko w jednym zapisie. Pytanie i komunikat wymieniają też plan tygodnia.
3. Wczytanie wersji 1 i 2 działa jak dotąd: plan zostaje, a znikają z niego tylko dania, których już nie ma. Komunikat mówi, że starsza kopia nie zawiera planu.
4. Brak `weekPlan` lub `slots` w wersji 3, nieznane pole albo wartość inna niż napis: „To nie jest poprawny plik kopii Menu.” i nic się nie zmienia. Id dania, którego nie ma w pliku, jest pomijane.

## Zakres

1. `src/domain/backup.ts`: zapis wersji 3 i odczyt wersji 1–3.
2. `src/main.ts`: eksport i import planu przez `saveAllOrNothing`.
3. `src/ui/backupPanel.ts`: opis „Kopia obejmuje dania, „Mam w domu”, listę zakupów i plan tygodnia.”.
4. `README.md`: krótki opis planu tygodnia i tego, co obejmuje kopia.
5. Testy: zapis i odczyt dają te same dane (też pusty plan), wersje 1 i 2, każdy rodzaj błędu, pominięte id.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/backup.ts`, `src/domain/backup.test.ts`
- `src/ui/backupPanel.ts`, `src/ui/backupPanel.test.ts`
- `src/main.ts`, `README.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Kopia wczytana w pustej przeglądarce odtwarza też plan tygodnia i wynikającą z niego listę zakupów.
- [ ] Pliki w wersji 1 i 2 wczytują się i nie kasują planu.
- [ ] Zły plik, rezygnacja i błąd zapisu niczego nie zmieniają.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Kilka zapisanych planów, udostępnianie samego planu.
