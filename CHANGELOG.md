# Historia zmian

## Testy sterowania

- Test wspólnej budowy z klawiatury przesuwa obie postacie prawdziwymi klawiszami o odliczoną liczbę klatek symulacji i sprawdza pozycje po zatrzymaniu. Wcześniej czekał w czasie rzeczywistym na postać mijającą kilkupikselowy zakres, co przy wolniejszych klatkach w CI kończyło się przekroczeniem czasu.

## Ogłuszenie, złodziej i lądowisko

- Paleta przygniata budowniczego w miejscu i ogłusza go na 3 sekundy zamiast strącać. Błysk nadal strąca z dachu, a upadek kończy się 3-sekundowym ogłuszeniem. Tak samo kończy się upadek z drabiny przesuniętej przez psa. Nad ogłuszoną postacią krążą gwiazdki.
- Złodziej ucieka tylko przed budowniczym, który idzie po ziemi w jego stronę z odległości do 1/3 szerokości ekranu.
- Śmigłowiec zabiera również budowniczych stojących tuż obok lądowiska.
- Misja liczy się jako gra w parze, jeśli drugi gracz choć raz pojawił się w ekipie.

## Czasy solo i w parze

- Lista plansz pokazuje dwa niezależne czasy w stałych kolumnach. Ikony wskazują tryb, a brak wyniku wyświetla 00:00. Zdobyte wcześniej medale nadal są widoczne.

## Wybór planszy

- Enter lub A wybiera podświetloną planszę od razu. Ekran ekipy pokazuje nową nazwę, a lista plansz wskazuje tylko bieżący fokus.
- Test wyboru planszy na klawiaturze sprawdza pozycję budowniczego po określonej liczbie klatek symulacji, dzięki czemu wynik nie zależy od tempa renderowania w CI.

## Język gry i układ instrukcji

- Dodano pełny interfejs po polsku i angielsku, w tym instrukcję, nazwy plansz oraz komunikaty dla czytników ekranu. Gra pamięta język wybrany w ustawieniach.
- Pięć stron instrukcji ma wspólne wymiary i stałą pozycję nawigacji. Usunięto podpowiedzi pod nawigacją i ukryto nieaktywne strzałki.

## Instrukcja w menu

- Dodano pięć stron z zasadami gry, aktualnym sterowaniem, przeszkodami i miniaturami budowli.
- Skrócono README i usunięto nieużywaną grafikę oraz pozostałości po starszych wersjach interfejsu i audio.

## Ptaki na podestach

- Ptaki odwiedzają końce kolejnych podestów i odlatują po podejściu budowniczego na tym samym piętrze.

## Uproszczony HUD i pauza

- Pasek budowy pokazuje nazwę planszy, czas i liczbę cegieł. Po utracie fokusu gra zatrzymuje się na ekranie ekipy.

## Dzień, noc i ptaki

- Wszystkie plansze mają dwuminutowy cykl oświetlenia z płynnym zmierzchem i świtem.
- Para ptaków siada przy krawędzi placu i odlatuje, gdy podejdzie budowniczy. Pauza zatrzymuje oświetlenie i animację.

## Czas budowy i ekran ukończenia

- HUD mierzy czas do wejścia na lądowisko. Po odlocie czas widnieje przy medalu, a lista plansz pokazuje najlepszy lokalny wynik.
- Gratulacje mają jeden krój pisma, a obramowanie wskazuje wybraną planszę.
- Pies wbiega na plac wyłącznie po drabinę. Usunięto szczekanie i interakcje z magazynami.

## Ekipa w trakcie gry i przeszkody

- Esc i Start otwierają ekipę podczas misji. Z tego ekranu można zmienić klawisze, wygląd i udział drugiego gracza, wznowić budowę lub potwierdzić jej przerwanie.
- Pies przesuwa drabinę również w obecności budowniczych na ziemi. Złodziej wynosi cegły i szybko ucieka na widok gracza na parterze.

## Wybór budowniczych, gra solo i pogoda

- Ekran ekipy pozwala wybrać jeden z pięciu wyglądów i wyłączyć drugiego gracza. Gra zapamiętuje ekipę i przyznaje po jednym medalu za każdą budowlę.
- Rozgrywka ma jeden zestaw zasad. Paleta strąca budowniczego pod miejsce uderzenia. Rzadki piorun rozjaśnia planszę i strąca budowniczego z dachu. Po obu trafieniach postać miga.
- Szczekający pies odpycha od odwiedzanego magazynu. Złodziej przy graczach na ziemi podskakuje i szybko ucieka.
- Usunięto podpowiedź dołączania i powtórzony nagłówek. Wyśrodkowano planszę w pełnym ekranie oraz ukryto tekstowe statusy przeszkód dla czytników ekranu.

