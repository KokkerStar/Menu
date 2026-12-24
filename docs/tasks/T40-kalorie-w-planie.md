# T40 — Suma kalorii w planie tygodnia

**Status: accepted.** Człowiek zlecił to zadanie wprost w rozmowie 2026-12-24.

Gałąź: `t40-kalorie-w-planie`.

## Cel

Pod każdym dniem w planie tygodnia widzę, ile kalorii zjem, licząc po jednej porcji z każdego posiłku.

## Zasady

1. Suma dnia to kalorie jednej porcji każdego zaplanowanego dania: „Razem: 1250 kcal”. To samo danie w dwóch posiłkach liczy się dwa razy. Zaokrąglam dopiero sumę.
2. Danie bez liczby porcji nie wchodzi do sumy, bo nie wiadomo, ile to jedna porcja. Całe danie zawyżyłoby wynik.
3. Gdy czegoś brakuje, suma ma „co najmniej”, a pod nią jest lista dań do uzupełnienia, każde raz:
   - `Zupa (podaj liczbę porcji)`,
   - `Tosty (uzupełnij kalorie)`: część składników nie jest policzona,
   - `Kanapka (dodaj składniki)`.
4. Gdy nic nie policzono, jest sama lista: „Brak danych kcal: …”.
5. Dzień bez dań i pusty słownik: brak linii o kaloriach.
6. Suma odświeża się po zmianie planu, dania, słownika i po wczytaniu kopii.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/nutrition.ts`, `src/domain/nutrition.test.ts`
- `src/ui/weekPlanView.ts`, `src/ui/weekPlanView.test.ts`
- `src/main.ts`, `src/style.css`
- `PLAN.md`, `docs/tasks/T40-kalorie-w-planie.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Zasady 1–5 oraz odświeżanie po zmianie planu i słownika mają testy.
- [ ] Brak poziomego przewijania przy 360 px, nowych zależności i `innerHTML`.

## Poza zakresem

Suma i średnia tygodnia, białko, tłuszcz i węglowodany dnia, dzienny cel kalorii, więcej niż jedna porcja na posiłek.
