# Architektura Pixel Builders

## Przepływ jednej klatki

1. `src/main.ts` tworzy magazyn preferencji, adapter wejścia, sesję z listą pięciu misji i interfejs. Przekazuje funkcję klatki do pętli `requestAnimationFrame`.
2. Pętla w `src/scenes` wywołuje ją w każdej klatce. Adapter scala natywne zdarzenia klawiatury ze stanem padów z Gamepad API. Zwraca parę komend zawierających dwie osie, zbocze oraz bieżący stan tego samego przycisku akcji. Menu dostaje osobno ruch fokusu, potwierdzenie, powrót i pauzę.
3. `GameSession.advance` buforuje zbocza do najbliższego ticka. Akumulator pracuje w kroku 1/60 s, wykonując do pięciu ticków na klatkę. Pauza zeruje akumulator i oczekujące akcje. Wznowienie zachowuje stan muru i obu postaci.
4. Czysta funkcja `playTick` oblicza pozycje obu postaci, rozstrzyga akcje w kolejności P1/P2 i zwraca nowy stan oraz zdarzenia. Współrzędne gracza wskazują środek pod stopami. Odległość do cegły mierzy się od punktu osiem pikseli powyżej stóp.
5. Pętla rysująca na jednym płótnie Canvas 2D 320 × 240 i polski HUD czytają snapshot. Zdarzenia uruchamiają lokalne dźwięki i animację montażu. Położenie postaci w testach E2E można obserwować na obrazie rysowanym na płótnie. Dwa opisy dostępności informują czytniki ekranu, czy budowniczowie niosą cegłę.

## Granice odpowiedzialności

| Katalog                                  | Odpowiedzialność                                                                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain`                             | Typy, fizyka kafelkowa, zasięg, dostępne pola, montaż, demontaż i gotowość do ewakuacji                                                                 |
| `src/application`                        | Stan sesji, stały krok symulacji, uruchomienie i zakończenie wybranej misji, pauza i ewakuacja                                                          |
| `src/levels`                             | Pięć niezależnych map JSON, walidacja struktury w runtime (`parseLevel`) i dowód osiągalności (`proveReachable`, `tools/prove-levels.ts`) przy buildzie |
| `src/adapters/input`                     | Klawisze, remap, próbki padów, sesje połączeń, repeat, blur i ukrycie karty                                                                             |
| `src/adapters/storage`                   | Port `PreferencesStore`, walidacja trwałego zapisu i obsługa niedostępnego storage                                                                      |
| `src/adapters/art`, `src/adapters/audio` | Oryginalny pixel art i animacja Canvas 2D oraz dźwięk syntetyzowany lokalnie i odtwarzany przez Web Audio                                               |
| `src/scenes`                             | Pętla klatek, jedno płótno Canvas 320×240, wybór rysowanego ekranu (menu, gra, wyniki)                                                                  |
| `src/ui`                                 | HUD, opisy dla czytników ekranu, fokus, menu i obsługa Fullscreen API                                                                                   |

Domena używa wyłącznie danych wejściowych. Osobna konfiguracja TypeScript kompiluje rdzeń z biblioteką ES2022. Systemowy zegar, storage, Gamepad API i płótno pozostają poza tym obszarem. `GameSession` jest właścicielem stanu misji. Sceny nie utrzymują osobnej fizyki. Oddzielny stan prezentacji obejmuje fokus, ustawienia, animacje i wybór panelu.

Kontroler menu przechowuje wybór roboczy i zatwierdzony, aby anulowanie przywracało poprzednią budowlę. Lista pochodzi z definicji map dostępnych w sesji. `GameSession.start` sprawdza indeks i inicjalizuje wybraną misję. Każda z pięciu misji przechodzi po zakończeniu lotu w fazę `levelComplete`. Nad tłem sceny Results interfejs pokazuje „Gratulacje!”, nazwę budowli i jeden zielony ✓. Dopiero jego aktywacja klawiszem Enter lub przyciskiem A przywraca fazę `menu` i ekran główny. Przydziały podłączonych padów do graczy zachowuje adapter wejścia, więc na kolejną budowę można ruszyć w tym samym składzie.

Esc i Start podczas budowy pauzują sesję i otwierają ten sam ekran ekipy co przed misją. W trakcie pauzy pokazuje on przyciski wznowienia i przerwania oraz informacje o odłączonym kontrolerze. Zmiana klawiszy korzysta z istniejącego adaptera i zapisu ustawień. `GameSession.setCrew` przełącza drugą postać na pauzie, zwalnia jej uchwyt z wyrównaniem drabiny do kolumny oraz zachowuje stan budowy i pierwszego gracza. Wyjście wymaga potwierdzenia w osobnym dialogu.

## Rozstrzyganie akcji

Moduł planszy ma 8 × 8 pikseli, a pole montażowe i cegła mają 16 × 8 pikseli. W każdym JSON prostokąt `buildArea` określa pełną strefę montażu. Macierz `blueprint` opisuje obrys znakami `#`, otwory znakami `o`, a pozostałe puste pola kropkami. Loader wytwarza ze współrzędnych stabilne identyfikatory wszystkich miejsc, listę identyfikatorów obrysu i położenie otworów.