## Muzyka i kradzież cegieł

- Dodano oryginalną pętlę muzyczną i osobny zapisany przełącznik „Muzyka”. „Dźwięk” steruje efektami.
- Złodziej czasem wynosi cegłę z parteru, pozostawiając dziurę do naprawy. Jest aktywny także na łatwym.
- Pies szczeka trzy razy w trakcie sekundowego ostrzeżenia przed wybiegnięciem.

## Obrażenia, przeszkody i menu

- Budowniczy po utracie serca zostaje w punkcie trafienia. Po upadku zostaje w miejscu lądowania.
- Trzy szczeknięcia zapowiadają krótkie wyjście psa przed magazyn. Ostrzeżenie trwa sekundę. Pies wraca po tej samej trasie. Złodziej zachowuje gwizd i może przesunąć drabinę, a strzałka kierunku została usunięta.
- Na ekranie przegranej jest duży napis „Koniec gry” i zielony przycisk powrotu. Ustawienia mają ikony, a obsługa menu odbywa się klawiaturą i padem.

## Życia, trudność i medale

- Kierunki i jeden przycisk obsługują cegły oraz ruchomą drabinę. Domyślnie pierwszy gracz korzysta ze strzałek i Enter, drugi z WASD i F. Na padzie oba zadania wykonuje A / Cross.
- W trybie normalnym każdy gracz ma trzy serca. Wysokie upadki, także po kradzieży drabiny, ugryzienia psa i przygniecenia paletą zabierają po jednym. Po trafieniu postać miga przez krótki czas ochrony. Ostatni budowniczy może ukończyć misję sam. Porażka obu kończy rozgrywkę.
- Dodano łatwy tryb bez zagrożeń i serc. Pięć budowli ma po dwa medale do zdobycia. Srebrne i złote nagrody oraz preferencje są zapisywane lokalnie. Dodano osobne przywracanie ustawień domyślnych i reset kolekcji.

## Zmiany po wydaniu 1.0.0

- Na wszystkich pięciu budowach ekipa dzieli jedną przesuwaną drabinę. Chwyt ma osobny przycisk na padzie i przypisywalny klawisz dla każdej osoby. Gra zachowuje wcześniejsze przypisania również wtedy, gdy G było już zajęte.
- Dodano psotnika przy kołach i paletę opuszczaną na dwa sąsiednie miejsca montażu. Obie przeszkody mają osobne zapowiedzi graficzne i dźwiękowe. Wspinaczka pozostaje bezpieczna, a gotową budowlę można wspólnie opuścić bez przeszkód.

- Pies pojawia się na wszystkich pięciu placach. Szczeknięciem zapowiada postój u podstawy jednej drabiny. Gracz z pustymi rękami może go odwołać, żeby partner z cegłą od razu ruszył w górę. Dodano animacje biegu i siedzenia oraz oryginalną próbkę dźwięku.

- Usunięto z planszy napisy P1 i P2 nad budowniczymi. Kolory i kształty kasków wyróżniają graczy podczas ruchu, noszenia cegieł i wspinaczki.

- Na pięciu placach zwiększono odstęp między tablicą PLAN a stosem w lewym magazynie. Punkt odczytu projektu i miejsce pobierania cegieł mają rozłączne zasięgi.

### Projekty z dziesięcioma piętrami

- Wszystkie budowle mają teraz 20 rzędów cegieł. City Hall zwęża się tarasami, Catholic Church ma trzy wejścia pod wieżą, a Commercial Centre ma okna w prawym skrzydle. Bryła History Museum wznosi się po przekątnej. Memorial Building ma postać bramy na dwóch filarach.
- Cegły mają na każdej planszy jeden kolor od składu po gotowy mur. Poszycie podestów przechodzi za cegłami, a śmigłowiec podlatuje pod górny HUD i odbiera ekipę z najwyższego podestu.
- Usunięto z placu budowy dolny pasek z podpowiedziami dla P1 i P2 oraz strzałką do projektu. Podgląd nadal otwiera się przy tablicy PLAN obok lewego magazynu.

### Ramka gry

- Usunięto stopkę pod ramką gry z podpisem „LOKALNA KOOPERACJA”, oznaczeniami P1/P2 i lampkami.

### Zakończenie pojedynczej misji

