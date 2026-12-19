# T23 — Motyw i kolor akcentu

Gałąź: `t23-wyglad`. Wymaga zmergowanego T22.

## Cel

W Ustawieniach wybieram motyw (Systemowy, Jasny, Ciemny) i jeden z pięciu kolorów akcentu. Wybór działa od razu i zostaje po odświeżeniu.

## Zakres

1. `src/domain/theme.ts` (czyste funkcje i paleta):
   - `ThemeMode = 'system' | 'light' | 'dark'`, `AccentId = 'brown' | 'green' | 'blue' | 'burgundy' | 'terracotta'`, `ThemeSettings = { mode: ThemeMode; accent: AccentId }`, domyślnie `{ mode: 'system', accent: 'brown' }`,
   - `normalizeTheme(value: unknown): ThemeSettings`: każde pole sprawdzane osobno, nieznane wartości dają domyślne,
   - `resolveMode(mode: ThemeMode, prefersDark: boolean): 'light' | 'dark'`,
   - `ACCENTS`: dla każdego koloru nazwa i wartości `accent` / `hover` / `onAccent` w obu motywach:

     | id | nazwa | jasny | ciemny |
     |----|-------|-------|--------|
     | brown | Brązowy | `#2c2620` / `#423930` / `#fffdf9` | `#e0cfb4` / `#efe2cd` / `#1a1512` |
     | green | Zielony | `#2f5d3a` / `#24492d` / `#fffdf9` | `#8fcf9f` / `#aedfba` / `#1a1512` |
     | blue | Niebieski | `#1d4e89` / `#163c6a` / `#fffdf9` | `#8ab8ee` / `#b0d0f5` / `#1a1512` |
     | burgundy | Bordowy | `#8a2a3c` / `#6d1f2e` / `#fffdf9` | `#f0a0ae` / `#f6bfc8` / `#1a1512` |
     | terracotta | Ceglasty | `#a3471b` / `#823713` / `#fffdf9` | `#f0a878` / `#f6c4a2` / `#1a1512` |

2. `src/storage/themeStorage.ts`: klucz `menu.theme.v1`, `loadTheme` i `saveTheme`. Brak danych, uszkodzone dane lub wyjątek odczytu dają wartości domyślne. Przy starcie nic nie jest zapisywane.
3. `src/ui/applyTheme.ts`: ustawia na `<html>` `data-theme` i zmienne `--accent`, `--accent-hover`, `--text-on-accent`, a w `meta[name="theme-color"]` kolor tła strony dla danego motywu.
4. `src/ui/themePanel.ts`: sekcja „Wygląd” z grupami radio „Motyw” i „Kolor akcentu” (`fieldset`, `legend`), kółko koloru obok nazwy (nazwa zawsze widoczna). UI nie zna `localStorage`, dostaje stan i funkcję zmiany.
5. `src/main.ts`: stosuje wygląd przed zbudowaniem strony. Sekcja „Wygląd” jest w Ustawieniach nad kopią, a początkowy fokus trafia na zaznaczony motyw. Zmiana motywu systemu działa od razu, ale tylko przy „Systemowy”. Nieudany zapis: wygląd działa do odświeżenia, a w sekcji widać „Nie udało się zapisać wyglądu w przeglądarce.” (`role="alert"`).
6. `src/style.css`:
   - `:root` to motyw jasny, taki jak dziś,
   - `:root[data-theme='dark']` z `color-scheme: dark`: `--bg-page: #17140f`, `--bg-card: #211d17`, `--border-card: #3a332a`, `--border-divider: #302a22`, `--text-primary: #f1eadf`, `--text-muted: #b3a897`, `--bg-input: #2a251e`, `--border-input: #7d705f`, `--border-focus: #d9c7a8`, `--text-error: #f2a09a`, `--ready-text: #a5dcb4`, `--ready-bg: #1c3324`, `--ready-border: #37593f`,
   - kolory wpisane na stałe (tło błędu, cienie, poświata fokusu, tła półprzezroczyste) stają się zmiennymi w obu blokach. Poza tymi blokami i regułą niżej nie ma literałów kolorów,
   - przed startem skryptu, przy ciemnym systemie: `@media (prefers-color-scheme: dark)` ustawia dla `:root:not([data-theme])` ciemne tło i `color-scheme`, żeby ekran nie błyskał.
7. Testy: walidacja i `resolveMode`, zapis i uszkodzone dane, `applyTheme`, panel oraz kontrast liczony z wartości w `style.css` i `ACCENTS`, dla obu motywów: teksty na tłach, na których występują, co najmniej 4,5:1; `onAccent` na `accent` i `hover` co najmniej 4,5:1; `accent` na karcie co najmniej 3:1. Jeśli któraś wartość z tej specyfikacji nie spełnia progu, Budowniczy zgłasza to w odpowiedzi, zamiast obniżać próg.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/theme.ts`, `src/domain/theme.test.ts`
- `src/storage/themeStorage.ts`, `src/storage/themeStorage.test.ts`
- `src/ui/applyTheme.ts`, `src/ui/applyTheme.test.ts`
- `src/ui/themePanel.ts`, `src/ui/themePanel.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Motyw jasny z brązowym akcentem wygląda jak dziś.
- [ ] Wybór działa od razu, zostaje po odświeżeniu i działa bez internetu.
- [ ] Strona, okna, panel „Ugotowane” i komunikaty są czytelne w obu motywach przy 360 px.
- [ ] Wczytanie i pobranie kopii nie dotyczy wyglądu.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Dowolny wybór koloru, wielkość tekstu, zmiana ikony aplikacji i kolorów w manifeście.
