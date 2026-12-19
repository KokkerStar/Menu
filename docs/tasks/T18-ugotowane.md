# T18 — „Ugotowane”

Gałąź: `t18-ugotowane`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Po ugotowaniu dania zaznaczam, co się skończyło, a strona usuwa to z „Mam w domu”. Dzięki temu lista rzeczy w domu pozostaje aktualna.

## Działanie

- Przy daniu, którego co najmniej jeden składnik jest w „Mam w domu”, widać przycisk „Ugotowane”.
- Kliknięcie otwiera pod daniem panel „Co się skończyło?” z checkboxami: tylko składniki tego dania, które są w domu. Na początku nic nie jest zaznaczone.
- „Zapisz” usuwa zaznaczone rzeczy z „Mam w domu” **i odznacza danie z listy zakupów** (inaczej zużyte składniki od razu wróciłyby na listę). Bez zaznaczenia czegokolwiek „Zapisz” tylko odznacza danie.
- „Anuluj” zamyka panel bez zmian.

## Zakres

1. `src/domain/pantry.ts`:
   - `pantryItemsForDish(dish: Dish, pantry: string[]): { key: string; label: string }[]`: wpisy z domu, które pasują do składników dania, w kolejności składników, bez powtórzeń. `label` to wpis z domu razem z ilością („mąka 1 kg”). Bez mutacji.
2. `src/ui/menuView.ts`:
   - opcjonalny 7. parametr `cooking?: { isAvailable: (dish: Dish) => boolean; onStart: (id: string) => void }`,
   - gdy `isAvailable` zwraca `true`: przycisk „Ugotowane” obok „Na listę zakupów”, `aria-label` „Ugotowane: <nazwa dania>”. Bez parametru nic się nie zmienia.
3. `src/ui/cookedPanel.ts`:
   - `renderCookedPanel(container: HTMLElement, options: { dishName: string; items: { key: string; label: string }[]; checkedKeys: string[]; errorMessage: string | null; onToggle: (key: string, checked: boolean) => void; onSave: () => void; onCancel: () => void }): void`,
   - panel jako `role="group"` z `aria-label` „Co się skończyło: <nazwa dania>”, nagłówek „Co się skończyło?”, checkboxy z etykietami, przyciski „Zapisz” i „Anuluj”, błąd w `role="alert"`.
4. `src/main.ts`:
   - otwarty jest najwyżej jeden panel; otwarcie panelu przy innym daniu zaczyna od pustych zaznaczeń,
   - edycja i panel nie są otwarte przy tym samym daniu: „Edytuj” zamyka jego panel, a w trakcie edycji dania przycisku „Ugotowane” przy nim nie ma. Szkic edycji innego dania zostaje,
   - otwarty panel i zaznaczenia przetrwają odświeżenie karty (wyszukiwanie, zmiana „Mam w domu”, zaznaczenie innego dania). Rzecz usunięta z domu znika z panelu, a gdy nie zostanie żadna, panel się zamyka. Usunięcie dania i wczytanie kopii też go zamykają,
   - „Zapisz”: „Mam w domu” i lista zakupów zapisywane są razem przez `saveAllOrNothing`, stan w pamięci zmienia się dopiero po udanym zapisie. Odhaczenia przechodzą przez `dropChangedBought` i `keepListed` na rzeczach do kupienia, jak przy innych zmianach. Własne pozycje zostają,
   - błąd zapisu: panel zostaje otwarty z zaznaczeniami i pokazuje „Nie udało się zapisać danych w przeglądarce.”, nic innego się nie zmienia,
   - po zapisie odświeżają się karta, lista zakupów, panel „Mam w domu” i filtr dostępności. Teksty wpisane w formularzach zostają,
   - fokus: po otwarciu na pierwszym checkboxie; po „Anuluj” na przycisku „Ugotowane” tego dania; po „Zapisz” na tym przycisku, a gdy go już nie ma, na checkboxie „Na listę zakupów” tego dania, o ile danie jest widoczne; zaznaczanie nie zabiera fokusu.
5. `src/style.css`: panel spójny z kartą, przyciski i wiersze checkboxów co najmniej 44 px, czytelne od 360 px.
6. Testy:
   - `pantry.test.ts`: dopasowanie mimo ilości i wielkości liter, kolejność, powtórzenia, brak dopasowań, brak mutacji,
   - `menuView.test.ts`: przycisk jest lub go nie ma, wywołanie `onStart`, brak zmian bez parametru,
   - `cookedPanel.test.ts`: treść, zaznaczenia, wywołania, błąd.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/pantry.ts`, `src/domain/pantry.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/ui/cookedPanel.ts`, `src/ui/cookedPanel.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Mam w domu jajka, masło i sól. Przy jajecznicy klikam „Ugotowane”, zaznaczam jajka i „Zapisz”: jajka znikają z „Mam w domu”, masło i sól zostają, a danie pokazuje, że brakuje jajek.
- [ ] Danie, które było na liście zakupów, jest po „Zapisz” odznaczone. Jeśli zużytej rzeczy potrzebuje inne wybrane danie, wraca ona do kupienia, nieodhaczona.
- [ ] „Anuluj” i błąd zapisu niczego nie zmieniają, ani na stronie, ani w `localStorage`.
- [ ] Przy pustym „Mam w domu” karta wygląda jak dotąd.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Odejmowanie ilości, historia gotowania, cofanie.