- Każdą z pięciu budowli można wybrać jako niezależną misję. Po odlocie śmigłowca pojawiają się „Gratulacje!”, nazwa budowli i jeden zielony ✓. Enter, A na padzie lub kliknięcie zatwierdza ukończenie i otwiera menu „Graj” i „Ustawienia”.
- Podłączone pady zachowują przydziały do P1 i P2. Kolejną budowlę ekipa wybiera z pełnej listy. Memorial Building kończy się tak samo jak pozostałe misje.

### Przerwanie gry i HUD

- Esc i Start otwierają pytanie „Czy chcesz przerwać grę?”. Zielony ✓ prowadzi do menu, a czerwony × wznawia grę z zachowanym postępem. Automatyczna pauza zachowuje komunikat o odłączonym padzie lub utracie fokusu.
- Aby powtórzyć dowolną planszę, zatwierdź wyjście i wybierz budowlę ponownie na ekranie ekipy. Ustawienia otwierają się z menu głównego.
- HUD zawiera tylko nazwę budowli i licznik cegieł. Usunięto numer poziomu.

### Wybór poziomu i uproszczone menu

- Udostępniono wszystkie pięć plansz od razu z ekranu ekipy.
- Zastąpiono długie przyciski zatwierdzania i powrotu parą małych przycisków z zielonym ✓ i czerwonym ×.
- Usunięto naliczanie punktów oraz wynik z HUD i ekranów końcowych. Podczas gry licznik cegieł pokazuje postęp budowy.

### Tablica z projektem

- Na każdym placu pojawiła się tablica PLAN. Naciśnięcie interakcji przy tablicy odsłania obrys na sześć sekund obu graczom. Każda kolejna interakcja odnawia podgląd.
- Wszystkie cegły mają ten sam wygląd. Licznik pokazuje łączną liczbę zamontowanych cegieł. Usunięto oznaczenia i liczbę błędów.
- Każdą cegłę można zdjąć pustymi rękami i wykorzystać ponownie. Zdjęcie cegły z ukończonego muru przed odlotem ponownie otwiera budowę.

### Budowanie i punktacja

- Udostępniono pełną szerokość placu na każdej kondygnacji. Budowniczy stoi na podeście i układa dwa rzędy cegieł. Górna cegła wymaga podparcia w tej samej kolumnie.
- Można położyć cegłę poza projektem, odzyskać ją pustymi rękami i wykorzystać ponownie. HUD pokazuje postęp prawidłowej budowy i liczbę nadmiarowych cegieł. Dokładne odwzorowanie obrysu otwiera wspólną ewakuację.
- Wynik składa się z punktów za zamontowane cegły. Demontaż błędnej cegły cofa punkty za jej montaż. Usunięto zegar, premię czasową i rekord. Wcześniejszy zapis ustawień zachowuje przypisania klawiszy, wyciszenie i martwą strefę.
- Testy kampanii na wszystkich pięciu planszach obejmują budowę poza obrysem i naprawę błędu przed odlotem.
- Uproszczono menu główne do pozycji „Graj” i „Ustawienia”. Usunięto oddzielny ekran instrukcji, hasło „Razem zbudujcie miasto” oraz podpis o padach i wspólnej klawiaturze.

### Wcześniejsze zmiany oprawy

- Przerysowano plac budowy w stylu bliższym Atari 2600. Postacie mają podwójnie szerokie piksele, drabiny wyraźne szczeble, a każdy etap własne pasma koloru na horyzoncie. Rekord, wynik i zegar używają lokalnego kroju cyfr 5×7.
- Cegły mają 16×8 pikseli w magazynie, w dłoniach i w murze. Poszerzono projekty i dostosowano rusztowania na wszystkich pięciu planszach.
- Niebo i dalsze zabudowania mają przygaszone kolory. Postacie, mur i pola montażu zachowują nasycenie na pierwszym planie.

## 1.0.0 — 2026-12-04

- Pierwsze wydanie gry Pixel Builders według SPEC.md v2.0. Kampania zawiera pięć autorskich plansz, 228 cegieł, wspólny wynik i odbiór obu graczy śmigłowcem.
- Dodano klawiaturę z remapem, dwa urządzenia Gamepad API, wejście mieszane, pauzę po rozłączeniu i powrót do gry po potwierdzeniu.
- Dodano polskie menu, instrukcję, ustawienia, rekord lokalny, kontekstowe podpowiedzi i pełny ekran.
- Przygotowano autorską oprawę pikselową, panoramę ukończonego miasta i siedem generowanych próbek audio.
- Dodano deterministyczne testy kampanii, kontrolę granic architektury, testy produkcyjnego buildu w dwóch przeglądarkach i przeglądane wzorce wizualne.
