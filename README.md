# Pixel Builders

Gra konstrukcyjna dla jednej osoby lub dwóch osób na wspólnym ekranie. Wybierzcie jedną z pięciu budowli i odtwórzcie ją według planu. Jedna osoba może dowozić cegły z magazynu, a druga odbierać je przy rusztowaniu. Kiedy mur będzie gotowy, śmigłowiec odbierze was z lądowiska.

Oprawa nawiązuje do Atari 2600. Postacie i cegły wyróżniają się na tle przygaszonego nieba i odległych dachów. Do wyboru jest pięć postaci z różnymi kaskami i ubraniami. Jedna cegła zajmuje 16 × 8 pikseli.

## Pierwsze uruchomienie

Zainstaluj Node z pliku `.nvmrc` i wykonaj w katalogu projektu poniższe polecenia. Przy użyciu nvm wersję wybiera `nvm use`.

```sh
npm ci
npm run dev
```

Otwórz adres podany przez Vite i wybierz **Graj**. Na ekranie ekipy można dołączyć pady lub grać na klawiaturze. Podświetl postać i naciśnij Enter lub A, aby zmienić jej wygląd. Ustaw **Drugi gracz** na **WYŁ.**, aby budować samodzielnie. Domyślną budowlą jest City Hall. Aby wybrać inną, otwórz **Poziom**, wskaż budowlę i zatwierdź ją zielonym **✓**. Czerwony **×** anuluje wybór. Na ekranie ekipy naciśnij **✓**, aby rozpocząć wybraną misję.

| Czynność   | Pierwszy gracz       | Drugi gracz | Pad standardowy         |
| ---------- | -------------------- | ----------- | ----------------------- |
| Chodzenie  | ← / →                | A / D       | krzyżak lub lewy analog |
| Wspinaczka | ↑ / ↓                | W / S       | góra / dół              |
| Akcja      | Enter                | F           | A / Cross               |
| Pauza      | Esc                  | Esc         | Start                   |
| Menu       | strzałki, Enter, Esc | wspólne     | krzyżak, A, B           |

Dotknij przycisku akcji, żeby wziąć, położyć albo odzyskać cegłę. Przy podstawie drabiny stań z pustymi rękami, przytrzymaj ten sam przycisk i rusz w bok. Po puszczeniu drabina zatrzaśnie się przy najbliższej kolumnie.

## Jak budować

1. Podejdź do tablicy **PLAN** na lewo od lewego magazynu i naciśnij interakcję. Przez sześć sekund oboje zobaczycie obrys budynku wraz z otworami. Można wrócić po podgląd w każdej chwili, również niosąc cegłę.
2. Pobierz cegłę z jednego z bocznych magazynów. Możesz murować na całej szerokości wybranego piętra. Każde mieści dwa rzędy. Dolny opiera się na podeście. Aby ułożyć górną cegłę, najpierw umieść dolną w tej samej kolumnie.
3. Złoty celownik wskazuje miejsce montażu. Jedno naciśnięcie stawia cegłę w zasięgu 16 pikseli. Jeśli montaż jest poza zasięgiem, możesz tym samym przyciskiem podać ją partnerowi z wolnymi rękami lub odłożyć do magazynu.
4. Każdą ułożoną cegłę możesz zdjąć pustymi rękami i przenieść. Wróć na jej piętro i naciśnij interakcję. Gdy w kolumnie leżą dwie cegły, zdejmij najpierw górną.
5. Wszystkie cegły wyglądają jednakowo. Na HUD widać nazwę budowli, czas i licznik cegieł. Pierwsza liczba podaje, ile cegieł stoi, a druga, ile przewiduje projekt. Porównaj mur z planem przy tablicy. Gdy położenie wszystkich cegieł się zgadza, wejdźcie na lądowisko oznaczone literą H.

Po odlocie śmigłowca zobaczysz medal, „Gratulacje!”, nazwę budowli i czas misji. Pomiar zatrzymuje się po wejściu ekipy na lądowisko i na czas pauzy. Potwierdź przez **Enter** lub **A** na padzie, aby wrócić do menu głównego. Wybierz **Graj**, aby ponownie otworzyć ekran ekipy i rozpocząć dowolną misję. Podłączone pady zachowują przypisania do graczy.

## Medale i przeszkody

