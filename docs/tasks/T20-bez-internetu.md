# T20 — Działanie bez internetu

Gałąź: `t20-bez-internetu`. Wymaga zmergowanego T19.

## Cel

Po pierwszym otwarciu z internetem Menu działa także bez zasięgu, np. w sklepie. Gdy internet jest, zawsze dostaję najnowszą wersję.

## Zakres

1. `public/sw.js` (service worker, zwykły JavaScript bez zależności). Pamięć podręczna ma nazwę zaczynającą się od `menu-`.
   - **Instalacja:** pobiera stronę (`./`), odczytuje z niej adresy plików `assets/…` i zapisuje stronę, te pliki, manifest i ikony. Gdy czegoś nie da się pobrać, instalacja się nie udaje i przeglądarka spróbuje później. Nowa wersja przejmuje działanie od razu (`skipWaiting`, `clients.claim`).
   - **Otwarcie strony:** najpierw sieć (z pominięciem zwykłej pamięci przeglądarki). Gdy sieci nie ma, serwer odpowiada błędem albo odpowiedź nie przyjdzie w 3 sekundy, podaje zapisaną stronę.
   - **Po udanym otwarciu z sieci:** w tle zapisuje najpierw pliki `assets/…` nowej strony, potem samą stronę, a na końcu usuwa stare pliki `assets/…`. Jeśli pobranie któregoś pliku się nie uda, zostaje cała poprzednia wersja. Zapisana strona zawsze ma więc komplet swoich plików.
   - **Pliki `assets/…`:** najpierw pamięć podręczna, potem sieć. Manifest i ikony: najpierw sieć, potem pamięć podręczna.
   - Obsługuje tylko żądania `GET` z własnego adresu w zakresie strony. Resztę zostawia przeglądarce.
   - Usuwa tylko własne stare pamięci (przedrostek `menu-`), bo pod tym samym adresem `github.io` mogą działać inne strony.
   - **Nie dotyka `localStorage`.**
2. `src/registerServiceWorker.ts`: rejestruje `./sw.js` po załadowaniu strony, tylko w buildzie produkcyjnym i gdy przeglądarka to obsługuje. Błąd rejestracji nie wpływa na działanie strony.
3. `src/main.ts`: tylko wywołanie rejestracji.
4. `README.md`: zdanie o działaniu bez internetu po pierwszym otwarciu.
5. Testy:
   - `src/serviceWorker.test.ts`: uruchamia kod `public/sw.js` z podstawionymi `caches`, `fetch` i `self`. Sprawdza instalację, otwarcie z siecią, bez sieci, po 3 sekundach i przy błędzie serwera, aktualizację, nieudaną aktualizację (zostaje poprzednia wersja), usuwanie tylko własnych pamięci i pomijanie obcych żądań,
   - `src/registerServiceWorker.test.ts`: rejestracja, brak obsługi w przeglądarce, błąd rejestracji, brak rejestracji poza produkcją.

## Pliki, które wolno zmienić lub utworzyć

- `public/sw.js`
- `src/registerServiceWorker.ts`, `src/registerServiceWorker.test.ts`, `src/serviceWorker.test.ts`
- `src/vite-env.d.ts` (tylko odwołanie do typów `vite/client`, jeśli jest potrzebne)
- `src/main.ts`, `README.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Po jednym otwarciu i wyłączeniu serwera strona otwiera się ponownie ze stylami i zapisanymi danymi.
- [ ] Po opublikowaniu nowej wersji zwykłe otwarcie strony z internetem pokazuje ją od razu, a później działa ona także bez internetu.
- [ ] Wszystko działa w podkatalogu `/Menu/`.
- [ ] `npm run dev` działa bez service workera.
- [ ] Brak nowych zależności.

## Poza zakresem

Synchronizacja między urządzeniami, powiadomienia, komunikat „dostępna nowa wersja”.
