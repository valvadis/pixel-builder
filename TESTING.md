# Weryfikacja wydania 1.0.0

## Wyniki lokalne — 4 grudnia 2026

Środowiskiem lokalnego `npm run check` był macOS 26.7.3 arm64 z Node 24.22.1. Playwright 1.56.1 używał Chromium Headless Shell 141.0.7390.37 i Firefoksa 142.0.1. CI jest skonfigurowane w repozytorium. Poniższe wyniki pochodzą z lokalnego wykonania.

| Weryfikacja                                                             | Wynik                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint, Prettier, TypeScript strict i osobna kompilacja rdzenia bez DOM | Przeszły                                                                                                                                                                                                                                                                                                  |
| Vitest — jednostkowe                                                    | 126/126                                                                                                                                                                                                                                                                                                   |
| Vitest — integracyjne                                                   | 29/29                                                                                                                                                                                                                                                                                                     |
| Vitest — architektoniczne                                               | 4/4                                                                                                                                                                                                                                                                                                       |
| dependency-cruiser                                                      | 49 modułów, 130 zależności, 0 naruszeń                                                                                                                                                                                                                                                                    |
| Vite — produkcyjny katalog statyczny                                    | Build przeszedł                                                                                                                                                                                                                                                                                           |
| Playwright — Chromium                                                   | 32/32                                                                                                                                                                                                                                                                                                     |
| Playwright — Firefox                                                    | 32/32                                                                                                                                                                                                                                                                                                     |
| Porównania wizualne w E2E                                               | Menu, wybór poziomu, pusty plac, podgląd planu, budowa, pies przy drabinie, złodziej, kradzież cegły, paleta na haku, pauza z ekranem ekipy, przerwanie gry, wybór postaci, piorun, gratulacje, medale, noc, odpoczywające ptaki, pięć ukończonych budowli i pięć stron instrukcji w obu silnikach, 46/46 |

Pokrycie V8 obejmuje cały kod w `src/domain` i `src/application`. Pozostałe warstwy są sprawdzane przez osobne testy zachowania, architektury i przeglądarki.

| Miara      | Próg |          Wynik |
| ---------- | ---: | -------------: |
| Linie      |  90% | 100% (968/968) |
| Instrukcje |  90% | 100% (968/968) |
| Funkcje    |  90% |   100% (54/54) |
| Gałęzie    |  85% | 100% (433/433) |

## Co sprawdzono

