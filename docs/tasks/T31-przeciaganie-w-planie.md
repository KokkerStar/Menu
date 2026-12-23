# T31 — Przeciąganie dań w planie tygodnia

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t31-przeciaganie-w-planie`. Wymaga zmergowanego T30.

## Cel

Na komputerze układam plan, przeciągając dania myszą. Na telefonie i z klawiatury nadal wybieram kliknięciem.

## Zasady

1. Na szerokim ekranie (od 900 px) z myszą lub gładzikiem (`(hover: hover) and (pointer: fine)`) obok siatki jest lista dań z wyszukiwarką. Gdzie indziej jej nie ma, a wybór kliknięciem z T29 działa bez zmian.
2. Przeciągnięcie dania z listy na pole wstawia je tam i zastępuje poprzednie. Danie zostaje na liście, więc można użyć go wiele razy.
3. Przeciągnięcie z pola na puste pole przenosi danie. Na zajęte pole: dania zamieniają się miejscami.
4. Upuszczenie poza polem, na tym samym polu albo `Esc` w trakcie przeciągania niczego nie zmienia. `Esc` przerywa wtedy tylko przeciąganie i nie zamyka okna.
5. Pole pod kursorem jest wyraźnie zaznaczone, nie samym kolorem.
6. Jedno upuszczenie to jeden zapis, tą samą drogą co kliknięcie, razem z listą zakupów (T30). Nieudany zapis zostawia plan bez zmian i pokazuje błąd.
7. Używamy wbudowanego w przeglądarkę HTML drag and drop, bez bibliotek. Pola przyjmują tylko dania przeciągane z tego okna, a obcy tekst i pliki ignorują.

## Zakres

1. `src/domain/weekPlan.ts`: czysta funkcja przeniesienia lub zamiany pól.
2. `src/ui/weekPlanView.ts`: lista dań, przeciąganie i zaznaczenie celu.
3. `src/main.ts`, `src/style.css`: podłączenie i układ okna.
4. Testy: przeniesienie, zamiana, to samo pole, wstawienie z listy, obce dane, nieistniejące danie, sprzątanie zaznaczenia po przerwaniu. Prawdziwe przeciąganie sprawdza Architekt w przeglądarce.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/weekPlan.ts`, `src/domain/weekPlan.test.ts`
- `src/ui/weekPlanView.ts`, `src/ui/weekPlanView.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Wstawienie z listy, przeniesienie, zamiana i przerwanie działają myszą w przeglądarce i zostają po odświeżeniu.
- [ ] Lista zakupów po przeciągnięciu jest taka sama jak po takiej samej zmianie kliknięciem.
- [ ] Wszystko, co daje przeciąganie, da się zrobić kliknięciem i klawiaturą.
- [ ] Przy 360 px nie ma listy bocznej ani poziomego przewijania.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

- Przeciąganie palcem na telefonie, przeciąganie z głównej karty dań, kopiowanie całych dni.
