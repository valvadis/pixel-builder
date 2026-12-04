# Pixel Builders — specyfikacja v2.0

## Obowiązujące uściślenia po wersji 2.0

Poniższe wymagania mają pierwszeństwo wobec pierwotnych zapisów v2.0 dotyczących rozgrywki, oprawy, architektury i odbioru w rozdziałach 1, 3–8 i 12.

- Zachowaj nieruchomą planszę 320 × 240, przygaszone tło i wyrazisty pierwszy plan inspirowany Atari 2600. Cegła ma 16 × 8 pikseli w magazynie, rękach i murze.
- Każde piętro ma podest i dwa rzędy pól na całej szerokości strefy budowy. Stojąc na piętrze, gracz może montować cegły również poza obrysem. Górna cegła wymaga dolnej w tej samej kolumnie.
- Zaprojektuj wszystkie pięć budowli na dziesięć pięter, po 20 rzędów i 160 pikseli od gruntu po dach. Na podstawie projektów ASCII oraz ilustracji dostarczonej przez użytkownika odtwórz charakterystyczne proporcje w autorskich układach cegieł. Ratusz ma pełne, symetryczne tarasy. Kościół ma wąską wieżę i trzy otwory przy ziemi. Centrum handlowe ma wieżowiec po prawej i niskie skrzydło z ukośną szczeliną. Muzeum wznosi się po przekątnej w prawo. Memoriał ma dwie masywne podpory i szeroki prześwit pod zwieńczeniem. Te sylwetki i ich proporcje zastępują pierwotne propozycje budowli i liczby cegieł z rozdziału 6.
- Obrys i otwory są domyślnie ukryte. Interakcja przy tablicy PLAN obok lewego magazynu odsłania projekt obu graczom na sześć sekund gry. Każda cegła wygląda identycznie niezależnie od zgodności z projektem.
- Ukończenie budowy wymaga wypełnienia całego obrysu i pozostawienia pustych wszystkich pozostałych pól. Gracz z pustymi rękami może odzyskać każdą pobliską cegłę na swoim piętrze, również poprawnie położoną. W kolumnie zaczyna od góry. Dokładne odwzorowanie wzoru odblokowuje wspólną ewakuację. Śmigłowiec zabiera budowniczych stojących na lądowisku lub tuż obok niego, do szerokości jednej cegły od jego krawędzi. Zdjęcie cegły przed wejściem wszystkich aktywnych uczestników na lądowisko ponownie otwiera budowę.
- Gra działa bez punktacji i limitu czasu. HUD zawiera nazwę budowli, czas w formacie minut i sekund oraz licznik zamontowanych cegieł względem liczby z projektu. Zegar liczy kroki symulacji od początku misji do wejścia ekipy na lądowisko. Pauza i animacja odlotu nie wliczają się do czasu. Pomiń numer poziomu i widoczne etykiety licznika czasu i cegieł. Stały krok 60 Hz steruje ruchem i animacją.
- Każda misja zaczyna się za dnia. Cykl oświetlenia trwa 120 sekund aktywnej gry, z 45 sekundami dnia, 15 sekundami zmierzchu, 45 sekundami nocy i 15 sekundami świtu. Zachowaj kontrast cegieł, drabiny, postaci i HUD.
- Dwa ptaki co pewien czas przelatują nad placem i siadają przy końcach kolejnych podestów, naprzemiennie po lewej i prawej stronie. Odlatują po podejściu aktywnego budowniczego na tym samym piętrze albo po zakończeniu odpoczynku. Oświetlenie i ptaki zatrzymują się podczas pauzy.
- Podczas gry postacie rozróżnia się po kolorach ubrań i kaskach. Pomiń napisy P1 i P2 nad budowniczymi. Zachowaj identyfikację graczy na ekranie dołączania i w konfiguracji sterowania.
- Ekipa dzieli przenośną drabinę sięgającą wszystkich pięter. Każdy gracz ma kierunki i jeden przycisk gry. Domyślne sterowanie na klawiaturze to strzałki i Enter dla pierwszego gracza oraz WASD i F dla drugiego. Na padzie krzyżak lub lewy analog i A / Cross. Ten sam przycisk pobiera, kładzie i przekazuje cegły, odsłania plan oraz pozwala przetoczyć drabinę pustymi rękami przy jej podstawie. Rozróżnij krótkie naciśnięcie i przytrzymanie z kierunkiem poziomym. Oba podstawowe zestawy można zmienić. B na padzie służy do powrotu w menu.
- Na ekranie ekipy wybierz postać dla każdego gracza z puli pięciu. Ustawienie wyłączenia drugiego gracza pozwala ukończyć budowę i odlecieć samodzielnie. Wyłączony gracz oddaje uchwyt drabiny i odkłada niesioną cegłę. Po włączeniu wraca przy swoim magazynie. Gra działa w jednej wersji zasad, bez zapasu żyć.
- Paleta przygniata budowniczego w miejscu i ogłusza go na 3 sekundy. Błysk rozjaśnia planszę i strąca budowniczego z najwyższego podestu, a po upadku ogłusza go na 3 sekundy. Po trafieniu paletą lub błyskiem postać traci niesioną cegłę, miga i pozostaje niewrażliwa przez 90 ticków. Wspinacz zrzucony z drabiny przesuniętej przez psa zachowuje cegłę, ale po upadku również jest ogłuszony na 3 sekundy. Ogłuszona postać nie reaguje na sterowanie, a nad jej głową krążą gwiazdki. Pozostałe wysokie upadki ze szczebli i krawędzi są bezpieczne. Grzmot ostrzega przed rzadkim błyskiem na dachu.
- Pies pojawia się zza krawędzi placu tylko po drabinę. Popycha ją o jedną kolumnę, również gdy budowniczy stoi na ziemi. Magazyny pozostają otwarte. Przytrzymanie uchwytu chroni drabinę. Złodziej jest człowiekiem i wynosi cegłę z parteru. Jeśli aktywny budowniczy idzie po ziemi w jego stronę z odległości nie większej niż 1/3 szerokości ekranu, zawraca z miejsca, w którym jest, lekko podskakuje i ucieka z tym, co już zabrał. Pauza zatrzymuje przeszkody. Po ukończeniu muru ustępują zagrożenia placu.
- Menu i rozgrywkę obsługuje się za pomocą klawiatury lub pada. Każda pozycja ustawień ma ikonę. Domyślnie włączony, oryginalny utwór odtwarza się w pętli. Przełącznik muzyki działa niezależnie od efektów, a oba ustawienia zapisują się w localStorage.
- Interfejs gry, instrukcja, komunikaty dostępności i nazwy pięciu budowli są dostępne po polsku i angielsku. Domyślny jest polski. Zmiana w pozycji „Język” w ustawieniach gry działa od razu. Wybór zapisuje się w tym samym rekordzie localStorage co pozostałe preferencje i pozostaje po przywróceniu wartości domyślnych.
- Po zakończeniu lotu ekipa dostaje jeden medal za ukończenie danej planszy. Zapisuj osobno najlepszy czas solo i najlepszy czas w parze. Ukończenie zalicza się grze w parze, jeżeli drugi gracz choć raz pojawił się w misji, na starcie lub po włączeniu na ekranie ekipy. Przy medalu pokaż dwie równe kolumny z ikonami jednej i dwóch postaci. Brak wyniku w danym trybie oznacz czasem 00:00. Zarezerwuj stałe miejsce na medal także przed ukończeniem poziomu. Dawne srebrne, złote i wspólne wyniki zachowują medal. Nowe kolumny wypełniają się po ukończeniu misji z pomiarem w danym trybie. W localStorage zapisuj także klawisze, efekty, muzykę, martwą strefę i ekipę. Wyczyszczenie medali usuwa również najlepsze czasy. Przywracanie ustawień zachowuje osiągnięcia.
- Dolna część ekranu gry jest wolna od paska z podpowiedziami akcji i celów. Tablica PLAN i lądowisko H pozostają rozpoznawalne na samej planszy.
- Esc podczas gry lub Start na padzie zatrzymuje symulację i otwiera ekran ekipy. Umożliwia zmianę wyglądu, przypisania klawiszy i włączenie lub wyłączenie drugiego gracza. Zielony ✓ wznawia bieżącą misję z zachowanym postępem budowy. Automatyczna pauza otwiera ekran ekipy i wymaga decyzji o wznowieniu. Komunikat dotyczy rozłączenia kontrolera.
- Czerwony × na ekranie ekipy w trakcie misji otwiera pytanie „Czy chcesz przerwać grę?”. Zielony ✓ zatwierdza wyjście do menu, a czerwony × wraca do ekipy. Aby zacząć dowolną planszę od nowa, zatwierdź wyjście i ponownie wybierz budowlę.
- Na ekranie ekipy udostępnij pięć niezależnych misji. Domyślną budowlą jest Ratusz (City Hall). Enter lub A na podświetlonej planszy wybiera ją i od razu wraca do ekipy, gdzie widać nazwę budowli. Wyróżnij tylko wiersz z fokusem. Esc, B i czerwony × wracają do ekipy z dotychczasową planszą.
- Po zakończeniu animacji odlotu śmigłowca pokaż medal, a obok niego jednym krojem pisma „Gratulacje!”, nazwę ukończonej budowli i czas tej misji. Zachowaj jeden zielony ✓. Ekran czeka na potwierdzenie przez Enter lub A na padzie. Dopiero wtedy wróć do menu głównego z pozycjami „Graj”, „Ustawienia” i „Instrukcja”. Podłączone pady zachowują przypisania. Ten sam przebieg obowiązuje również po Memorial Building.
- Sesja ma wspólną fazę `levelComplete` dla wszystkich misji. Scena Results stanowi tło komunikatu o ukończeniu. Potwierdzenie przywraca fazę `menu`. Każdą nową misję gracz wybiera z ekranu ekipy.
- Parę akcji zatwierdzenia i powrotu pokaż jako dwa małe przyciski obok siebie, z odstępem, zielonym znakiem ✓ i czerwonym ×. Zachowaj dostępne nazwy, widoczny fokus, obsługę klawiatury i padów.
- Menu główne zawiera „Graj”, „Ustawienia” i „Instrukcja”. Instrukcja ma pięć ekranów z celem gry, aktualnymi klawiszami i obsługą pada, budowaniem i drabiną, przeszkodami oraz listą pięciu budowli. Dodaj ilustracje i krótkie animacje zgodne z ustawieniem ograniczonego ruchu. Strony zmieniaj strzałkami, krzyżakiem lub przyciskami nawigacji. Zachowaj powrót klawiszem Esc i przyciskiem B. Wszystkie strony mają ten sam rozmiar i te same pozycje strzałek, licznika i przycisku powrotu. Ukryj strzałkę, gdy brakuje kolejnej strony w danym kierunku, zachowując jej miejsce. Pod nawigacją pomiń skróty.
- Sprawdź ukończenie pięciu map przez rzeczywiste komendy, w tym montaż na obu rzędach, korektę błędu poza obrysem, zgodność muru i wspólny odlot. Sprawdź oczekiwanie na potwierdzenie ukończenia, powrót do menu, ponowny wybór misji, anulowanie wyboru i zachowanie przypisań padów. Zachowaj testy zapisu ustawień, skalowania i obsługi dwóch padów.

