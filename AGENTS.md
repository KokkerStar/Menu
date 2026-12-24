# AGENTS.md — zasady pracy w projekcie Menu

## Projekt w skrócie

„Menu” to strona w przeglądarce w formie karty jak w restauracji. Zbiera dania, które znam, żeby łatwiej było wybrać posiłek.
Każda pozycja ma wyraźną nazwę dania, a pod nią mniejszym drukiem listę składników. Szczegóły są w `PLAN.md`.

## Role

| Rola | Kto | Co robi |
|------|-----|---------|
| **Człowiek** (właściciel) | użytkownik | Akceptuje plan i specyfikacje, **merguje PR-y**. |
| **Architekt / Reviewer** | Claude Code | Pisze plan i specyfikacje zadań, prowadzi gałęzie, commity i PR-y, robi review. |
| **Budowniczy** | Antigravity, uruchamiany przez Człowieka | Pisze kod i testy według specyfikacji. **Nie używa gita.** |

## Przepływ pracy (jedno zadanie)

1. Każde zadanie ma specyfikację w `docs/tasks/TNN-slug.md`.
2. Architekt tworzy gałąź `tNN-slug` od świeżego `main` (`git fetch` + `git switch -c tNN-slug origin/main`).
3. Architekt daje Człowiekowi tekst zadania do wklejenia w Antigravity. **Sam nie uruchamia `agy`.** Tekst zawiera:
   - ścieżkę do specyfikacji,
   - listę plików, które Budowniczy może zmienić,
   - kryteria akceptacji.
4. **Gdy Budowniczy pracuje, Architekt nie zmienia plików.**
5. Potem Architekt sam uruchamia testy, lint i build oraz porównuje `git diff` ze specyfikacją.
6. Uwagi też podaje jako tekst do wklejenia. **Maksymalnie 2 rundy uwag.** Jeśli nadal są problemy, pyta Człowieka.
   Architekt **nie poprawia kodu za Budowniczego**, chyba że działa tryb zastępczy (niżej).
7. Gdy wszystko jest OK, Architekt robi commit, wypycha gałąź i otwiera PR z wynikiem review, a potem pisze: **„PR #N gotowy do merge”**.
8. Następne zadanie zaczyna się dopiero po merge poprzedniego PR przez Człowieka.

### Tryb zastępczy: Claude Code pisze kod

**Działa od 2026-12-24 do odwołania przez Człowieka**, bo Antigravity osiągnął limit.

- Claude Code pisze kod i testy zamiast Budowniczego, według tej samej specyfikacji i listy plików. Kroki 3, 4 i 6 pomijamy.
- Claude Code sam uruchamia testy, lint i build oraz sprawdza zmianę w przeglądarce.
- PR mówi wprost, że autor kodu sam go sprawdzał. Dlatego Człowiek przegląda zmiany przed merge.
- Pozostałe zasady się nie zmieniają. Merguje tylko Człowiek.

## Twarde zasady

- **Nigdy nie merguj** PR-ów (`gh pr merge` jest zabroniony). Merguje tylko Człowiek.
- Nigdy nie używaj `--dangerously-skip-permissions`.
- Nie zapisuj w repo haseł, tokenów ani kluczy API. Pliki `.env` są w `.gitignore`.
- Nie pushuj na `main` i nie używaj `--force`.
- Budowniczy zmienia **tylko** pliki wymienione w zleceniu. Jeśli potrzebna jest zmiana w innym pliku, zgłasza to w odpowiedzi, zamiast ją robić.
- Jedno zadanie = jedna gałąź = jeden PR. Zadania mają być małe.
- Z Człowiekiem rozmawiamy po polsku, prostym językiem.

## Stack i komendy

- Vite + TypeScript (bez frameworka UI), Vitest, ESLint, GitHub Actions, docelowo GitHub Pages.
- Dane trzymamy lokalnie w przeglądarce (`localStorage`). Nie ma serwera ani logowania.

```bash
npm ci            # instalacja zależności
npm run dev       # serwer deweloperski
npm test          # testy (Vitest, jednorazowo)
npm run lint      # ESLint
npm run typecheck # tsc --noEmit
npm run build     # build produkcyjny do dist/
```

PR jest gotowy, gdy przechodzą `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` oraz zielone jest CI.

## Zasady kodu

- TypeScript w trybie `strict`. Nie używamy `any` bez uzasadnienia.
- Logikę (model danych, zapis, losowanie itp.) trzymamy w czystych funkcjach, oddzielnie od DOM, i pokrywamy ją testami.
- Struktura katalogów:
  - `src/domain/`: typy i czyste funkcje (np. `Dish`),
  - `src/storage/`: zapis i odczyt z `localStorage`,
  - `src/ui/`: renderowanie i obsługa zdarzeń, bez importów z `src/storage/` (wyjątek: testy),
  - `src/main.ts`: punkt wejścia.
- Testy leżą obok kodu jako `*.test.ts`.
- Nie wstawiamy do DOM tekstu od użytkownika przez `innerHTML`. Używamy `textContent` albo tworzymy elementy.
- Żadnych nowych zależności bez potrzeby opisanej w specyfikacji.