Na liście plansz przy każdej ukończonej budowli widać medal i najlepszy czas w formacie minut i sekund. Najlepszy czas jest wspólny dla gry solo i w parze. Stare srebrne i złote medale zachowują zaliczenie planszy i zyskują czas po następnym ukończeniu. Gra zapisuje osiągnięcia, ustawienia i ekipę w `localStorage`. **Wyczyść medale** usuwa także najlepsze czasy. Przywrócenie ustawień domyślnych zachowuje oba osiągnięcia.

- **Złodziej.** Gwizd zapowiada próbę kradzieży cegły z parteru. Ucieka podskakując, kiedy budowniczy znajdzie się na ziemi. Jeśli zdążył podnieść cegłę, ucieka z nią za ekran.
- **Paleta.** Zejdź z miejsca oznaczonego cieniem, zanim opadnie ładunek. Trafiona postać spada pod miejscem uderzenia i miga. Po lądowaniu możesz od razu dalej budować.
- **Piorun.** Gdy nadciąga burza, usłyszysz grzmot. Zejdź poziom niżej. Błysk na planszy strąca postacie z najwyższego podestu.
- **Pies.** Wbiega zza krawędzi placu i przesuwa drabinę o jedną kolumnę, nawet w obecności budowniczych na ziemi. Przytrzymanie uchwytu chroni koła. Upadek ze szczebli jest bezpieczny, a oba magazyny są dostępne przez cały etap.

Trafienie paletą lub piorunem odbiera niesioną cegłę. Przez 1,5 sekundy od trafienia postać miga i może bezpiecznie wrócić do pracy. Zbudowany mur zachowuje postęp.

## Dzień, noc i ptaki

Każda budowa zaczyna się za dnia. Po 45 sekundach tło stopniowo ciemnieje. Noc zaczyna się po minucie, a po dwóch minutach wraca dzień. Co jakiś czas dwa ptaki siadają na końcach podestów, zmieniając piętro i stronę przy kolejnych przylotach. Zrywają się do lotu, gdy podejdzie budowniczy na ich piętrze. Zmiany oświetlenia i ruch ptaków zatrzymują się podczas pauzy.

## Pięć budowli

