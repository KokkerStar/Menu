# PLAN — Menu

## Cel

Osobista karta menu w przeglądarce, na komputerze i telefonie. Dodaję do niej dania, które znam, a gdy nie wiem, co zjeść, mogę przejrzeć kartę albo wylosować danie.

## Użytkownicy

- Na start tylko ja (właściciel).
- Bez kont i logowania. Dane zostają w przeglądarce na danym urządzeniu.

## MVP (pierwsza wersja)

1. **Karta menu.** Lista dań w stylu karty z restauracji: wyraźna nazwa, a pod nią mniejszym drukiem składniki.
2. **Dodawanie, edycja i usuwanie dania.** Prosty formularz z nazwą i składnikami. Dane zapisują się lokalnie (`localStorage`) i zostają po odświeżeniu strony.
3. **Pomoc w wyborze.** Wyszukiwanie lub filtrowanie po nazwie i składniku oraz przycisk „Wylosuj danie”.
4. **Wygląd.** Estetyczny, czytelny i responsywny, także na telefonie.
5. **Hosting.** GitHub Pages, wdrażany automatycznie z `main`.

## Model danych (MVP)

```ts
type Dish = {
  id: string;            // unikalny identyfikator (np. crypto.randomUUID())
  name: string;          // nazwa dania, niepusta
  ingredients: string[]; // lista składników, każdy jako osobny napis
};
```

Składniki są **listą napisów**, a nie jednym długim tekstem. To jedyne „przygotowanie na przyszłość”: dzięki temu później łatwo zrobić z nich listę zakupów. Dane w `localStorage` mają wersjonowany klucz (`menu.dishes.v1`), więc w razie zmiany formatu można je przenieść do nowej wersji.

## Zadania