Wszystkie pięć projektów ma 20 rzędów. Każde z dziesięciu pięter obejmuje dwa rzędy. Pola strefy budowy wypełniają prostokąt również przy bocznych uskokach i w otworach bramy. Magazyny znajdują się po obu stronach, ruchoma drabina przecina wszystkie podesty, a strefa odbioru leży na najwyższym podeście w obrębie szczytu danej budowli. Pole niesie wysokość podestu `floorY` i identyfikator podparcia `supportId`. Pole dolnego rzędu opiera się na podeście. Górne wymaga cegły w dolnym rzędzie tej samej kolumny. Walidator sprawdza, czy strefa mieści się na planszy, jej szerokość odpowiada całkowitej liczbie cegieł, podest obejmuje całą kondygnację, a każde górne pole obrysu ma dolne pole obrysu. Dla obu spawnów buduje skierowany graf pozycji z tej samej funkcji ruchu, którą wykonuje gra. Weryfikuje pełną dostępność pól z ich pięter, magazynów i strefy odbioru.

Interakcja tuż przy tablicy ma pierwszeństwo i pozwala obejrzeć plan z cegłą w rękach. `planStation` wyznacza miejsce na ziemi na lewo od magazynu. Z tej samej pozycji korzystają symulacja, walidator map i renderer. `planPreviewTicks` w stanie sesji odmierza 360 kroków od ostatniej interakcji. Pauza zatrzymuje podgląd, a rozpoczęcie etapu go zeruje.

`closestSlot` wybiera najbliższe dostępne miejsce w promieniu 16 pikseli na aktualnym podeście. Remisy rozstrzyga identyfikator pola. Jeśli gracze wybrali to samo miejsce w tym samym ticku, drugi zachowuje materiał. Przekazanie w parze jest atomowe. Przy pustych rękach `nearestRecoverable` wybiera najbliższą zamontowaną cegłę, która nie podpiera innej. Odzyskana cegła wraca do rąk gracza, a licznik zamontowanych cegieł wynika wprost ze stanu muru.

`isBuildComplete` sprawdza dokładną zgodność zbioru zamontowanych cegieł z obrysem. Ostatnim krokiem może być dołożenie brakującej cegły albo zdjęcie nadmiarowej. Zdarzenie `ready` sygnalizuje gotowość lądowiska. Zdjęcie poprawnej cegły ponownie otwiera budowę. Stan muru zostaje utrwalony, gdy wszyscy aktywni gracze wejdą na czynne lądowisko i rozpocznie się 60-tickowa animacja ewakuacji. HUD wyświetla nazwę budowli, czas i licznik zamontowanych cegieł. Czas wynika z `GameState.ticks`, który zatrzymuje się na pauzie i po rozpoczęciu animacji ewakuacji. UI formatuje go w minutach i sekundach w trzech miejscach, w HUD, przy medalu na liście plansz i w gratulacjach.

## Drabina i przeszkody

Każdy JSON określa wysokość drabiny, pozycję początkową oraz granice ruchu jej kół. Stan sesji przechowuje rzeczywistą współrzędną poziomą i identyfikator osoby trzymającej uchwyt. Gracz z wolnymi rękami przy podstawie może przetoczyć drabinę, trzymając chwyt i kierunek. Puszczenie zatrzaskuje koła na siatce o szerokości cegły. Położenie podestów pozwala dojść z każdego piętra do wszystkich miejsc parkowania. Obie osoby mogą korzystać ze szczebli jednocześnie.

Przy podstawie drabiny domena rozstrzyga gest gracza z pustymi rękami. Krótkie naciśnięcie uruchamia zwykłą akcję. Przytrzymanie z kierunkiem poziomym rozpoczyna przetaczanie, również wtedy, gdy obok leży cegła. Przytrzymanie na miejscu pozwala przytrzymać koła podczas próby pchnięcia przez psa.

Palety, burza, pies i złodziej używają deterministycznych liczników. Paleta strąca trafioną postać aż na grunt pod miejscem uderzenia, a błysk rozjaśnia planszę i strąca budowniczych z najwyższego podestu. Oba zdarzenia odbierają niesiony materiał i uruchamiają 90 ticków odporności. Renderer miga postacią w tym przedziale. Pies wbiega zza naprzemiennych krawędzi placu do zapamiętanej pozycji drabiny. Magazyny działają przez cały czas. Jeśli drabina nadal stoi w tym miejscu i nikt nie trzyma uchwytu, pies przesuwa ją o jedną kolumnę w granicach toru. Obecność budowniczych na ziemi nie przerywa wizyty.

Gdy złodziej spotka aktywnego gracza na ziemi, zachowuje współrzędną spotkania i wraca szybciej do krawędzi. O zakończeniu próby decyduje domena. Renderer dodaje podskok. Cegłę usuwa się pojedynczo po akcjach graczy, bez usuwania cegieł powyżej. Wypełnienie obrysu po kradzieży nadmiarowej cegły odblokowuje lądowisko, a rozpoczęta ucieczka może się dokończyć.