## 1. Cel i zakres
Gra przegladarkowa 2D dla dwoch osob na jednym komputerze, inspirowana mechanika Master Builder (Atari 2600), z oryginalna grafika i dzwiekiem. Gracze wspolnie buduja konstrukcje na jednej nieruchomej planszy. Bez kont, sieci, backendu, telemetrii i platnych zasobow. Języki interfejsu: polski i angielski. Docelowy hosting: statyczny MyDevil.

## 2. Stack i narzedzia
- TypeScript strict, Vite, npm, bez bibliotek uruchomieniowych (zadnych zaleznosci produkcyjnych); Node.js w wersji LTS zgodnej z zaleznosciami, przypietej w .nvmrc.
- Vitest (jednostkowe i integracyjne), Playwright (E2E), dependency-cruiser (reguly zaleznosci), ESLint, Prettier.
- Zapisz lockfile; przypnij kompatybilne wersje. Bez Reacta, serwera produkcyjnego i zewnetrznych uslug.
- Renderowanie (Canvas 2D 320 x 240 i petla requestAnimationFrame), wejscie (zdarzenia klawiatury, Gamepad API) i audio (Web Audio) korzystaja bezposrednio z API przegladarki; deterministyczna fizyka kafelkowa w czystym TypeScript stanowi jedyne zrodlo prawdy. Nie duplikuj kolizji w Arcade Physics.

