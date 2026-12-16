# Menu

**Menu** to prosta strona w przeglądarce w formie karty dań jak w restauracji. Zbiera znane dania wraz z listą składników, pozwala je wyszukiwać, losować, dodawać, edytować i usuwać, żeby łatwiej było wybrać posiłek.

Strona jest dostępna pod adresem: <https://kokkerstar.github.io/Menu/>

## Przechowywanie danych

Wszystkie dania są zapisywane wyłącznie lokalnie w przeglądarce (`localStorage`) na danym urządzeniu. Aplikacja nie korzysta z serwera ani logowania, więc dane nie synchronizują się między urządzeniami ani przeglądarkami.

## Komendy

```bash
npm ci            # instalacja zależności
npm run dev       # serwer deweloperski
npm test          # testy (Vitest)
npm run lint      # sprawdzenie kodu (ESLint)
npm run typecheck # sprawdzenie typów TypeScript
npm run build     # build produkcyjny do katalogu dist/
```

## Dokumentacja projektu

- [PLAN.md](PLAN.md) — plan i założenia projektu
- [AGENTS.md](AGENTS.md) — zasady pracy i workflow w repozytorium
