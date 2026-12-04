# Plan Pixel Builders

Podstawą odbioru jest SPEC.md v2.0 z uściśleniami zapisanymi na początku dokumentu. Projekt rozpoczął się od katalogu zawierającego specyfikację.

1. Skonfigurować przypięty stos npm, TypeScript strict, Vite, testy i CI.
2. Zbudować czystą symulację 60 Hz, walidator map, pięć misji i testy domenowe oraz integracyjne.
3. Połączyć klawiaturę i dwa pady wspólnymi komendami, przetestować sesje połączeń, fokus i pauzę.
4. Uruchomić City Hall z oryginalnym tłem, animacją, HUD i dźwiękiem. Przygotować cztery kolejne sylwetki oraz odbiór śmigłowcem.
5. Domknąć menu, ustawienia, potwierdzenie przerwania gry, gratulacje za ukończenie wybranej misji i skalowanie telewizyjne.
6. Sprawdzić reguły importów, deterministyczność, pokrycie, ukończenie rzeczywistych map i przepływy w Chromium oraz Firefox.
7. Zweryfikować statyczny build pod dwiema ścieżkami. Udokumentować wyniki, wdrożenie i osobne próby sprzętowe właściciela.

## Realizacja przed aktualizacją zasad budowy

| Etap                                  | Stan i dowód                                                                                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Specyfikacja i plan                   | Przeczytano SPEC.md v2.0 i zapisano kolejność prac przed implementacją                                                                                                   |
| Narzędzia i architektura              | Zainstalowano przypięte zależności z lockfile. Reguły warstw i fixture naruszeń przechodzą                                                                               |
| Domena i mapy                         | Działa symulacja 60 Hz. Pięć map przechodzi walidację, graf ruchu i test rzeczywistej budowy                                                                             |
| Wejście                               | Dwa pady, klawiatura i tryb mieszany przeszły próby automatyczne                                                                                                         |
| Pierwsza plansza oraz cztery następne | 228 pól zbudowanych przez sterowanie w obu przeglądarkach, każda ewakuacja wymagała obu osób                                                                             |
| Oprawa i interfejs                    | Gotowe sceny, animacje, lokalne WAV, polski interfejs i kontekstowe podpowiedzi. Odświeżono grafikę w stylu Atari 2600, powiększono cegły do 16×8 i przygaszono panoramę |
| Automatyczny odbiór                   | Pełne npm run check przeszło. Porównano 46 wzorców wizualnych                                                                                                            |
| Pakiet statyczny i instrukcja         | dist gotowy. Zweryfikowano katalog główny i podkatalog na serwerze lokalnym                                                                                              |
| Odbiór właściciela                    | Pozostają próby klawiatury, dwóch fizycznych padów na TV i docelowego hostingu według TESTING.md                                                                         |

## Aktualizacja zasad budowy

- Pięć map opisuje prostokątną strefę montażu i osobny obrys budowli. Każdy podest obsługuje dwa rzędy cegieł o wymiarach 16 × 8 pikseli.
- Tablica PLAN przy lewym magazynie odsłania obrys na sześć sekund gry. Wszystkie zamontowane cegły wyglądają jednakowo i każdą można odzyskać pustymi rękami. Ewakuacja wymaga dokładnego odwzorowania budowli oraz obecności obu graczy na lądowisku.
- HUD pokazuje wybrany poziom i liczbę cegieł na murze. Zegar zapisuje czas od startu do wejścia na lądowisko. Gra działa bez punktacji i limitu czasu. Przeglądarka zachowuje ustawienia sterowania, muzyki i efektów.
- Menu zawiera „Graj”, „Ustawienia” i „Instrukcja”. Instrukcja ma osobne strony z celem gry, sterowaniem, budową, przeszkodami i planszami.
- Z ekranu ekipy można wybrać dowolną z pięciu niezależnych misji. Enter lub A wybiera podświetloną planszę i wraca do ekipy. Czerwony × wraca do ekipy z dotychczasową planszą. Medalowi towarzyszą niezależne czasy solo i w parze w stałych kolumnach.
- Test integracyjny wykonuje pomyłkę, odzyskanie cegły, pełną budowę i wspólną ewakuację na każdej z pięciu plansz. Bieżące wyniki testów automatycznych i status prób sprzętowych zawiera [TESTING.md](TESTING.md).