| # | Zadanie | Opis |
|---|---------|------|
| T01 ✅ | Szkielet aplikacji | Vite + TS, Vitest, ESLint, CI w GitHub Actions, jeden przykładowy test. → `docs/tasks/T01-szkielet.md` |
| T02 ✅ | Karta menu | Model `Dish`, zapis i odczyt z `localStorage`, przykładowe dania, wyświetlanie karty. → `docs/tasks/T02-karta-menu.md` |
| T03 ✅ | Dodawanie dania | Formularz dodawania z walidacją, zapis i odświeżenie karty. → `docs/tasks/T03-dodawanie-dania.md` |
| T04 ✅ | Wybór posiłku | Wyszukiwarka po nazwie i składniku, przycisk „Wylosuj danie” (z widocznych dań). → `docs/tasks/T04-wybor-posilku.md` |
| T05 ✅ | Edycja i usuwanie | Edycja w miejscu pozycji, usuwanie z potwierdzeniem, zapasowe generowanie id bez HTTPS. → `docs/tasks/T05-edycja-usuwanie.md` |
| T06 ✅ | GitHub Pages | Automatyczna publikacja po merge do `main`, `README.md`. → `docs/tasks/T06-github-pages.md` |
| T07 ✅ | Porządki | Szkic edycji nie znika przy odświeżeniu karty, aktualne akcje w `ci.yml`. → `docs/tasks/T07-porzadki.md` |
| T08 ✅ | Kopia zapasowa | Pobranie wszystkich dań do pliku JSON i wczytanie ich z pliku (zastępuje obecne, po potwierdzeniu). → `docs/tasks/T08-kopia-zapasowa.md` |
| T09 ✅ | Lista zakupów | Wybór dań na karcie, składniki zebrane w jedną listę bez powtórzeń. → `docs/tasks/T09-lista-zakupow.md` |
| T10 ✅ | Odhaczanie zakupów | Odhaczanie kupionych rzeczy i czyszczenie listy. → `docs/tasks/T10-odhaczanie-zakupow.md` |
| T11 ✅ | Własne pozycje | Dopisywanie do listy zakupów rzeczy spoza dań. → `docs/tasks/T11-wlasne-pozycje.md` |
| T12 ✅ | Ilości składników | Opcjonalna ilość w tekście składnika („mąka 500 g”), sumowana na liście zakupów. → `docs/tasks/T12-ilosci-skladnikow.md` |
| T13 ✅ | Ilości: wygoda | Podpowiedzi w formularzach, odhaczenie znika po zmianie ilości. → `docs/tasks/T13-ilosci-wygoda.md` |
| T14 ✅ | Mam w domu | Lista rzeczy, które mam w domu („lodówka”). → `docs/tasks/T14-mam-w-domu.md` |
| T15 ✅ | Co ugotuję | Czego brakuje do dania, filtr dań, do których mam wszystko. → `docs/tasks/T15-co-ugotuje.md` |
| T16 ✅ | Zakupy i dom | Rzeczy z domu schodzą z listy zakupów, kupione trafiają do domu. → `docs/tasks/T16-zakupy-i-dom.md` |
| T17 ✅ | Pełna kopia zapasowa | Plik kopii obejmuje też „Mam w domu” i listę zakupów, stare pliki nadal działają. → `docs/tasks/T17-pelna-kopia.md` |
| T18 ✅ | Ugotowane | Po ugotowaniu zaznaczam, co się skończyło, a strona usuwa to z „Mam w domu”. → `docs/tasks/T18-ugotowane.md` |
| T19 ✅ | Ikona aplikacji | Ikona i manifest: Menu otwiera się z ekranu głównego telefonu jak aplikacja. → `docs/tasks/T19-ikona-aplikacji.md` |
| T20 ✅ | Bez internetu | Po pierwszym otwarciu strona działa także bez zasięgu. → `docs/tasks/T20-bez-internetu.md` |
| T21 ✅ | Okna dodawania | Formularze dodawania otwierają się w oknach po kliknięciu przycisku. → `docs/tasks/T21-okna-dodawania.md` |
| T22 ✅ | Ustawienia | Zębatka otwiera okno ustawień z kopią zapasową. → `docs/tasks/T22-ustawienia.md` |
| T23 ✅ | Wygląd | Motyw jasny, ciemny lub systemowy i kolor akcentu. → `docs/tasks/T23-wyglad.md` |
| T24 ✅ | Pasek ikon | Główny ekran to sama karta dań, a narzędzia otwierają się z ikon w nagłówku. → `docs/tasks/T24-pasek-ikon.md` |
| T25 ✅ | Przyciski dania | „Edytuj” i „Usuń” stoją po prawej stronie nazwy dania. → `docs/tasks/T25-przyciski-dania.md` |
| T26 ✅ | Odejmowanie zapasów | Na listę zakupów trafia tylko brakująca ilość. → `docs/tasks/T26-odejmowanie-zapasow.md` |
| T27 ✅ | Ilości na karcie | „Brakuje:”, „Masz wszystko” i filtr dań uwzględniają ilości. → `docs/tasks/T27-ilosci-na-karcie.md` |
| T28 ✅ | Błędy zapisu na karcie | Nieudany zapis przy zaznaczaniu, usuwaniu i edycji dania pokazuje błąd i niczego nie zmienia. → `docs/tasks/T28-bledy-zapisu-na-karcie.md` |
| T29 ✅ | Plan tygodnia | Okno z planem posiłków od poniedziałku do niedzieli, dania wybierane kliknięciem. → `docs/tasks/T29-plan-tygodnia.md` |
| T30 ✅ | Plan i zakupy | Składniki dań z planu same trafiają na listę zakupów. → `docs/tasks/T30-plan-i-zakupy.md` |
| T31 ✅ | Przeciąganie | Na komputerze dania można przeciągać na pola planu. → `docs/tasks/T31-przeciaganie-w-planie.md` |
| T32 ✅ | Plan w kopii | Kopia zapasowa obejmuje też plan tygodnia. → `docs/tasks/T32-plan-w-kopii.md` |
| T33 ✅ | Ilość kupionych | „Przenieś kupione do domu” zapisuje też ilość nowej rzeczy. → `docs/tasks/T33-ilosc-kupionych.md` |
| T34 ✅ | Słownik produktów | Produkty z kaloriami z etykiety, zapisane w przeglądarce. → `docs/tasks/T34-slownik-produktow.md` |
| T35 ✅ | Kalorie dania | Przelicznik i kalorie na karcie, z oznaczeniem niepełnej sumy. → `docs/tasks/T35-kalorie-dania.md` |
| T36 ✅ | Porcje i podpowiedzi | Kalorie na porcję i wybór produktów ze słownika w formularzu dania. → `docs/tasks/T36-porcje-i-podpowiedzi.md` |
| T37 ✅ | Słownik w kopii | Kopia zapasowa obejmuje też słownik produktów i porcje. → `docs/tasks/T37-slownik-w-kopii.md` |
| T38 ✅ | Szybkie dodawanie produktów | Kliknięcie brakującego składnika na karcie otwiera formularz słownika. → `docs/tasks/T38-szybkie-dodawanie-produktow.md` |
| T39 ✅ | Zamykanie propozycji | Kartę „Może dziś” zamyka `×` lub `Escape`, a po usunięciu lub odfiltrowaniu dania znika sama. → `docs/tasks/T39-zamykanie-propozycji.md` |
| T40 ✅ | Kalorie w planie | Suma kalorii każdego dnia, po jednej porcji z posiłku. → `docs/tasks/T40-kalorie-w-planie.md` |
| T41 ✅ | Wygląd i ruch | Przyklejony, półprzezroczysty nagłówek, płynne okna, reakcja na dotyk i ustawienia dostępności. → `docs/tasks/T41-wyglad-i-ruch.md` |

MVP jest gotowe i opublikowane: <https://kokkerstar.github.io/Menu/>. Lista zakupów z ilościami (T09–T13), „lodówka” (T14–T16), pełna kopia zapasowa (T17), „Ugotowane” (T18), aplikacja na telefon (T19–T20), okna i ustawienia (T21–T23), pasek ikon (T24), przyciski przy nazwie dania (T25), odejmowanie zapasów na liście zakupów i karcie dań (T26–T27), obsługa błędów zapisu na karcie dań (T28), plan tygodnia połączony z listą zakupów (T29–T32), ilość kupionych rzeczy (T33) oraz kalorie dań na podstawie własnego słownika produktów, uzupełnianego też z karty (T34–T38), działają.

## Przyszły kierunek (NIE w MVP)

Zapisuję te pomysły tylko po to, żeby nie zamknąć sobie drogi. **Nie budujemy ich teraz** i nie dodajemy do nich kodu „na zapas”.

- Później ewentualnie: kategorie dań.
- Na telefonie okna wysuwane od dołu, które można zamknąć pociągnięciem palca.
- Słownik produktów, etap V2: pobranie produktu po kodzie EAN z Open Food Facts. Tylko na przycisk, z możliwością poprawy przed zapisem, a bez internetu słownik działa dalej. Przed specyfikacją trzeba sprawdzić, ile polskich produktów ma tam dane, oraz warunki licencji ODbL.

Do tych funkcji wystarczy, że składniki są listą napisów i że dane mają wersję.

## Poza zakresem MVP

Logowanie, serwer, baza danych, synchronizacja między urządzeniami, zdjęcia dań.
