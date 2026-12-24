# T41 — Wygląd i ruch

**Status: do akceptacji razem z kodem.** Człowiek zlecił poprawki wyglądu w rozmowie 2026-12-24. Szczegóły dobrał Architekt według zasad „apple-design”, a merge PR oznacza ich akceptację.

Gałąź: `claude/project-thread-qlbxmc`.

## Cel

Menu reaguje od razu na dotyk, okna poruszają się płynnie, a najważniejsze ikony są zawsze pod ręką. Paleta, układ karty i teksty zostają takie jak dotąd.

## Zasady

1. **Nagłówek** z nazwą i ikonami zostaje na górze przy przewijaniu. Jest półprzezroczysty, a zamiast linii ma miękką krawędź. Gdy nie mieści się w jednym wierszu (ekran poniżej ok. 360 px lub duży tekst), przewija się razem ze stroną.
2. **Przyciski** lekko się zmniejszają w chwili naciśnięcia, także w Safari na iPhonie.
3. **Okna** pojawiają się i znikają tym samym ruchem. Ruch można przerwać w połowie, a znikające okno nie blokuje kliknięć. Karta „Może dziś” też pojawia się płynnie.
4. **„Edytuj” i „Usuń”** są nieco większe, a pole dotyku ma co najmniej 44 px wysokości.
5. **Typografia i kształt.** Duże nagłówki mają ciaśniejsze odstępy liter, a na urządzeniach Apple używany jest systemowy krój szeryfowy. Rogi są bardziej zaokrąglone.
6. **Dostępność.** Przy ograniczonym ruchu zostaje samo przenikanie. Przy ograniczonej przezroczystości lub większym kontraście nagłówek ma pełne tło, a przy większym kontraście ramki i teksty są mocniejsze.

## Pliki, które wolno zmienić lub utworzyć

- `src/style.css`, `src/style.test.ts`, `src/main.ts`
- `PLAN.md`, `docs/tasks/T41-wyglad-i-ruch.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Przy 320, 360 i 1280 px nic nie przewija się w bok, także przy bardzo długiej nazwie dania.
- [ ] Ikony nagłówka mają kontrast co najmniej 4,5:1 także nad przewijanym tekstem, w obu motywach.
- [ ] Element z fokusem nie chowa się pod nagłówkiem.
- [ ] Brak nowych zależności i `innerHTML`.

## Poza zakresem

Okna wysuwane od dołu i zamykane palcem, nowe kolory, zmiana układu ekranu, zmiana przeciągania w planie tygodnia.
