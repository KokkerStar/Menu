# Menu

**Menu** to prosta strona w przeglądarce w formie karty dań jak w restauracji. Zbiera znane dania wraz z listą składników, pozwala je wyszukiwać, losować, dodawać, edytować i usuwać, żeby łatwiej było wybrać posiłek.

Strona jest dostępna pod adresem: <https://kokkerstar.github.io/Menu/>

Po pierwszym otwarciu z internetem Menu działa także bez dostępu do sieci, a przy połączeniu z internetem pobiera najnowszą wersję.

## Przechowywanie danych

Wszystkie dania są zapisywane wyłącznie lokalnie w przeglądarce (`localStorage`) na danym urządzeniu. Aplikacja nie korzysta z serwera ani logowania, więc dane nie synchronizują się między urządzeniami ani przeglądarkami.

## Menu na telefonie

Stronę można dodać do ekranu głównego, żeby otwierała się z własnej ikony bez paska adresu:

- **Android (Chrome):** menu **⋮** → **„Dodaj do ekranu głównego”**.
- **iPhone (Safari):** **„Udostępnij”** → **„Do ekranu początkowego”**.

> **Uwaga dla iPhone’a:** aplikacja otwierana z ikony ma **osobne dane** niż strona w Safari. Przed dodaniem ikony otwórz **Ustawienia** (ikona zębatki w prawym górnym rogu) i pobierz kopię zapasową (**„Pobierz kopię”**), a potem wczytaj ją w ten sam sposób (**„Wczytaj kopię”**) w aplikacji uruchomionej z ekranu początkowego.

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
