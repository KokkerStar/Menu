# T19 — Ikona i otwieranie jak aplikacja

Gałąź: `t19-ikona-aplikacji`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Dodaję Menu do ekranu głównego telefonu. Ma własną ikonę i otwiera się bez paska adresu.

## Zakres

1. `public/icon.svg`: prosta ikona w kolorach strony (tło `#2c2620`, rysunek `#fffdf9`): karta dań ze sztućcami albo talerz ze sztućcami. Bez tekstu i bez zewnętrznych plików. Rysunek mieści się w środkowych 80% szerokości, żeby nie został przycięty do koła, a tło wypełnia cały kwadrat.
2. Ikony PNG z tego samego rysunku, nieprzezroczyste: `public/icon-192.png` (192×192), `public/icon-512.png` (512×512), `public/apple-touch-icon.png` (180×180). Można je wyrenderować przeglądarką zainstalowaną na komputerze. Skrypty pomocnicze i pliki tymczasowe nie zostają w repo.
3. `public/manifest.webmanifest`:
   - `name` i `short_name`: „Menu”, `lang`: „pl”, `description` jak w `index.html`,
   - `start_url` i `scope`: `./` (strona działa w podkatalogu `/Menu/`). Bez pola `id`: przeglądarka liczy je względem całego adresu `github.io`, a bez niego identyfikatorem jest `start_url`,
   - `display`: `standalone`, `background_color` i `theme_color`: `#f5f1e8`,
   - `icons`: oba pliki PNG z `purpose` „any” oraz `icon-512.png` z `purpose` „maskable”.
4. `index.html`: odnośniki do manifestu, `icon.svg` jako ikony karty przeglądarki i `apple-touch-icon.png`. Ścieżki względne, żeby po buildzie działały w podkatalogu.
5. `README.md`: krótka instrukcja „Menu na telefonie”:
   - Android (Chrome): menu ⋮ → „Dodaj do ekranu głównego”,
   - iPhone (Safari): „Udostępnij” → „Do ekranu początkowego”,
   - na iPhonie aplikacja z ikony ma **osobne dane** niż strona w Safari: przed dodaniem trzeba pobrać kopię, a potem wczytać ją w aplikacji z ikony.
6. `src/manifest.test.ts`: test czyta pliki z `public/` i `index.html` i sprawdza: poprawny JSON, wymagane pola, istnienie każdej ikony z manifestu, wymiary PNG zgodne z `sizes` (z nagłówka pliku) oraz odnośniki w `index.html`. Bez nowych zależności: jeśli brakuje typów Node, pliki można zaimportować przez Vite (`?raw`, `?inline`).

## Pliki, które wolno zmienić lub utworzyć

- `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`, `public/manifest.webmanifest`
- `index.html`, `README.md`
- `src/manifest.test.ts`, `src/vite-env.d.ts` (tylko odwołanie do typów `vite/client`, jeśli jest potrzebne)

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Po buildzie w `dist/` są manifest i ikony, a ich ścieżki działają pod adresem z podkatalogiem `/Menu/`.
- [ ] Przeglądarka nie zgłasza błędów manifestu.
- [ ] Ikona jest czytelna w małym rozmiarze i po przycięciu do koła.
- [ ] Wygląd i działanie strony się nie zmieniają.
- [ ] Brak nowych zależności.

## Poza zakresem

Działanie bez internetu (T20), własny przycisk „Zainstaluj”, powiadomienia, sklep z aplikacjami.
