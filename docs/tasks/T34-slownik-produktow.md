# T34 — Słownik produktów

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t34-slownik-produktow`. Pierwsza część modułu kalorii (T34–T37).

## Cel

Zapisuję produkty z wartościami odżywczymi z etykiety. Na ich podstawie strona policzy kalorie dań (T35). Słownik działa bez internetu i jest oddzielony od „Mam w domu”.

## Cały moduł

| Zadanie | Co daje |
|---------|---------|
| T34 | Słownik: dane, zapis i okno do dodawania, edycji i usuwania |
| T35 | Przelicznik i kalorie dania na karcie |
| T36 | Porcje i podpowiedzi produktów w formularzu dania |
| T37 | Słownik i porcje w kopii zapasowej |

**Etap V2, poza T34–T37:** pobranie produktu po kodzie EAN z Open Food Facts, na przycisk i do sprawdzenia przed zapisem. Opis jest w `PLAN.md`.

## Model danych

```ts
type CountUnit = Exclude<Unit, 'g' | 'ml'>; // szt, łyżka, łyżeczka, szklanka, ząbek, puszka, opak.

type Product = {
  id: string;
  name: string;                 // „Makaron penne Lidl”, bez ilości
  ingredientNames: string[];    // nazwy w przepisach: „makaron”, „makaron penne”
  basis: 'g' | 'ml';            // wartości na 100 g albo na 100 ml
  kcal: number;
  protein?: number;             // g na 100 g lub 100 ml
  fat?: number;
  carbs?: number;
  unitAmounts: Partial<Record<CountUnit, number>>; // 1 szt. = 60 (g albo ml)
  store?: string;               // „Lidl”
};
```

Zapis pod osobnym kluczem `menu.products.v1`: `{ "products": [...] }`.

## Zasady

1. **Produkt łączy się ze składnikiem po nazwie**, tak jak na liście zakupów (`ingredientKey`): bez ilości i wielkości liter. Pasuje nazwa produktu albo jedna z „nazw w przepisach”.
2. **Jedna nazwa prowadzi do jednego produktu.** Zajęta nazwa daje błąd: „Nazwa „makaron” jest już przy produkcie „Makaron Lidl”.”. Dwa makarony mogą być w słowniku, ale samo „makaron” wskazuje tylko jeden z nich.
3. Nazwa jest wymagana i nie zawiera ilości. Dla „Makaron Lidl 500 g” formularz podpowiada: „Wpisz nazwę bez ilości. Wagę opakowania podaj w przelicznikach.”.
4. Kalorie są wymagane: od 0 do 900. Zero jest poprawną wartością (woda, sól). Białko, tłuszcz i węglowodany są opcjonalne: od 0 do 100 przy `g` i do 150 przy `ml`. Puste pole to brak danych, nie zero.
5. Przeliczniki są opcjonalne i większe od 0. Należą do produktu, bo jajko i cebula ważą inaczej. Nie ma jednej wspólnej tabeli.
6. Liczby przyjmują przecinek i kropkę.
7. Sklep to dowolny krótki tekst z podpowiedziami: Lidl, Biedronka, Kaufland i wcześniej wpisane. Nie wpływa na obliczenia.
8. Zmiana słownika nie zmienia dań, „Mam w domu”, listy zakupów ani planu.
9. Uszkodzony wpis w `localStorage` jest pomijany, a poprawne zostają. Samo otwarcie strony niczego nie zapisuje. Nieudany zapis pokazuje błąd i niczego nie zmienia.

## Zakres

1. `src/domain/product.ts`: typ, tworzenie i sprawdzanie produktu, dodanie, edycja, usunięcie i wyszukanie produktu dla nazwy składnika. Czyste funkcje.
2. `src/storage/productStorage.ts`: odczyt i zapis.
3. `src/ui/productsPanel.ts` (lista z wyszukiwarką) i `src/ui/productForm.ts` (formularz). Dostają dane i funkcje z `main.ts`.
4. `src/main.ts`, `src/style.css`: okno „Słownik produktów” otwierane przyciskiem w „Ustawieniach”. Bez nowej ikony w nagłówku.
5. Testy zasad, odczytu uszkodzonych danych i formularza.

## Przypadki brzegowe

- „Makaron” i „ makaron ” to ta sama nazwa. Powtórzone i puste nazwy w przepisach są pomijane.
- Przy edycji produkt nie koliduje sam ze sobą.
- Usunięcie wymaga potwierdzenia i zwalnia nazwy.
- `12,5` i `12.5` dają tę samą wartość. `abc`, `-1` i kalorie `901` dają błąd przy właściwym polu, a reszta formularza zostaje.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/product.ts`, `src/storage/productStorage.ts` i ich testy
- `src/ui/productsPanel.ts`, `src/ui/productForm.ts` i ich testy
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Produkt można dodać, znaleźć, zmienić i usunąć. Zmiany zostają po odświeżeniu.
- [ ] Bez produktów reszta strony działa dokładnie jak dotąd.
- [ ] Pliki w `src/ui/` (poza testami) nie importują z `src/storage/`.
- [ ] Obsługa klawiaturą, brak poziomego przewijania przy 360 px, nowych zależności i `innerHTML`.

## Poza zakresem

Skanowanie i pobieranie z internetu, gotowa baza produktów, ceny, błonnik, sól i witaminy.
