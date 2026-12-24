# T33 — Ilość przy „Przenieś kupione do domu”

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t33-ilosc-kupionych`.

## Cel

Kupiona rzecz, której nie było w domu, trafia do „Mam w domu” razem z ilością. Dziś zapisuje się sama nazwa („makaron”), a wpis bez ilości oznacza „mam dość na wszystko”. Dlatego kolejne dania z planu nie dodają makaronu do zakupów.

## Zasady

1. Nowa rzecz z dokładnie jedną znaną ilością trafia do domu z tą ilością: `makaron 500 g`.
2. Rzecz bez ilości, z ilościami w kilku jednostkach albo z częścią „bez podanej ilości” trafia jako sama nazwa, jak dziś.
3. Rzecz, która już jest w domu, działa jak dziś (T26, zasada 6): wpis z ilością rośnie, a wpis bez ilości zostaje bez zmian.
4. Zapisuje się ilość z listy zakupów, a nie wielkość opakowania. Większe opakowanie poprawiam ręcznie w „Mam w domu”.
5. Wpisy zapisane wcześniej bez ilości się nie zmieniają.

Zmienia to T26, zasada 6: „nowa rzecz trafia do domu jako sama nazwa”.

## Zakres

1. `src/domain/pantry.ts`: `moveBoughtToPantry` według zasad 1–2. Tekst wpisu to nazwa i `formatQuantities`.
2. Testy zasad i przypadków brzegowych. Obecne testy, które oczekują samej nazwy, zmieniamy tylko tam, gdzie wynika to z zasady 1.

## Przypadki brzegowe

- Plan: makaron `500 g`, w domu nic. Po kupieniu i przeniesieniu w domu jest `makaron 500 g`, a makaron jest w „Masz w domu”. Drugie danie z makaronem `500 g` dodaje do zakupów `500 g`.
- `jajka 6` → `jajka 6 szt.`, `mleko 1,5 l` → `mleko 1,5 l`. Wpis odczytany ponownie daje tę samą nazwę i ilość.
- `makaron 1 kg + 2 szt.` i `mąka 500 g + bez podanej ilości` → sama nazwa.
- Rzecz dopisana ręcznie z ilością działa tak samo jak składnik dania.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/pantry.ts`, `src/domain/pantry.test.ts`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Przykład z planem działa w przeglądarce, także po odświeżeniu strony.
- [ ] Format „Mam w domu” i kopii zapasowej się nie zmienia.

## Poza zakresem

Pytanie o wielkość opakowania przy kupowaniu, automatyczne odejmowanie zużytych ilości po „Ugotowane”.
