# T12 — Ilości składników na liście zakupów

Gałąź: `t12-ilosci-skladnikow`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Przy składniku mogę wpisać ilość, np. „mąka 500 g”, a lista zakupów sumuje ilości z wybranych dań. Ilość jest opcjonalna.

## Zasada

Ilość jest **częścią tekstu składnika**. Format dań (`string[]`), klucze `localStorage` i plik kopii zapasowej się nie zmieniają. Ilość odczytujemy dopiero przy budowaniu listy zakupów. Karta dań pokazuje składnik tak, jak został wpisany.

## Zakres

1. `src/domain/dish.ts`, `parseIngredients`: przecinek stojący **bezpośrednio między cyframi** jest częścią liczby i nie dzieli tekstu. „mleko 0,5 l, jajka 3” daje `["mleko 0,5 l", "jajka 3"]`. Bez lookbehind w wyrażeniach regularnych (starsze Safari).
2. `src/domain/quantity.ts` (czyste funkcje):
   - `type Quantity = { value: number; unit: Unit }`, gdzie `Unit` to jednostka podstawowa z tabeli,
   - `parseIngredient(text: string): { name: string; quantity: Quantity | null }`,
   - `formatQuantities(quantities: Quantity[]): string`: sumuje w obrębie jednostki i łączy różne jednostki przez „ + ”, w kolejności pierwszego wystąpienia.

### Jednostki

| Podstawowa | Rozpoznawany zapis (bez względu na wielkość liter) | Wyświetlanie |
|---|---|---|
| `g` | g, gram, gramy, gramów; dag, deko (×10); kg, kilo (×1000) | od 1000 g w kg, poniżej w g |
| `ml` | ml; l, litr, litry, litrów, litra (×1000) | od 1000 ml w l, poniżej w ml |
| `szt` | brak jednostki, szt, szt., sztuka, sztuki, sztuk | `szt.` |
| `lyzka` | łyżka, łyżki, łyżek | 1 łyżka, 2 łyżki, 5 łyżek, 0,5 łyżki |
| `lyzeczka` | łyżeczka, łyżeczki, łyżeczek | 1 łyżeczka, 2 łyżeczki, 5 łyżeczek, 0,5 łyżeczki |
| `szklanka` | szklanka, szklanki, szklanek | 1 szklanka, 2 szklanki, 5 szklanek, 0,5 szklanki |
| `zabek` | ząbek, ząbki, ząbków, ząbka | 1 ząbek, 2 ząbki, 5 ząbków, 0,5 ząbka |
| `puszka` | puszka, puszki, puszek | 1 puszka, 2 puszki, 5 puszek, 0,5 puszki |
| `opak` | opak, opak., opakowanie, opakowania, opakowań | `opak.` |

Odmiana liczb całkowitych według polskich zasad (2–4, ale nie 12–14: forma „łyżki”; 22 łyżki, 12 łyżek).

### Odczyt ilości

- Liczba: całkowita, z przecinkiem lub kropką („0,5”, „1.5”) albo ułamek („1/2”). Musi być większa od zera.
- Ilość na końcu („mąka 500 g”, „mąka 500g”, „jajka 3”) albo na początku („500 g mąka”, „3 jajka”). Najpierw sprawdzamy koniec.
- Liczba bez jednostki musi być oddzielona spacją od nazwy.
- Liczba z nieznanym dopiskiem to część nazwy: „mleko 2%”, „7up”.
- Liczba bez jednostki zaraz po słowie „typ” to część nazwy: „mąka typ 500”. „mąka typ 500 1 kg” daje nazwę „mąka typ 500” i 1 kg.
- Gdy po odjęciu ilości nazwa byłaby pusta („500 g”), cały tekst jest nazwą, bez ilości.

3. `src/domain/shoppingList.ts`:
   - `ingredientKey` liczy klucz z samej nazwy, więc „mąka 500 g” i „Mąka” to jedna pozycja; `label` to nazwa bez ilości,
   - `ShoppingItem` dostaje `amountText: string`: suma ilości ze wszystkich wybranych dań i własnej pozycji; powtórzenie składnika w jednym daniu też się sumuje; brak ilości daje `""`,
   - gdy część źródeł ma ilość, a część nie: suma i dopisek „ + bez podanej ilości”,
   - funkcje przyjmujące gotowy klucz (`removeCustom`, `keepListed`, `addCustom` dla `item.key`) porównują go bez ponownego odczytywania ilości.
4. `src/ui/shoppingListView.ts`: ilość stoi zaraz po nazwie składnika (`textContent`, klasa `shopping-list-amount`); pusta nie tworzy elementu.
5. `src/style.css`: ilość wyraźna, ale lżejsza niż nazwa; długa ilość się zawija, czytelne od 360 px; przekreślona razem z kupioną pozycją.
6. Testy: `quantity.test.ts` (każda jednostka, odmiana, ułamki, wszystkie przypadki z „Odczyt ilości”, brak błędów zaokrągleń typu 0,1 + 0,2), `dish.test.ts` (przecinek w liczbie), `shoppingList.test.ts` (sumowanie, różne jednostki, brak ilości), `shoppingListView.test.ts`.

Liczby wyświetlamy z przecinkiem, najwyżej 3 miejsca po przecinku, bez zbędnych zer.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/dish.ts`, `src/domain/dish.test.ts`
- `src/domain/quantity.ts`, `src/domain/quantity.test.ts`
- `src/domain/shoppingList.ts`, `src/domain/shoppingList.test.ts`
- `src/ui/shoppingListView.ts`, `src/ui/shoppingListView.test.ts`
- `src/main.ts` (tylko jeśli konieczne), `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] „mąka 500 g” i „mąka 0,75 kg” z dwóch dań dają jedną pozycję „mąka 1,25 kg”.
- [ ] „mleko 250 ml” i „mleko 1 szklanka” dają „250 ml + 1 szklanka”.
- [ ] Dania bez ilości działają i wyglądają jak dotąd; zapisane dania i kopie zapasowe wczytują się bez zmian.
- [ ] Edycja dania z „mleko 0,5 l” i zapis bez zmian nie psuje składnika.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Przeliczanie szklanek na ml, liczba porcji, ilości obowiązkowe, odmiana nazw składników („mąki” i „mąka” to dwie pozycje).
