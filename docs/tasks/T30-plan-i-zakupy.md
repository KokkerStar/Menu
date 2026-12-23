# T30 — Plan tygodnia i lista zakupów

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t30-plan-i-zakupy`. Wymaga zmergowanego T29.

## Cel

Składniki dań z planu tygodnia same trafiają na listę zakupów, w ilości potrzebnej na cały tydzień i po odjęciu tego, co mam w domu.

## Zasady

1. Lista zakupów powstaje z planu, dań zaznaczonych na karcie i pozycji dopisanych ręcznie.
2. **Każde pole liczy się osobno.** Danie w 2 polach to podwójne składniki: `makaron 500 g` × 2 = `makaron 1 kg`.
3. **Danie, które jest i w planie, i zaznaczone na karcie, nie liczy się dodatkowo.** Liczba to większa z dwóch: liczba pól w planie albo 1 za zaznaczenie.
4. „Mam w domu” odejmujemy raz od sumy, według zasad z T26. Gdy jednostki się nie zgadzają lub brakuje ilości, zostaje obecne zachowanie.
5. Pozycje dopisane ręcznie zostają. Odhaczenie zostaje, jeśli ilość do kupienia się nie zmieniła, a znika, gdy się zmieniła (zasada z T13) albo pozycja zniknęła z listy.
6. Składniki z planu wyliczamy na bieżąco i **nie zapisujemy** ich na liście. Zaznaczenia na karcie się nie zmieniają. Formaty `menu.weekPlan.v1` i `menu.shopping.v1` zostają bez zmian.
7. Zmiana planu zapisuje plan i listę zakupów (odhaczenia) razem przez `saveAllOrNothing`.
8. **„Wyczyść listę” nie czyści planu.** Usuwa zaznaczenia i pozycje dopisane ręcznie. Rzeczy z planu zostają, a ich odhaczenia podlegają zasadzie 5. Gdy plan nie jest pusty, pytanie kończy się zdaniem „Rzeczy z planu tygodnia zostaną.”.
9. **„Ugotowane” czyści jedno pole planu z tym daniem:** pierwsze od poniedziałku, w kolejności śniadanie, obiad, kolacja. Inaczej zużyte składniki od razu wróciłyby na listę. Panel uprzedza o tym przed zapisem: „W planie zostanie wyczyszczone: poniedziałek, obiad.”. Zaznaczenie na karcie znika jak dotąd. „Mam w domu”, lista i plan zapisują się razem.

## Zakres

1. `src/domain/weekPlan.ts`: czyste funkcje liczące, ile razy potrzebne jest każde danie (zasady 2–3), i wskazujące pierwsze pole z daniem (zasada 9).
2. `src/domain/shoppingList.ts`: `buildShoppingList` przyjmuje liczbę powtórzeń dania zamiast samej listy id. Przy daniu liczonym więcej niż raz podpis na liście to „Zupa pomidorowa ×2”.
3. `src/domain/pantry.ts`: dostosowanie wywołania. „Brakuje:” i „Masz wszystko” na karcie dalej dotyczą jednego przygotowania dania.
4. `src/ui/shoppingListView.ts`: obok „Wybrane dania: N” linia „Z planu tygodnia: M” (liczba zajętych pól), gdy M > 0. „Wyczyść listę” widać tylko wtedy, gdy jest co usunąć: zaznaczone dania lub własne pozycje. Pusta lista podpowiada też plan tygodnia.
5. `src/ui/cookedPanel.ts`: opcjonalna linia o czyszczonym polu.
6. `src/main.ts`: podłączenie wszystkich miejsc, które przeliczają listę: plan, karta, „Mam w domu”, edycja i usuwanie dania, „Ugotowane”, przenoszenie kupionych, wczytanie kopii.
7. Testy każdej zasady i każdego przypadku brzegowego.

## Przypadki brzegowe

- `makaron 500 g` w 2 polach, w domu `300 g`: do kupienia `700 g`. Po wyczyszczeniu jednego pola: `200 g`.
- Składnik bez ilości w 3 polach: jedna pozycja bez ilości.
- Danie w planie i zaznaczone na karcie: odznaczenie nie zmienia listy. Jeśli nadal jest zaznaczone, po wyczyszczeniu ostatniego pola liczy się raz.
- Rzecz dopisana ręcznie, która jest też w planie: jedna pozycja, bez odejmowania zapasu (zasada z T26). Po wyczyszczeniu planu zostaje jako ręczna.
- „Przenieś kupione do domu” nie zmienia planu. Kupione rzeczy przechodzą do „Masz w domu”.
- Zmiana składników dania z planu od razu zmienia listę.
- Nieudany zapis planu lub „Ugotowane” nie zmienia planu, listy, odhaczeń ani „Mam w domu”.
- Licznik na ikonie zakupów obejmuje rzeczy z planu. Samo otwarcie strony niczego nie zapisuje.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/weekPlan.ts`, `src/domain/shoppingList.ts`, `src/domain/pantry.ts` i ich testy
- `src/ui/shoppingListView.ts`, `src/ui/cookedPanel.ts`, `src/ui/weekPlanView.ts` i ich testy
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Zmiana pola w planie od razu zmienia listę zakupów i licznik, także po odświeżeniu strony.
- [ ] Ręczne pozycje i odhaczenia rzeczy o niezmienionej ilości zostają po zmianie planu.
- [ ] Przykłady z ilościami z przypadków brzegowych dają podane wyniki.
- [ ] „Wyczyść listę” zostawia plan, a „Ugotowane” czyści dokładnie jedno zapowiedziane pole.
- [ ] Bez planu lista zakupów działa dokładnie jak dotąd.
- [ ] Brak poziomego przewijania przy 360 px, nowych zależności i `innerHTML`.

## Poza zakresem

- Liczba porcji i „gotuję raz na dwa dni”: wtedy wystarczy wpisać danie w jedno pole.
- Lista zakupów na wybrane dni, przeliczanie między rodzajami jednostek.