## 3. Rozgrywka
- Menu: Graj, Instrukcja, Ustawienia dzwieku. START uruchamia poziom 1 z dwiema postaciami.
- Cala plansza 320x240, bez scrollowania, skokow i kamery podazajacej. HUD: poziom, wynik, czas, postep budowy.
- Gracze poruszaja sie poziomo po podlozu i platformach; na drabinach w gore/dol. Po zejsciu z krawedzi spadaja na nizsza platforme; brak obrazen w MVP. Nie blokuja sie wzajemnie.
- Magazyny na dole zapewniaja nieograniczone cegly. Kazdy gracz niesie najwyzej jedna cegle. Cegly nie sa przeszkodami fizycznymi.
- Akcja kontekstowa (jedno nacisniecie, bez autorepeat): jesli gracz niesie cegle, najpierw probuje zamontowac ja w najblizszym dostepnym pustym polu projektu w zasiegu 16 px; nastepnie przekazac pobliskiemu graczowi z pustymi rekami (16 px); nastepnie odlozyc do magazynu. W przeciwnym razie brak akcji. Gracz bez cegly moze pobrac ja z magazynu w zasiegu 16 px. Odbiorca nie musi naciskac klawisza. Nie ma luznych cegiel na ziemi w MVP.
- Pola projektu sa montowane od dolu: pole jest dostepne, gdy nie ma wymaganego pola bezposrednio pod nim lub jest ono wypelnione. Remisy odleglosci rozstrzygaj wedlug stabilnego ID pola. Dwie akcje w tym samym ticku rozpatruj wedlug ID gracza; ponownie sprawdzaj stan przed zapisem. Nie wolno podwojnie naliczac punktow.
- Po wypelnieniu wszystkich wymaganych pol odblokuj wspolna ewakuacje zgodnie z rozdzialem 6; dopiero ona konczy poziom. +100 punktow za cegle, bonus max(0, 300 - liczba pelnych sekund poziomu) za ukonczenie. Czas nie powoduje przegranej. Pauza zatrzymuje symulacje i zegar. Wynik kumuluje sie przez pięć poziomów; restart poziomu przywraca wynik z jego poczatku. Restart calej gry zeruje wynik.
- Ekran ukonczenia: wynik, czas, Dalej; po piątym poziomie ekran koncowy i opcja nowej gry. Rekord lokalny opcjonalnie w localStorage, awaria zapisu nie blokuje gry.

