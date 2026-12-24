# T38 — Szybkie dodawanie brakujących produktów

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t38-szybkie-dodawanie-produktow`.

## Cel

Uzupełniam słownik prosto z karty dania. Klikam składnik, którego brakuje w kaloriach, i od razu wpisuję jego dane, bez szukania słownika w „Ustawieniach”.

## Zasady

1. **Składnik „nie ma w słowniku” jest przyciskiem.** Otwiera formularz „Dodaj produkt”:
   - „Nazwa produktu” i „Nazwy w przepisach” mają już nazwę składnika, np. `masło`,
   - kursor jest w polu „Kalorie”.
   Gdy zmienię nazwę produktu na „Masło Łaciate”, `masło` zostaje w „Nazwach w przepisach”, więc danie nadal znajdzie ten produkt.
2. **Składnik z pytaniem o przelicznik jest przyciskiem**, np. „jajka (ile waży 1 szt.?)”. Otwiera formularz „Edytuj produkt” z kursorem w polu tego przelicznika.
3. Składniki „brak ilości” i „podaj ilość w g” (lub „w ml”) zostają zwykłym tekstem, bo trzeba poprawić danie, a nie słownik.
4. **Lista braków jest też wtedy, gdy nic nie policzono**: „Brak danych kcal: masło (nie ma w słowniku), ser (nie ma w słowniku)”. Dziś takie danie pokazuje samo „Brak danych kcal”, więc nie byłoby czego kliknąć. Zmienia to T35 w części „Wyświetlanie”.
5. Przy pustym słowniku karta wygląda jak dotąd, bez linii o kaloriach. Pierwszy produkt dodaję w „Ustawieniach”.
6. Po zapisie okno się zamyka, a wszystkie dania z tym składnikiem od razu się przeliczają. Fokus przechodzi na następny przycisk w tym samym daniu, a gdy go nie ma, na „Edytuj” tego dania.
7. „Anuluj”, `Esc` i zamknięcie okna niczego nie zapisują, a fokus wraca na kliknięty składnik.
8. Formularz, sprawdzanie danych i zapis są te same co w słowniku (T34). Nie powstaje drugi formularz.

## Zakres

1. `src/domain/nutrition.ts`: lista braków jako osobne pozycje (tekst i ewentualne działanie) zamiast jednego gotowego tekstu.
2. `src/ui/menuView.ts`: przyciski w linii z brakami.
3. `src/ui/productForm.ts`: wartości początkowe nowego produktu.
4. `src/main.ts`, `src/style.css`: otwarcie formularza z karty, fokus i wygląd przycisków.
5. Testy zasad i przypadków brzegowych.

## Przypadki brzegowe

- Składnik `Masło 20 g`: formularz ma nazwę `Masło`, bez ilości.
- Ten sam brakujący składnik w dwóch daniach: jeden zapis uzupełnia oba.
- Nazwa zajęta przez inny produkt, po ręcznej zmianie: ten sam błąd przy polu co w słowniku.
- Zapis bez uzupełnienia przelicznika: składnik zostaje na liście braków.
- Zmiana „Nazw w przepisach” tak, że nie pasują do składnika: produkt się zapisuje, a składnik zostaje na liście braków.
- Błąd zapisu: komunikat w formularzu, okno zostaje otwarte, a słownik się nie zmienia.
- Wpisane dane po przypadkowym zamknięciu okna wracają po ponownym kliknięciu tego samego składnika. Kliknięcie innego otwiera nowy formularz.
- Danie z wieloma brakami: przyciski zawijają się do kolejnych linii.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/nutrition.ts`, `src/domain/nutrition.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/ui/productForm.ts`, `src/ui/productForm.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Danie z dwoma brakującymi produktami da się uzupełnić z karty, bez otwierania „Ustawień”.
- [ ] Przycisk ma nazwę zrozumiałą dla czytnika ekranu, np. „Dodaj do słownika: masło”.
- [ ] Całość działa z klawiatury, a fokus nie ginie po zapisie ani po zamknięciu okna.
- [ ] Dodawanie i edycja w „Ustawieniach” działają jak dotąd.
- [ ] Pliki w `src/ui/` (poza testami) nie importują z `src/storage/`.
- [ ] Brak poziomego przewijania przy 360 px, nowych zależności i `innerHTML`.

## Poza zakresem

Uzupełnianie ilości składnika z karty, dodawanie kilku produktów naraz, pobieranie danych z internetu, zmiana formatu słownika i kopii.
