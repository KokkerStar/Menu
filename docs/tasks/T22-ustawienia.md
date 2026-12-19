# T22 — Ustawienia pod zębatką

Gałąź: `t22-ustawienia`. Wymaga zmergowanego T21.

## Cel

Zębatka w nagłówku otwiera okno „Ustawienia”. Kopia zapasowa jest w nim, a nie na dole strony.

## Zakres

1. `src/ui/icons.ts`: `createGearIcon(): SVGSVGElement`, ikona zębatki tworzona przez `createElementNS`, w kolorze tekstu (`currentColor`), `aria-hidden="true"`.
2. `src/main.ts`:
   - przycisk zębatki w prawym górnym rogu nagłówka karty, co najmniej 44×44 px, `aria-label="Ustawienia"`, `aria-haspopup="dialog"`. Tytuł „Menu” zostaje na środku,
   - okno „Ustawienia” z `createDialog` (T21), w nim sekcja „Kopia zapasowa”. Sekcja z dołu strony znika. Początkowy fokus: „Pobierz kopię”.
3. `src/ui/backupPanel.ts`: nagłówek sekcji `h3` (tytułem okna jest `h2`) oraz czyszczenie komunikatu przy ponownym otwarciu okna. Przyciski, teksty, walidacja, pytanie o zgodę i format pliku bez zmian.
4. Po wczytaniu kopii okno zostaje otwarte i pokazuje wynik, a strona pod spodem jest odświeżona.
5. `src/style.css`: zębatka i okno ustawień; bez poziomego przewijania od 360 px.
6. `README.md`: w instrukcji dla iPhone’a informacja, że kopia jest w Ustawieniach (zębatka).
7. Testy: ikona, panel kopii, czyszczenie komunikatu. Dotychczasowe przypadki zostają.

## Pliki, które wolno zmienić lub utworzyć

- `src/ui/icons.ts`, `src/ui/icons.test.ts`
- `src/ui/backupPanel.ts`, `src/ui/backupPanel.test.ts`
- `src/main.ts`, `src/style.css`, `README.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Pobranie i wczytanie kopii (wersja 1 i 2), zły plik, rezygnacja i błąd zapisu działają jak dotąd, tylko w oknie.
- [ ] Na stronie głównej nie ma sekcji kopii zapasowej.
- [ ] `Esc` zamyka okno, a fokus wraca na zębatkę.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Motyw i kolory (T23), zmiany w formacie kopii.