## Przerwanie gry i HUD

Esc lub Start zatrzymuje symulację i otwiera ekran ekipy. Można wtedy zmienić wygląd, klawisze i udział drugiego gracza. Zielony ✓ wznawia misję. Czerwony × otwiera potwierdzenie wyjścia. Po odłączeniu pada ekran ekipy wskazuje odłączony kontroler.

HUD podczas gry zawiera nazwę budowli, czas i licznik zamontowanych cegieł.

## Wysokie budowle

1. Porównać wysokość, uskoki dachu, okna i prześwity na ilustracji z opisem rzędów w poradniku red_soul.
2. Przeprojektować pięć misji na 20 rzędów, zachowując po dwie warstwy cegieł na podeście. Zapewnić dostęp do górnego podestu wspólną drabiną na kółkach.
3. Dobrać kolory muru i kontrast rusztowań, tak aby okna i obrysy można było rozpoznać z kanapy. Usunąć dolny pasek podpowiedzi.
4. Sprawdzić dostępność każdego pola dla obu graczy, budowę i wspólny odlot w obu przeglądarkach oraz wygląd ukończonych sylwetek.

Wszystkie pięć projektów przeszło sprawdzenie grafu ruchu oraz próbę pełnej budowy i odlotu. Liczby cegieł wynoszą kolejno 136, 100, 131, 116 i 152. Porównanie ukończonych sylwetek jest częścią testu Playwright w obu przeglądarkach.

## Zakończenie misji

Po wejściu wszystkich aktywnych budowniczych na czynne lądowisko rozpoczyna się odlot śmigłowca. Pełną animację zamyka ekran „Gratulacje!” z medalem obok nazwy budowli i czasu oraz z jednym zielonym ✓. Potwierdzenie przez Enter lub A na padzie prowadzi do menu głównego. Ten sam przebieg dotyczy każdej z pięciu misji. Przy następnym wyborze budowli podłączone pady pozostają przypisane do graczy.

## Wybór ekipy i przeszkody

1. Udostępnić pięć wyglądów i tryb jednoosobowy przed wyborem startu. Zapisywać wygląd i liczbę graczy.
2. Ujednolicić zasady budowy oraz migrować ukończone plansze z poprzednich medali.
3. Dodać upadek z miganiem po palecie, burzę na dachu oraz psa przesuwającego drabinę w obecności budowniczych, a złodziej ma kraść cegły i uciekać podskokami po zauważeniu gracza na dole.
4. Sprawdzić ukończenie wszystkich plansz samodzielnie i w parze, odtworzenie zapisu, sterowanie i produkcyjny build w obu przeglądarkach.

## Dzień, noc i ptaki

1. Oprzeć dwuminutowy cykl tła na krokach symulacji i zachować kontrast pierwszego planu.
2. Dodać parę ptaków odpoczywających przy końcach kolejnych podestów i reagujących na budowniczych na tym samym piętrze.
3. Sprawdzić świt, zmierzch, zatrzymanie cyklu na pauzie oraz lądowanie i odlot ptaków w obu przeglądarkach.

## Wersje językowe i układ instrukcji

1. Przetłumaczyć interfejs, komunikaty i instrukcję. Tłumaczyć nazwy budowli po stałych identyfikatorach.
2. Dodać wybór języka do ustawień gry i zachować go z resztą preferencji. Starsze profile zaczynają po polsku.
3. Utrzymać rozmiary stron i pozycje nawigacji instrukcji. Pominąć nieaktywne strzałki oraz podpowiedzi pod nawigacją.
4. Sprawdzić zapamiętanie języka, oba sposoby nawigacji, układ każdej strony oraz budowę i zapis medalu w obu językach.