Każda budowla sięga od ziemi do wysokości 160 pikseli na nieruchomej planszy 320 × 240. To dziesięć pięter i 20 rzędów cegieł. Proporcje brył, układ okien i prześwitów nawiązują do ilustracji z Atari 2600 i opisów rzędów w poradniku. [Master Builder — poradnik red_soul](https://gamefaqs.gamespot.com/atari2600/584876-master-builder/faqs/44594)

| Budowla           | Kształt                                                              | Dostępne pola | Cegły w projekcie |
| ----------------- | -------------------------------------------------------------------- | ------------: | ----------------: |
| City Hall         | Pełne, symetryczne tarasy z wąskim zwieńczeniem                      |           260 |               136 |
| Catholic Church   | Wysoka wieża i trzy otwory przy ziemi                                |           260 |               100 |
| Commercial Centre | Wieżowiec po prawej i ukośna szczelina w niskim skrzydle             |           260 |               131 |
| History Museum    | Schodkowa bryła wznosząca się w prawo ponad cienką podstawą          |           260 |               116 |
| Memorial Building | Brama z szerokim zwieńczeniem, prześwitem i dwiema masywnymi stopami |           240 |               152 |

[Pięć ukończonych budowli w grze](tests/e2e/visual/chromium/buildings.png)

## Przerwanie i wznowienie gry

Naciśnij **Esc** lub **Start** na padzie, aby zatrzymać grę i otworzyć ekran ekipy. Możesz zmienić wygląd postaci, przypisać klawisze i przełączyć **Drugi gracz**. Zielony **✓** wznawia bieżącą budowę. Drugi gracz po ponownym włączeniu wraca z pustymi rękami.

Czerwony **×** na ekranie ekipy otwiera potwierdzenie przerwania gry. W potwierdzeniu zielony **✓** kończy bieżącą misję i wraca do menu, a czerwony **×** wraca do ekipy. Żeby zacząć poziom od nowa, przerwij misję i wybierz budowlę ponownie.

## Pady, klawiatura i telewizor

Podłącz komputer przez HDMI do telewizora, otwórz grę w przeglądarce desktopowej i podłącz jeden lub dwa pady USB/Bluetooth. Na ekranie ekipy naciśnij przycisk na każdym padzie w kolejności graczy. Po rozłączeniu przypisanego pada, utracie fokusu lub ukryciu karty gra zatrzymuje się i otwiera ekran ekipy. Po rozłączeniu kontrolera ekran wskazuje odłączonego pada. Po ponownym podłączeniu pada naciśnij na nim przycisk, aby przypisać go do gracza. Wybierz zielony **✓** na ekranie ekipy, aby kontynuować. Można również wznowić grę z klawiatury.

W ustawieniach można zmienić klawisze obu osób, martwą strefę analogu (domyślnie 25%) i pełny ekran. Przełącznik **Dźwięk** steruje efektami, a **Muzyka** zapętlonym utworem w tle. Muzyka jest domyślnie włączona. Martwa strefa pomija niewielkie wychylenia lewego drążka. Domyślne 25% oznacza, że ruch w danym kierunku zaczyna się po przekroczeniu 25% na odpowiedniej osi. Zwiększenie wartości pomaga, gdy drążek sam wysyła sygnał w spoczynku. Blokada zapisu pozwala grać z ustawieniami w pamięci. Przy ghostingu fizycznej klawiatury zmień zestaw klawiszy lub użyj pada.

Gra zachowuje proporcje 4:3 i skaluje piksele całkowicie, kiedy jest na to miejsce. Menu obsługują strzałki, Enter i Esc na klawiaturze albo krzyżak, A i B na padzie. Przeglądarka może wymagać naciśnięcia klawisza do odblokowania audio. Jeśli odrzuci pełny ekran wywołany padem, wybierz go w ustawieniach klawiszem Enter albo użyj F11. Docelową platformą TV jest przeglądarka komputera podłączonego przez HDMI. Dla pada bez standardowego mapowania i przeglądarki bez Gamepad API gra pokazuje instrukcję użycia klawiatury.

## Polecenia npm

| Polecenie                   | Działanie                                                                  |
| --------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`               | Vite w trybie developerskim                                                |
| `npm run build`             | Sprawdzenie TypeScript i produkcyjny katalog `dist/`                       |
| `npm run preview`           | Lokalny podgląd zbudowanej gry                                             |
| `npm run lint`              | ESLint                                                                     |
| `npm run format:check`      | Sprawdzenie formatowania przez Prettier                                    |
| `npm run typecheck`         | TypeScript strict dla projektu i osobno rdzenia bez DOM                    |
| `npm run test:unit`         | Reguły budowy, ruch, walidacja i wejście                                   |
| `npm run test:integration`  | Pięć niezależnych misji, zapis, dwa kontrolery i klawiatura                |
| `npm run test:coverage`     | Jednostkowe i integracyjne z progami dla domeny i aplikacji                |
| `npm run test:architecture` | dependency-cruiser, AST, kontrolne naruszenia i samodzielny build          |
| `npm run test:e2e`          | Playwright na bieżącym `dist/`, lokalny serwer uruchamia się automatycznie |
| `npm run check`             | Pełna sekwencja jakości wraz ze świeżym buildem i E2E                      |

Przed pierwszym E2E wykonaj `npx playwright install chromium firefox`. Samo uruchomienie testów korzysta z lokalnych plików. Wzorce wizualne zapisano osobno dla obu silników na macOS. Raporty i sposób oceny różnic opisuje [TESTING.md](TESTING.md).

## Wdrożenie na MyDevil

1. Na komputerze z przypiętą wersją Node uruchom `npm ci`, potem `npm run build`. Powstanie plik `dist/index.html` i komplet lokalnych zasobów.
2. Opcjonalnie obejrzyj ten konkretny build przez `npm run preview`. Lokalny serwer używany w E2E udostępnia go także pod `/gry/pixel-builders/`.
3. Przez SFTP lub SSH prześlij **zawartość** `dist/` do katalogu publicznego swojej domeny lub wybranego podkatalogu na MyDevil. Zachowaj nazwy i strukturę. Przy aktualizacji istniejącej gry prześlij nowe pliki zasobów przed podmianą `index.html`.
4. Właściciel domeny konfiguruje certyfikat i HTTPS na hostingu. Otwórz adres HTTPS z końcowym ukośnikiem dla podkatalogu. Sprawdź dołączenie ekip, dźwięk po interakcji i pobranie pierwszej cegły.

Na serwer trafiają wyłącznie pliki statyczne. Ścieżki są względne, więc konfiguracja nie wymaga procesu Node ani reguł przepisywania adresów. Konto i dane dostępowe należą do właściciela hostingu.

Opis przepływu danych i decyzji technicznych zawiera [ARCHITECTURE.md](ARCHITECTURE.md). Stan etapów i historia wydania są w [PLAN.md](PLAN.md) i [CHANGELOG.md](CHANGELOG.md).
