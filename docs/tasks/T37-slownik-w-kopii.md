# T37 — Słownik i porcje w kopii zapasowej

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t37-slownik-w-kopii`. Wymaga zmergowanego T36.

## Cel

Plik kopii znów obejmuje wszystko, razem ze słownikiem produktów i liczbą porcji. Stare pliki nadal działają.

## Zasady

1. Nowe kopie mają wersję 4: pola z wersji 3, `"products": [...]` i opcjonalne `servings` przy daniu.
2. Wczytanie wersji 4 zastępuje dania, „Mam w domu”, listę zakupów, plan i słownik, wszystko w jednym zapisie przez `saveAllOrNothing`. Pytanie podaje też liczbę produktów teraz i w pliku.
3. Wczytanie wersji 1–3 działa jak dotąd, a **słownik zostaje bez zmian**. Komunikat mówi, że starsza kopia nie zawiera słownika produktów.
4. W wersji 4 brak `products`, błędny produkt, powtórzone `id`, ta sama nazwa przy dwóch produktach albo błędne `servings` dają „To nie jest poprawny plik kopii Menu.” i nic się nie zmienia.
5. Produkt w pliku sprawdzamy tymi samymi zasadami co w formularzu (T34). Nieznane dodatkowe pola pomijamy.

## Zakres

1. `src/domain/backup.ts`: zapis wersji 4 i odczyt wersji 1–4.
2. `src/main.ts`: eksport i import.
3. `src/ui/backupPanel.ts`: opis zawartości kopii.
4. `README.md`: krótki opis słownika, kalorii i zawartości kopii.
5. Testy: zapis i odczyt dają te same dane (też pusty słownik), wersje 1–3, każdy rodzaj błędu, rezygnacja i błąd zapisu.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/backup.ts`, `src/domain/backup.test.ts`
- `src/ui/backupPanel.ts`, `src/ui/backupPanel.test.ts`
- `src/main.ts`, `README.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Kopia wczytana w pustej przeglądarce odtwarza słownik, porcje i te same kalorie na karcie.
- [ ] Pliki w wersjach 1–3 wczytują się i nie kasują słownika.
- [ ] Zły plik, rezygnacja i błąd zapisu niczego nie zmieniają.
- [ ] Brak nowych zależności i `innerHTML`.

## Poza zakresem

Osobny plik z samym słownikiem, łączenie dwóch słowników.