- Na każdej z pięciu plansz obie postacie dosięgają magazynów, tablicy, lądowiska i każdego pola muru. Graf ruchu sprawdza także możliwość powrotu z dachu po przetoczeniu drabiny na drugi koniec placu. Każde z dziesięciu pięter mieści dwa rzędy cegieł.
- Testy budowy obejmują równoczesne akcje, przekazanie cegły, zwrot do magazynu, budowę poza obrysem, demontaż prawidłowej cegły i ponowne zamknięcie lądowiska. W E2E porównano piksele cegły w obrysie i poza nim. Podgląd z tablicy działa przez 360 kroków i zatrzymuje się podczas pauzy.
- Testy integracyjne ukończyły każdą z pięciu plansz w pojedynkę i w parze. Playwright kończy wszystkie pięć misji z dwoma wirtualnymi padami. Oddzielny scenariusz przechodzi przez pięć portretów, wybiera jeden z nich i kończy misję solo mimo odłączenia kontrolera drugiego gracza. [Ukończone budowle](tests/e2e/visual/chromium/buildings.png)
- W próbach złodzieja gracz schodzi na ziemię przed kradzieżą, a postać zawraca z bieżącej pozycji. Na pustym parterze złodziej może wyjąć cegłę spod drugiej. Scenariusz budowy sprawdza uzupełnienie dziury i rozpoznanie gotowego obrysu po kradzieży nadmiarowej cegły. Playwright porównuje sceny kradzieży i ucieczki bezpośrednio na płótnie i osobno sprawdza tekst licznika w HUD.
- Testy psa sprawdzają pojawienie się od krawędzi placu, dostępność obu magazynów i przesunięcie drabiny, gdy budowniczy stoi na ziemi.
- Playwright sprawdza pełne dwie minuty cyklu tła, płynny zmierzch i świt, zatrzymanie na pauzie oraz zachowanie kolorów cegły i wyglądu postaci w nocy. Test obserwuje przylot ptaków na podest, przejście budowniczego pod nimi i ich odlot po wejściu budowniczego na to samo piętro. [Plac nocą](tests/e2e/visual/chromium/night.png)
- Testy palety obejmują ostrzeżenie, zakres dwóch pól, pionowy upadek budowniczego z miganiem i ponowną budowę po podniesieniu ładunku. Testy burzy sprawdzają odstęp pomiędzy błyskami, ostrzeżenie, ochronę niższych pięter, błysk całej planszy, pozycję w trakcie upadku i miganie.
- Dwa ukończenia Ratusza w parze i jedno solo potwierdzają niezależne wyniki, zachowanie szybszego czasu po odświeżeniu i wyrównanie obu kolumn przed pojawieniem się medalu i po nim. Testy obejmują również zmianę liczby graczy, zatrzymanie zegara na pauzie i podczas odlotu, dawne odznaczenia, reset nagród i błędy zapisu.
- Instrukcja jest dostępna klawiaturą i padem. Test zmienia przypisanie klawisza, sprawdza jego etykietę w instrukcji, przechodzi przez pięć stron, porównuje wymiary panelu i pozycje nawigacji oraz potwierdza respektowanie preferencji ograniczonego ruchu.
- Test języka sprawdza zmianę z polskiego na angielski, odczyt wybranego języka i klawiszy po odświeżeniu, angielską instrukcję, listę plansz, pauzę i pełną budowę. Weryfikuje zachowanie języka po przywróceniu ustawień, a po powrocie do polskiego sprawdza ten sam medal i czas.
- Naciśnięcie Enter lub A raz na podświetlonej planszy ustawia ją na ekranie ekipy. Test klawiatury sprawdza powrót z listy z zachowaniem planszy, a następnie przesuwa postać prawdziwymi naciśnięciami klawiszy w deterministycznych klatkach. Sprawdza pozycję z canvasu, ułożenie cegły i pusty plac po ponownym uruchomieniu planszy.
- Testy sprawdzają obecność ikon przy wszystkich ustawieniach i przypisaniach klawiszy oraz brak reakcji menu na kliknięcie. Pozostałe próby sterowania obejmują klawiaturę, dwa pady i tryb mieszany, martwą strefę, nawigację, przechwytywanie i zapis własnego klawisza, przełączniki muzyki i efektów, odłączenie kontrolera i powrót z pauzy po utracie fokusu. Wspólna budowa dwóch osób z jednej klawiatury również przebiega w deterministycznych klatkach: prawdziwe klawisze przesuwają obie postacie o odliczoną liczbę kroków, a pozycje są sprawdzane po zatrzymaniu. W HUD widać liczby oraz nazwę budowli, a pauza po opuszczeniu okna otwiera ekran ekipy. Esc i Start otwierają ekran ekipy w trakcie misji. Testy zmieniają klawisz i przełączają drugiego gracza bez utraty budowy. Wznawiają grę po anulowaniu wyjścia i sprawdzają pusty plac po zatwierdzeniu wyjścia i ponownym starcie.
- W Chromium i Firefoksie sprawdzono rozpoczęcie odtwarzania pętli muzycznej, zaplanowanie kolejnego przebiegu, wyciszenie i odczyt preferencji po ponownym uruchomieniu. W tym samym teście efekt pobrania cegły odtwarza się przy wyłączonej muzyce.
- Dla rozmiarów 800×600, 1920×1080 i 3840×2160 sprawdzono proporcje, brak przewijania, widoczny fokus i bezpieczne marginesy HUD. Tryb pełnoekranowy testuje rzeczywistą aktywację klawiszem Enter, wyśrodkowanie obrazu w obu osiach i poprawny powrót do okna w Full HD i 4K. Wzorce graficzne obejmują także portrety, błysk na dachu, wynik misji i kolekcję medali. [Wybór poziomu ze zdobytymi medalami](tests/e2e/visual/chromium/medals.png)
- Testy architektury sprawdzają zakazane zależności, brak cykli, AST rdzenia, izolację Gamepad API, brak komunikacji sieciowej w grze oraz zbudowanie kompletnego katalogu statycznego w budżecie (3 pliki, JS ≤ 40 kB i CSS ≤ 5 kB po gzip, całość ≤ 120 kB). Wtyczka Vite dowodzi osiągalności każdej planszy przy każdym `npm run build`; test odrzuca uszkodzoną planszę z nazwą pliku, a paczka nie zawiera kodu przeszukującego graf. Zbudowaną grę uruchamiamy pod `/` i `/gry/pixel-builders/`. Po załadowaniu wyłączamy sieć i próbujemy pobrać cegłę oraz otworzyć pauzę.

## Odtworzenie i artefakty

```sh
nvm use
npm ci
npx playwright install chromium firefox
npm run check
```

Dla samego E2E wykonaj najpierw `npm run build`, potem `npm run test:e2e`. Playwright uruchamia serwer testowy na interfejsie loopback. Raporty powstają w `coverage/index.html`, `coverage/coverage-summary.json` i `playwright-report/index.html`. Błędy E2E zachowują ślad i zrzut w `test-results/`. Workflow archiwizuje raporty i materiały diagnostyczne.

Obejrzano obrazy z obu silników przed zapisaniem wzorców w `tests/e2e/visual/`. W każdej przeglądarce porównywane są tylko piksele planszy w kontrolowanym stanie. Automatyczna aktualizacja jest wyłączona. Przy celowej zmianie grafiki otwórz oczekiwany obraz, wynik i różnicę w raporcie. Dopiero po przeglądzie zastąp odpowiedni plik PNG i uruchom porównanie ponownie. System i dostępne fonty mogą wpływać na rasteryzację napisów.

## Akceptacja sprzętowa i hosting

| Próba                                                      | Status      | Kryterium dla właściciela                                                                       |
| ---------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| Dwa fizyczne pady USB/Bluetooth, komputer przez HDMI do TV | Niewykonana | 15–30 min gry razem, nawigacja od menu, rozłączenie i ponowne dołączenie, odczuwalne opóźnienie |
| Czytelność, dźwięk i pełny ekran na rzeczywistym TV        | Niewykonana | Oceniać z 2–3 m, sprawdzić overscan, słyszalność sygnałów i zezwolenie fullscreen               |
| Dwie osoby przy jednej fizycznej klawiaturze               | Niewykonana | 15 min gry, równoczesny ruch i akcje, ghosting, wygoda, tempo i frajda                          |
| Docelowa domena MyDevil z HTTPS                            | Niewdrożona | Po publikacji sprawdzić menu, assety, grę i audio na docelowym URL                              |

Przy odbiorze zapisz datę, modele obu padów i typ połączenia, model telewizora lub klawiatury, system, wersję przeglądarki, rozdzielczość i wynik każdej próby. Natywne przeglądarki Smart TV pozostają poza gwarantowanym scenariuszem.