## 4. Sterowanie
| Akcja | P1 | P2 |
|---|---|---|
| Lewo/prawo | A/D | strzalki lewo/prawo |
| Drabina | W/S | strzalki gora/dol |
| Interakcja | F | Enter |
| Pauza | Escape | Escape |

Obsluz jednoczesne wejscia, przeciwne kierunki znosza sie. Utrata fokusu czysci stan klawiszy i pauzuje; wznowienie jawne. Blokuj domyslne przewijanie strony tylko podczas gry. Enter nie moze jednoczesnie aktywowac menu i akcji. Udostepnij zmiane klawiszy bez konfliktow; ostrzez o sprzetowym keyboard ghosting. Pady są obowiązkowe w MVP; szczegóły poniżej.

### 4.1. Dwa pady i TV — wymagania obowiązkowe
- Gamepad API (`navigator.getGamepads()`), polling w pętli renderowania, mapowanie do tych samych komend co klawiatura. Standard mapping: D-pad lub lewy analog = ruch/drabina, dolny przycisk akcji (A/Cross, indeks 0) = interakcja/potwierdzenie, B/Circle (1) = powrót, Start (9) = pauza. Deadzone analogowa 0.25, konfigurowalna; przeciwne kierunki neutralne. Akcja na zboczu, nie co klatkę. Menu ma kontrolowany repeat kierunków.
- Ekran dołączania: każdy pad naciska przycisk, aby zająć P1 lub P2. Jeden fizyczny pad nie może sterować oboma. Obsłuż dwa pady, klawiaturę oraz tryb mieszany. Identyfikuj aktywne urządzenia po indeksie i sesji połączenia, nie wyłącznie po nazwie. Nie zakładaj trwałości indeksu po odłączeniu.
- Odłączenie przypisanego pada pauzuje grę, zeruje wejścia i pokazuje komunikat; ponowne przypisanie po świadomym naciśnięciu, jawne wznowienie. Brak automatycznej zamiany graczy. Utrata fokusu i ukrycie karty również pauzują.
- Cała nawigacja od ekranu startowego do końca kampanii dostępna padem: dołączanie, instrukcja, ustawienia, start, pauza, restart (potwierdzenie), następny poziom, nowa gra. Widoczny fokus, podpowiedzi przycisków zależne od wejścia. Obsłuż niestandardowe mapowanie przez ekran konfiguracji lub czytelny komunikat i fallback klawiaturowy.
- TV: podstawowy scenariusz to komputer podłączony przez HDMI do telewizora, przeglądarka desktopowa i dwa pady USB/Bluetooth. Natywne przeglądarki Smart TV nie są gwarantowane; wykryj brak Gamepad API i wyświetl instrukcję. Nie wymagaj instalacji aplikacji TV.
- Tryb pełnoekranowy przez Fullscreen API po dozwolonej interakcji użytkownika; jeśli przeglądarka nie zezwala na fullscreen z pada, pokaż możliwość użycia Enter w ustawieniach lub F11. Nie obiecuj obejścia ograniczeń przeglądarki. Gra pozostaje grywalna bez fullscreen.
- Zachowaj planszę 4:3 na TV 16:9/4K (pillarbox, bez rozciągania), bez scrollowania i obcinania. HUD i menu w bezpiecznym obszarze min. 5% od krawędzi obrazu, kontrastowe napisy, czytelność z kanapy (docelowo 2–3 m), brak interakcji wymagających myszy po inicjalizacji przeglądarki. HTTPS na hostingu; audio odblokuj zgodnie z polityką przeglądarki.

