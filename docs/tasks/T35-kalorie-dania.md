# T35 — Kalorie dania

**Status: proposed.** Merge PR z tą specyfikacją oznacza jej akceptację.

Gałąź: `t35-kalorie-dania`. Wymaga zmergowanego T34.

## Cel

Karta pokazuje, ile kalorii ma całe danie, i mówi wprost, gdy części składników nie da się policzyć.

## Przelicznik

`src/domain/nutrition.ts`, czyste funkcje bez DOM i zapisu:

```ts
type MissingReason = 'no-product' | 'no-amount' | 'no-conversion';

type DishNutrition = {
  kcal: number;                                  // suma policzonych składników
  protein: number | null;                        // null, gdy suma byłaby niepełna
  fat: number | null;
  carbs: number | null;
  countedIngredients: number;
  missing: { name: string; reason: MissingReason }[];
};
```

1. Ilość czyta istniejący `parseIngredient`. `kg`, `dag` i `l` są już tam zamieniane na `g` i `ml`.
2. Ilość w jednostce produktu: `wartość na 100 × ilość / 100`.
3. Ilość w sztukach, łyżkach, opakowaniach itd.: najpierw `ilość × przelicznik produktu`, potem jak wyżej.
4. **`g` i `ml` nie zamieniają się na siebie**, bo zależy to od gęstości. Wynik to `no-conversion`.
5. Składnik bez produktu, bez ilości albo bez przelicznika trafia do `missing`, a reszta dania liczy się normalnie.
6. **Produkt z 0 kcal i bez białka, tłuszczu i węglowodanów (brak lub 0) liczy się jako zero także bez ilości i przelicznika.** Inaczej sama „sól” robiłaby każde danie niepełnym.
7. Składnik wpisany dwa razy liczy się dwa razy, a w `missing` jego nazwa jest raz.
8. Białko, tłuszcz lub węglowodany mają wartość tylko wtedy, gdy zna je każdy składnik. W przeciwnym razie `null`. Produkt z zasady 6 liczy się jako zero.
9. Liczymy na pełnych wartościach, a zaokrąglamy dopiero przy wyświetlaniu: kalorie do 1 kcal, reszta do 0,1 g.

## Wyświetlanie

- Wszystko policzone: „Całe danie: 1250 kcal · białko 45 g · tłuszcz 30,5 g · węglowodany 180 g”. Wartości `null` pomijamy.
- Część bez danych: „Całe danie: co najmniej 850 kcal” i niżej „Brak danych kcal: masło (nie ma w słowniku), jajka (ile waży 1 szt.?), oliwa (brak ilości)”.
- Nic nie policzono: „Brak danych kcal”.
- Danie bez składników albo pusty słownik: żadnej linii, karta jak dotąd.
- Niepełny wynik wyróżnia tekst, nie sam kolor.

## Zakres

1. `src/domain/nutrition.ts`: przelicznik i teksty.
2. `src/ui/menuView.ts`: opcjonalna linia pod składnikami.
3. `src/main.ts`, `src/style.css`: podłączenie. Zmiana słownika lub dania od razu odświeża kartę.
4. Testy każdej zasady i każdego przypadku brzegowego.

## Przypadki brzegowe

- `makaron 0,5 kg` przy 350 kcal/100 g: 1750 kcal.
- `jajka 3` przy 140 kcal/100 g i 1 szt. = 60 g: 252 kcal. Bez przelicznika: `no-conversion`.
- `makaron 1 opak.` przy 1 opak. = 500 g działa jak `makaron 500 g`.
- `oliwa 30 ml` przy wartościach na 100 g: `no-conversion`.
- `sól` bez ilości przy 0 kcal: danie zostaje pełne.
- Usunięcie produktu od razu zmienia wynik na niepełny.
- Trzy składniki po 0,4 kcal dają razem 1 kcal, nie 0.

## Pliki, które wolno zmienić lub utworzyć

- `src/domain/nutrition.ts`, `src/domain/nutrition.test.ts`
- `src/ui/menuView.ts`, `src/ui/menuView.test.ts`
- `src/main.ts`, `src/style.css`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] Przykłady z przypadków brzegowych dają podane wyniki.
- [ ] Niepełna suma jest zawsze oznaczona i mówi, czego brakuje.
- [ ] Lista zakupów, „Mam w domu” i plan działają bez zmian.
- [ ] Pliki w `src/ui/` (poza testami) nie importują z `src/storage/`.
- [ ] Brak poziomego przewijania przy 360 px, nowych zależności i `innerHTML`.

## Poza zakresem

Ręczne wpisanie kalorii całego dania, suma dnia lub tygodnia, cele kaloryczne, straty przy gotowaniu.
