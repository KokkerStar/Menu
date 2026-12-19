# T21 — Okna dodawania zamiast stałych formularzy

Gałąź: `t21-okna-dodawania`. Wymaga zmergowanego PR z tą specyfikacją.

## Cel

Na stronie nie ma na stałe żadnego formularza dodawania. Przyciski „+ Dodaj danie”, „Dopisz do listy” i „Dopisz do domu” otwierają okna.

## Zakres

1. `src/ui/dialog.ts`: wspólne okno na natywnym `<dialog>`.
   - `createDialog(options: { id: string; title: string; initialFocus?: string }): { element: HTMLDialogElement; body: HTMLElement; open: () => void; close: () => void }`,
   - pasek z nagłówkiem `h2` (nazwa okna przez `aria-labelledby`) i przyciskiem ✕ (`aria-label="Zamknij"`), widoczny także przy przewijaniu treści,
   - `open()` wywołuje `showModal()` i ustawia fokus na `initialFocus` (selektor w treści okna). `Esc`, blokadę tła i powrót fokusu do przycisku zapewnia przeglądarka, bez własnego kodu,
   - zamyka też ✕ i kliknięcie w tło, ale tylko gdy naciśnięcie i puszczenie były poza oknem,
   - wielokrotne `open()` i `close()` nie rzucają wyjątków. Okno nie czyści swojej treści.
2. „+ Dodaj danie”:
   - główny przycisk pod nagłówkiem karty, nad wyszukiwarką; „+” ma `aria-hidden`, dostępna nazwa to „Dodaj danie”; `aria-haspopup="dialog"` (także pozostałe dwa przyciski),
   - `renderAddDishForm`: bez własnego nagłówka, `onAdd: (dish: Dish) => string | null`. Błąd zostawia tekst i pokazuje komunikat, sukces czyści pola,
   - po udanym zapisie okno się zamyka, a pod przyciskiem widać „Dodano danie: <nazwa>.” (`role="status"`), do następnego otwarcia okna. Karta się odświeża, szkic edycji zostaje,
   - `main.ts` najpierw zapisuje dania, potem zmienia stan. Nieudany zapis: „Nie udało się zapisać danych w przeglądarce.”, nic się nie zmienia.
3. „Dopisz do listy” w panelu zakupów i „Dopisz do domu” w panelu „Mam w domu”, w miejscu obecnych formularzy:
   - okna o tych samych tytułach, z obecnym `renderCustomItemForm`, podpowiedziami i walidacją,
   - po udanym dopisaniu okno zostaje otwarte, pole jest puste i ma fokus, a pod nim widać „Dopisano: <wpisany tekst po trim>.” (`role="status"`). Komunikat znika, gdy zaczynam pisać, gdy pojawia się błąd i po ponownym otwarciu okna.
4. Zamknięcie bez zapisu zostawia wpisany tekst do odświeżenia strony.
5. `src/ui/shoppingListView.ts`: tekst pustej listy „Zaznacz dania na karcie albo kliknij „Dopisz do listy”.”.
6. `src/style.css`: okno w środku ekranu, na telefonie prawie na całą szerokość; wysokość do `100dvh` z przewijaniem wewnątrz; tło strony nie przewija się pod oknem; pola min. 16 px (iPhone nie przybliża); przyciski min. 44 px; bez poziomego przewijania od 360 px.
7. Testy:
   - `src/ui/dialog.test.ts`: otwieranie, fokus, ✕, tło, przeciągnięcie z wnętrza, powtórne wywołania,
   - `src/ui/testing/dialogPolyfill.ts`: atrapa `showModal()`/`close()` tylko dla testów (jsdom ich nie ma); nie trafia do buildu,
   - formularze: wynik `onAdd`, komunikat „Dopisano”, zachowane przypadki z dotychczasowych testów.

## Pliki, które wolno zmienić lub utworzyć

- `src/ui/dialog.ts`, `src/ui/dialog.test.ts`, `src/ui/testing/dialogPolyfill.ts`
- `src/ui/addDishForm.ts`, `src/ui/addDishForm.test.ts`
- `src/ui/customItemForm.ts`, `src/ui/customItemForm.test.ts`
- `src/ui/shoppingListView.ts`, `src/ui/shoppingListView.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Przy zamkniętych oknach nie widać żadnego pola dodawania.
- [ ] Każde okno da się otworzyć, wypełnić, zapisać i zamknąć samą klawiaturą, a po zamknięciu fokus wraca na jego przycisk.
- [ ] `Esc` nie kasuje wpisanego tekstu ani nie zmienia danych.
- [ ] Wcześniejsze funkcje działają jak dotąd, a przy starcie nic nie jest zapisywane.
- [ ] Brak nowych zależności i brak `innerHTML`.

## Poza zakresem

Zębatka i kopia zapasowa (T22), wygląd (T23), edycja dania i „Ugotowane” (zostają przy daniu).