## 5. Grafika i UX
- Oryginalny pixel art: PICO-8 + cozy + Atari. Paleta: #000000 #1D2B53 #7E2553 #008751 #AB5236 #5F574F #C2C3C7 #FFF1E8 #FF004D #FFA300 #FFEC27 #00E436 #29ADFF #83769C #FF77A8 #FFCCAA.
- Kafelki 8x8, postacie ok. 16x16, P1 niebieski, P2 rozowy/zolty; rozne kaski/sylwetki i oznaczenia P1/P2. Cegly i puste pola projektu wyraznie rozroznialne. Tlo nie konkuruje z elementami interaktywnymi.
- PixelArt, nearest-neighbor, bez antyaliasingu; proporcje 4:3, skalowanie calkowite gdy mozliwe, FIT przy malym oknie. Bez obcinania HUD. Desktop z klawiaturą lub dwoma padami, również na TV przez HDMI; mobile może wyświetlić komunikat o wymaganiach.
- Proste animacje 2-4 klatki, sygnal montazu, dzwieki 8-bit generowane lub oryginalne. Audio po interakcji uzytkownika, mute. Bez kopiowania sprite'ow i muzyki oryginalnej gry.

## 6. Poziomy — obowiązkowa kampania pięciu plansz

Inspiracja: [Master Builder — poradnik red_soul, GameFAQs](https://gamefaqs.gamespot.com/atari2600/584876-master-builder/faqs/44594). Poradnik opisuje budowanie według wzoru, boczne magazyny, przesuwaną drabinę, możliwość demontażu i zakończenie etapu śmigłowcem. Zawiera również zagrożenia i wariant czasowy. Nie kopiuj jego diagramów ani zasobów gry. Poniższe nazwy i kolejność są wymaganiem użytkownika, a układy są autorską adaptacją, nie rekonstrukcją oryginału.

| Nr | Nazwa | Autorska sylwetka i wyzwanie | Orientacyjna liczba cegieł |
|---|---|---|---|
| 1 | City Hall | Symetryczny ratusz, schodkowy dach, nauka współpracy | 20–30 |
| 2 | Catholic Church | Wysoka wieża, niższe nawy, otwory okienne | 30–45 |
| 3 | Commercial Centre | Asymetryczne skrzydła, witryny, kilka wysokości | 40–55 |
| 4 | History Museum | Szeroka fasada, kolumny, symetryczne otwory | 50–65 |
| 5 | Memorial Building | Monumentalna wielopoziomowa sylwetka, centralna wieża | 60–80 |

Każda plansza to osobny JSON: ID, nazwa, podłoże, platformy, drabiny, dwa boczne magazyny, dwa spawny, pola projektu, otwory i strefa ewakuacji. Liczby cegieł są propozycją do strojenia, nie twardym limitem. Nazwy i kolejność są obowiązkowe. Projekt widoczny przez cały etap; otwory pozostają puste. Platformy są niezależne od cegieł, więc wszystkie pola muszą być osiągalne bez skoków. Waliduj granice, unikalność ID, nakładanie, spawny, dostępność magazynów i pól oraz acykliczność zależności. Test grafu ruchu i rzeczywiste ukończenie każdej mapy są obowiązkowe.

Po wypełnieniu projektu obaj gracze muszą dotrzeć do oznaczonej strefy odbioru na dostępnej górnej platformie; animacja śmigłowca kończy etap. Nie ma utraty życia ani kary za przedwczesne wejście. W MVP drabiny są stałe, cegły nie są platformami, brak demontażu (nie można błędnie zamontować cegły), zagrożeń i limitu czasu. To świadome uproszczenia względem inspiracji. Zakończenie etapu i bonus następują dopiero po wspólnej ewakuacji.

## 7. Architektura
```
src/
  domain/          # typy, stan, fizyka, reguly budowania, wynik
  application/     # GameSession, tick, komendy, zdarzenia
  adapters/        # wejscie, grafika Canvas 2D, audio Web Audio, storage
  scenes/          # petla klatek i skladanie obrazu (menu, gra, wyniki)
  levels/          # JSON i loader/walidator
  main.ts          # composition root
  config.ts
tests/{unit,integration,architecture,e2e}/
```
- domain: czysty TS, bez DOM, storage, zegara systemowego i losowosci niekontrolowanej. application zalezy od domain; adaptery i sceny korzystaja z publicznych API application/domain, nigdy odwrotnie. main sklada zaleznosci. Brak cykli.
- Stan sesji jest jedynym zrodlem prawdy; render odczytuje snapshot i nie mutuje domeny. Wejscie przeklada sie na komendy gracza. Zdarzenia domenowe uruchamiaja audio/UI. Zapis rekordow przez port storage.
- Staly krok symulacji 1/60 s, akumulator czasu, ograniczenie nadrabiania do 5 tickow na klatke; po pauzie wyzeruj akumulator. Ruch i zegar liczone w tickach. Testowalne funkcje bez realnego czasu. Renderowanie niezalezne od symulacji.
- Typy: PlayerId, PlayerState, LevelDefinition, BuildSlot, InputCommand, GameState, GameEvent. Stan sesji: menu/playing/paused/levelComplete/gameComplete. Nie dopuszczaj nielegalnych przejsc.
- Walidacja struktury JSON w runtime, czytelne bledy. Dowod osiagalnosci (przeszukanie grafu ruchu na tej samej fizyce) wykonuje wtyczka Vite przy kazdym `npm run build` oraz testy; menu nie przeszukuje grafu. Brak any bez udokumentowanego uzasadnienia. Nie tworz ogolnego silnika ani ECS na zapas.

## 8. Testy — obowiazkowe
### Jednostkowe (Vitest)
- Ruch, granice, platformy, spadanie, drabiny, przeciwne kierunki, niezaleznosc graczy.
- Pobranie, limit jednej cegly, zasieg, montaz, kolejnosc budowy, przekazanie, zwrot do magazynu, akcja poza zasiegiem.
- Dwie akcje na jednym polu: jedna cegla, jeden przyrost wyniku; brak utraty cegly drugiego gracza.
- Wynik, bonus, pauza, restart, przejscia poziomow, deterministyczny replay identycznych komend.
- Walidator poprawnych i blednych map, graf osiagalnosci, konflikty klawiszy.
- Pokrycie domain/application: minimum 90% lines/statements/functions i 85% branches; raport pokrycia. Nie obnizaj progow dla zielonego CI.

### Integracyjne (Vitest)
- GameSession + rzeczywiste reguly domeny + definicje wszystkich poziomow.
- Symulacja pelnej budowy, zdarzenia, przejscia, restart i zachowanie wyniku.
- Adapter storage z fake storage: odczyt, zapis, uszkodzony JSON, odmowa dostepu.
- Mapowanie wejscia i czyszczenie stanu po blur; akcja tylko na zboczu nacisniecia.

### Funkcjonalne / E2E (Playwright)
- Uruchom rzeczywisty build produkcyjny przez lokalny serwer statyczny. Chromium i Firefox.
- Menu, instrukcja, start, widoczny HUD i obie postacie; ruch jednoczesny, drabiny, pobranie, przekazanie, montaz.
- Ukoncz wszystkie pięć poziomów rzeczywistymi akcjami graczy, sprawdz wynik i ekran koncowy. Dopuszczalny helper sterowania, ale bez bezposredniej mutacji stanu.
- Pauza, blur, wznowienie, restart, nowa gra, mute, zmiana klawiszy, odswiezenie i rekord.
- Sprawdz brak bledow JS i nieudanych zadan zasobow, brak przewijania przy strzalkach, poprawne skalowanie w 800x600 i 1920x1080 oraz uruchomienie z podkatalogu.
- Testy wizualne: menu, plansza i ekran koncowy; stabilne screenshoty na kontrolowanym stanie, osobne baseline dla przegladarek jesli potrzebne. Nie zatwierdzaj roznic automatycznie.
- Canvas testuj przez rzeczywiste wejscie, screenshoty i obserwowalny HUD (DOM lub read-only snapshot wylacznie w buildzie testowym). Bez arbitralnych sleep; oczekuj warunkow. Testy nie moga zalezec od internetu.

### Architektoniczne (dependency-cruiser + testy statyczne)
- Zakaz zaleznosci domain -> application/adapters/scenes/DOM/storage; application -> adapters/scenes.
- Zakaz cykli, importow z testow do produkcji, importow prywatnych modulow z pominieciem publicznych API i niejawnych zaleznosci npm.
- Sprawdz AST domeny pod katem Date.now, Math.random, window, document, localStorage, fetch i timerow; zabron bezposrednich wywolan w domenie.
- Test builda: brak backendu, brak wymaganych zewnetrznych URL i poprawne sciezki wzgledne. Nie traktuj samego typecheck jako testu architektury.
- Dodaj test/fixture dowodzacy, ze reguly architektoniczne wykrywaja przykladowe naruszenie.

### Testy padów i TV (obowiązkowe)
- Vitest: normalizacja osi, deadzone i jej granice, D-pad, mapowanie przycisków, zbocza, repeat menu, neutralizacja przeciwnych kierunków, niezależne przypisania, rozłączenie i ponowne połączenie, brak przenoszenia wciśniętej akcji po pauzie.
- Integracyjne: fake GamepadProvider wstrzykuje dwa urządzenia, mieszane wejście, zmianę indeksu i odłączenie; sprawdź komendy i stan sesji bez DOM. Test ewakuacji: niepełna budowa, jeden gracz w strefie, obaj gracze, pojedyncze naliczenie bonusu i przejście; po piątym etapie finał.
- Playwright: deterministyczny mock Gamepad API instalowany przed startem strony, bez mutowania domeny; dwa pady przechodzą menu, grają jednocześnie, budują, pauzują, wznawiają, kończą kampanię. Test rozłączenia, ponownego przypisania, braku API i trybu mieszanego. Testy 1920x1080 i 3840x2160: brak obcięcia, zachowane 4:3, widoczny fokus, HUD i pillarbox. Test fallback fullscreen; rzeczywiste uprawnienia fullscreen wymagają manualnej weryfikacji.
- Architektura: Gamepad API tylko w adapterze wejścia; domena i application nie importują typów ani API przeglądarki. Klawiatura i pady korzystają z identycznego kontraktu komend. Mocki i testowe hooki nie trafiają do builda produkcyjnego.
- Manualnie: dwa fizyczne pady (USB/Bluetooth), TV przez HDMI, 15–30 minut wspólnej gry, pełna nawigacja, czytelność z kanapy, opóźnienie wejścia, rozłączenie i wznowienie. Zapisz modele urządzeń, system, przeglądarkę, rozdzielczość i wynik. Mock nie zastępuje testu sprzętowego. Jeśli sprzęt niedostępny, oznacz test jako niewykonany i pozostaw akceptację sprzętową właścicielowi.

### Manualne
Dwie osoby na fizycznej klawiaturze: 15 minut gry, ghosting, czytelnosc, wygoda klawiszy, tempo i frajda. Udokumentuj wynik lub oznacz jako niewykonane. Test na docelowym MyDevil wymaga dostepu wlasciciela; nie deklaruj go bez wykonania.

## 9. Skrypty i CI
W package.json zapewnij: dev, build, preview, lint, format:check, typecheck, test:unit, test:integration, test:coverage, test:architecture, test:e2e, check. check uruchamia lint, format, typecheck, testy jednostkowe/integracyjne z pokryciem, architekture, build i E2E. CI (np. GitHub Actions) uruchamia npm ci, instaluje przegladarki Playwright i npm run check; archiwizuje raporty i screenshoty awarii. Brak pomijanych testow bez uzasadnienia. README opisuje podstawowe komendy uruchomienia, budowania i testów.

## 10. Wdrozenie
Vite base: './', zasoby lokalne, brak routingu wymagajacego rewrite. npm ci && npm run build; wgraj zawartosc dist/ do katalogu publicznego domeny/subdomeny MyDevil przez SFTP/SSH. HTTPS konfiguruje wlasciciel hostingu. Nie wymagaj Node.js na hostingu. Zweryfikuj lokalnie serwowanie z katalogu glownego i podkatalogu.

## 11. Etapy implementacji
1. Szkielet, narzedzia, reguly architektury i testy domeny.
2. Grywalna pierwsza plansza, ruch i budowanie, testy integracyjne.
3. Plansze 2–5, UI, grafika, audio, ustawienia.
4. E2E, testy wizualne, poprawki, build i README.

## 12. Definition of Done
- Kampania zawiera dokładnie pięć nazwanych poziomów w ustalonej kolejności; wszystkie przechodzą testy ukończenia.
- Dwa pady oraz klawiatura działają przez wspólny kontrakt wejścia; pełna nawigacja padem i układ TV przechodzą testy automatyczne. Akceptacja sprzętowa wymaga rzeczywistego testu dwóch padów na TV i nie może być zastąpiona mockiem.
- Dwie osoby moga jednoczesnie grac i ukonczyc pięć plansz na jednym ekranie; wspolny wynik, brak wymaganej sieci poza pobraniem gry.
- Wszystkie wymagane automatyczne testy, progi pokrycia i build przechodza; raport podaje rzeczywiste wyniki. Brak placeholderow blokujacych rozgrywke.
- Kod, lockfile, README, SPEC.md, konfiguracja CI i dist gotowe do lokalnego zbudowania. Brak sekretow i nieudokumentowanych zaleznosci.
- Raport koncowy wymienia wykonane testy, ograniczenia, odstepstwa i czynnosci manualne pozostale do wykonania. Nie deklaruj wdrozenia ani testow, ktorych nie wykonano.

## 13. Poza MVP
Online multiplayer, backend, skoki, przeciwnicy, pogoda, ciezkie elementy wymagajace dwoch osob, edytor, konta i globalne rankingi. Rozszerzenia dopiero po ocenie grywalnosci.

## 14. Instrukcja dla agenta
Ta wersja zastępuje v1.0 oraz wcześniejsze prompty w zakresie liczby poziomów, padów i ewakuacji. W razie sprzeczności stosuj v2.0. Zaktualizuj PLAN.md, ARCHITECTURE.md, TESTING.md i README.md. Zrealizuj kod, uruchom testy i build; raportuj rzeczywiste wyniki oraz niewykonane testy sprzętowe. Nie wdrażaj na hosting bez dostępu i zgody właściciela.