## Oświetlenie i ptaki

Cykl oświetlenia ma 7200 kroków. Ptaki mają cztery fazy, od oczekiwania przez przylot i odpoczynek po odlot. Miejsce odpoczynku wynika z indeksu podestu i wybranego krańca. Przy kolejnym przylocie ptaki zmieniają piętro i stronę. Domena sprawdza końcową pozycję budowniczych w kroku i rozpoczyna odlot, gdy aktywny gracz jest na wysokości podestu, w poziomej odległości do 16 pikseli od środka miejsca lądowania. Scena czyta stan pary ptaków i wyznacza osobne pozycje i klatki skrzydeł. Pauza zachowuje krok i fazę animacji.

## Zapis ustawień i odznaczeń

Adapter localStorage zapisuje sterowanie, ekipę, muzykę, dźwięk i język pod kluczem `pixel-builders/v1`. Zapis ukończenia z pomiarem ma postać `pixel-builders/medals/<id-budowli>/time-<liczba-graczy>-<ticki>`. Adapter odczytuje minimum osobno dla każdej liczby graczy. Po poprawie wyniku zapisuje nowy klucz przed usunięciem poprzedniego w tym trybie. Oddzielne klucze pozwalają zachować szybszy wynik przy równoczesnym ukończeniu w dwóch kartach. Sesja śledzi największą ekipę aktywną w trakcie naliczania czasu budowy. Kontroler przekazuje ją adapterowi zapisu przy przejściu do `levelComplete`. Starszy klucz medalu lub czasu bez liczby graczy oznacza zaliczenie planszy. Wyczyszczenie medali usuwa też czasy i pozostawia preferencje.

## Wejście i prezentacja

Warstwa UI dobiera polskie i angielskie teksty z typowanego słownika. Identyfikatory budowli pozostają wspólne dla obu języków, więc medale i czasy są dostępne po przełączeniu. Adapter wejścia zwraca kody błędów przypisania, które UI zamienia na komunikaty. Przy zmianie języka UI odświeża ekran, język dokumentu i tytuł karty.

Ekran ekipy pokazuje portrety renderowane z tego samego sprite’a co postacie w grze. Jedna osoba lub dwie mogą rozpocząć misję. Domena ignoruje nieaktywne miejsce przy ruchu, interakcjach i odlocie. Adapter wejścia nie wymaga drugiego kontrolera w rozgrywce solo.

Połączenie pada ma własną historię przycisków powiązaną z jego aktualnym indeksem. Zniknięcie urządzenia lub zdarzenie rozłączenia usuwa historię i przydział. Do następnego przydziału potrzeba świadomego naciśnięcia. Przy zmianie ekranu przytrzymane przyciski muszą wrócić do pozycji neutralnej. Jedna fizyczna klawiatura może równocześnie wysyłać komendy obu graczy.

Tło zawiera tablicę i jednolitą siatkę placu. Kolor materiału przypisany do budowli jest wspólny dla cegły w magazynie, w rękach i w murze. Podczas podglądu renderer nakłada na mur obrys fasady i jej otworów. Na planszy stałe oznaczenia PLAN i H wskazują tablicę projektu i miejsce odlotu. Scena buforuje dwie wersje panoramy dla bieżącej misji. Współczynnik `nightBlend` wynika z `GameState.ticks` i pozwala płynnie złożyć oba tła w trakcie zmierzchu i świtu. Przezroczystą warstwę cegieł i podglądu planu scena odtwarza po zmianie muru lub widoczności planu. Renderer rysuje postacie kolumnami o szerokości dwóch pikseli, ze środkiem stóp jako punktem odniesienia animacji. Lokalny font cyfr 5×7 wyświetla licznik cegieł i czas w HUD. Elementy dynamiczne powstają z oryginalnych pikselowych wzorów, a animacje zależą od ticków sesji. DOM nad obrazem zapewnia ostre napisy i rzeczywisty fokus przycisków. Menu używa komend klawiatury i pada do nawigacji i aktywacji. Instrukcja odczytuje bieżące przypisania klawiszy. Jej ilustracje powstają z tych samych rysunków postaci, wyposażenia i danych plansz co gra. Czteroklatkowe pętle animuje CSS z obsługą preferencji ograniczonego ruchu. Statusy przeszkód są dostępne dla czytników ekranu. Skala ekranu wynika z mniejszego z dostępnych wymiarów i zachowuje 4:3. W pełnym ekranie ramka centruje planszę w pionie i poziomie. Nagłówek i obramowanie ustępują miejsca samej planszy. Czternaście efektów i 20-sekundową pętlę muzyczną opracowano lokalnie. Generator używa biblioteki standardowej Pythona, a Vite pakuje gotowe pliki WAV. Scena Boot utrzymuje jeden odtwarzacz muzyki przy zmianach ekranów. Adapter steruje odtwarzaniem muzyki i efektów osobno.
