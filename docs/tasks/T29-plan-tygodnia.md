# T29 — Plan tygodnia

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t29-plan-tygodnia`. Pierwsza z czterech części: T29 plan i wybór kliknięciem, T30 lista zakupów, T31 przeciąganie, T32 kopia zapasowa.

## Cel

Układam posiłki na cały tydzień: przypisuję dania z karty do śniadań, obiadów i kolacji od poniedziałku do niedzieli.

## Zasady

1. Plan otwiera się w oknie z nowej ikony „Plan tygodnia” w nagłówku. Główny ekran się nie zmienia.
2. Tydzień jest ogólny, bez dat: 7 dni × 3 posiłki, czyli 21 pól. W polu jest jedno danie albo nic. To samo danie może być w wielu polach.
3. Kliknięcie pola otwiera okno wyboru dania. Wybranie dania wstawia je do pola (zastępuje poprzednie) i zamyka okno.
4. Zajęte pole ma osobny przycisk „✕”, który je czyści bez pytania. „Wyczyść plan” czyści wszystkie pola po pytaniu.
5. Każda zmiana zapisuje się od razu. Pamięć i ekran zmieniamy dopiero po udanym zapisie (jak w T28).
6. Zmiana nazwy dania jest od razu widoczna w planie. Usunięte danie znika ze wszystkich pól.

## Model danych

```ts
type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
type Meal = 'breakfast' | 'lunch' | 'dinner'; // Śniadanie, Obiad, Kolacja
type SlotKey = `${Day}-${Meal}`;
type WeekPlan = Partial<Record<SlotKey, string>>; // wartość to id dania; brak klucza = puste pole
```

Nowy klucz `menu.weekPlan.v1` z wartością `{ "slots": { "mon-lunch": "<id dania>" } }`. Klucze i formaty dań, „Mam w domu” i listy zakupów (`menu.shopping.v1`) się nie zmieniają.

Odczyt nie rzuca wyjątków. Uszkodzony JSON daje pusty plan, a nieznane pola, wartości inne niż napis i id nieistniejących dań są pomijane. Samo otwarcie strony niczego nie zapisuje.

## Zakres

1. `src/domain/weekPlan.ts`: typy, stałe listy dni i posiłków z polskimi nazwami oraz czyste funkcje: wstawienie dania, wyczyszczenie pola, pominięcie nieistniejących dań i liczba pól z danym daniem.
2. `src/storage/weekPlanStorage.ts`: `WEEK_PLAN_STORAGE_KEY`, `loadWeekPlan`, `saveWeekPlan`.
3. `src/ui/weekPlanView.ts`: widok tygodnia.
   - Od 900 px siatka: 7 kolumn (dni) i 3 wiersze (posiłki). Poniżej dni jeden pod drugim, każdy z trzema polami.
   - Pole to przycisk z `aria-label`, np. „Poniedziałek, Obiad: Zupa pomidorowa. Zmień danie” albo „Poniedziałek, Obiad: puste. Wybierz danie”. „✕” ma etykietę „Wyczyść: Poniedziałek, Obiad”.
   - „Wyczyść plan” widać tylko przy niepustym planie. Pytanie: „Wyczyścić cały plan tygodnia?”.
   - Błąd zapisu w `role="alert"`: „Nie udało się zapisać planu w przeglądarce.”.
4. `src/ui/dishPicker.ts`: wybór dania z wyszukiwarką po nazwie i składniku (istniejące `filterDishes`). Bez dań: „Karta jest pusta. Najpierw dodaj danie.”, bez wyników: „Brak dań pasujących do wyszukiwania.”. Tytuł okna to dzień i posiłek.
5. `src/ui/headerActions.ts`, `src/ui/icons.ts`: ikona kalendarza między „Dodaj danie” a „Lista zakupów”.
6. `src/main.ts`: podłączenie okien. Usunięcie dania zapisuje dania, listę zakupów i plan razem przez `saveAllOrNothing`. Gdy danie jest w planie, pytanie brzmi: „Usunąć „<nazwa>”? Zniknie też z planu tygodnia (pola: <N>).”. Wczytanie kopii (obie wersje) zostawia plan i usuwa z niego tylko dania, których już nie ma, w tym samym zapisie.
7. `src/style.css`: style planu. Okno planu może być szersze niż pozostałe.
8. Testy funkcji, zapisu, widoku, okna wyboru i nagłówka.

## Dostępność i telefon

- Wszystko działa klawiaturą: Tab, Enter i spacja. `Esc` zamyka tylko okno na wierzchu: najpierw wybór dania, potem plan.
- Po wyborze dania lub zamknięciu okna wyboru fokus wraca na to samo pole. Po „✕” także na to pole, a po „Wyczyść plan” na pierwsze pole.
- Przy 360 px nie ma poziomego przewijania strony ani okna. Pola, „✕” i ikony nagłówka mają co najmniej 44 px. Rząd pięciu ikon może przejść pod tytuł „Menu”.

## Przypadki brzegowe

- Bardzo długa nazwa dania zawija się w polu i nie rozpycha siatki.
- Nazwa z HTML jest wyświetlana jako tekst.
- Nieudany zapis: pole pokazuje poprzednie danie, komunikat znika przy następnej próbie lub ponownym otwarciu planu.
- Nieudane usunięcie dania zostawia plan, danie i listę zakupów bez zmian.
- Wybranie dania, które już jest w tym polu, niczego nie zmienia i zamyka okno.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/weekPlan.ts`, `src/storage/weekPlanStorage.ts`, `src/ui/weekPlanView.ts`, `src/ui/dishPicker.ts` i ich testy `*.test.ts`
- `src/ui/headerActions.ts`, `src/ui/headerActions.test.ts`, `src/ui/icons.ts`, `src/ui/icons.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] To samo danie w dwóch polach zostaje po odświeżeniu strony. Wyczyszczenie jednego pola nie rusza drugiego.
- [ ] Cały plan da się ułożyć i wyczyścić samą klawiaturą.
- [ ] Usunięcie dania usuwa je z planu, a zmiana nazwy jest w nim widoczna.
- [ ] Przy zablokowanym zapisie nic się nie zmienia i widać błąd.
- [ ] 360 px bez poziomego przewijania, czytelnie w jasnym i ciemnym motywie.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

- Wpływ planu na listę zakupów (T30), przeciąganie (T31) i plan w kopii zapasowej (T32).
- Daty, kilka tygodni, kilka dań w jednym polu, liczba porcji, własne nazwy posiłków.
