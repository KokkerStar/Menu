# T07 — Porządki: szkic edycji i aktualne akcje w CI

Gałąź: `t07-porzadki`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Dwie drobne poprawki, które zostały z review T05 i T06:

1. **Niezapisana edycja nie może znikać.** Teraz, gdy w trakcie edycji dania wpiszę coś w wyszukiwarkę albo dodam nowe danie, karta się odświeża, a formularz edycji wraca do wartości z karty. Po poprawce wpisany tekst (szkic) zostaje, dopóki nie kliknę „Zapisz” albo „Anuluj”.
2. **CI używa aktualnych wersji akcji**, tak jak `deploy.yml`.

## Zakres

1. `src/ui/editDishForm.ts`:
   - `renderEditDishForm` dostaje opcjonalny 5. parametr `options?: { draft?: { name: string; ingredientsText: string }; onDraftChange?: (name: string, ingredientsText: string) => void }`,
   - gdy `draft` jest podany, pola wypełniają się jego wartościami zamiast wartościami z `dish`,
   - przy zdarzeniu `input` w którymkolwiek polu wywołuje się `onDraftChange` z aktualnymi wartościami obu pól,
   - bez `options` formularz działa jak dotąd (dotychczasowe testy przechodzą bez zmian).
2. `src/main.ts`:
   - obok `editingId` jest stan `editDraft: { name: string; ingredientsText: string } | null`,
   - „Edytuj” ustawia `editingId` i zeruje `editDraft`; „Zapisz” (udany) i „Anuluj” zerują oba,
   - `onDraftChange` zapisuje szkic w `editDraft`, **bez** ponownego renderowania karty,
   - przy każdym renderowaniu formularza edycji przekazujemy `editDraft` jako `draft`,
   - gdy edytowane danie zniknie z widoku przez wyszukiwanie, a potem wróci, formularz pojawia się ze szkicem,
   - usunięcie edytowanego dania zeruje `editingId` i `editDraft`.
3. `.github/workflows/ci.yml`: `actions/checkout@v7` i `actions/setup-node@v7`. Reszta bez zmian.
4. Testy w `src/ui/editDishForm.test.ts` (jsdom):
   - `draft` wypełnia pola zamiast danych dania,
   - wpisanie tekstu wywołuje `onDraftChange` z wartościami obu pól.

## Pliki, które wolno zmienić lub utworzyć

- `src/ui/editDishForm.ts`, `src/ui/editDishForm.test.ts`
- `src/main.ts`
- `.github/workflows/ci.yml`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą, a CI na PR jest zielone (na nowych wersjach akcji).
- [ ] Edytuję danie, zmieniam nazwę, wpisuję coś w wyszukiwarkę i ją czyszczę: formularz pokazuje moją zmienioną nazwę.
- [ ] Edytuję danie i w tym czasie dodaję nowe: szkic edycji zostaje.
- [ ] „Anuluj”, a potem ponownie „Edytuj”: formularz pokazuje dane z karty, nie stary szkic.
- [ ] Brak nowych zależności i brak `innerHTML`.
