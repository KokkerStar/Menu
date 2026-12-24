# T39 — Zamykanie karty „Może dziś”

**Status: accepted.** Człowiek zlecił tę poprawkę wprost w rozmowie 2026-12-24.

Gałąź: `t39-zamykanie-propozycji`.

## Cel

Wylosowaną propozycję można zamknąć, a karta nie pokazuje dania, którego nie ma już na widocznej liście.

## Zasady

1. W prawym górnym rogu karty „Może dziś” jest przycisk `×` z nazwą „Zamknij propozycję” i obszarem co najmniej 44×44 px. Czyści propozycję i ukrywa kartę, a danie zostaje na liście. Fokus przechodzi na „Wylosuj danie”.
2. `Escape` też zamyka kartę. Jedno naciśnięcie robi jedną rzecz: gdy otwarte jest okno, zamyka tylko okno, a w polu wyszukiwania najpierw zamyka kartę, a dopiero potem czyści tekst.
3. Karta znika, gdy danie zostanie usunięte albo przestanie pasować do wyszukiwania lub filtra. Gdy danie nadal jest widoczne, karta zostaje.
4. Po edycji dania karta pokazuje nową nazwę i składniki.
5. Komunikat „Brak dań do losowania.” znika, gdy na liście znów są dania.

## Pliki, które wolno zmienić lub utworzyć

- `src/ui/randomPick.ts`, `src/ui/randomPick.test.ts`
- `src/main.ts`, `src/style.css`
- `PLAN.md`, `docs/tasks/T39-zamykanie-propozycji.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Zasady 1–5 mają testy.
- [ ] Przy 360 px nie ma poziomego przewijania, a `×` nie nachodzi na nazwę dania, także bardzo długą.
- [ ] Brak nowych zależności i `innerHTML`.
