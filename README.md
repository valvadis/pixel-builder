# Pixel Builders

[![Testy Pixel Builders](https://github.com/valvadis/pixel-builder/actions/workflows/check.yml/badge.svg)](https://github.com/valvadis/pixel-builder/actions/workflows/check.yml)

Pikselowa gra budowlana inspirowana Atari 2600. Graj samodzielnie lub w dwie osoby na jednym ekranie. Odtwórz jedną z pięciu budowli według planu i dotrzyj z ekipą na lądowisko.

![Pięć ukończonych budowli w Pixel Builders](tests/e2e/visual/chromium/buildings.png)

## Uruchomienie

Użyj wersji Node wskazanej w `.nvmrc`. W katalogu projektu uruchom Vite poniższymi poleceniami.

```sh
npm ci
npm run dev
```

Otwórz adres podany przez Vite. **Graj** otwiera wybór postaci i planszy. **Instrukcja** pokazuje sterowanie, zasady budowy i przeszkody. Gra obsługuje wspólną klawiaturę, dwa pady i pełny ekran. Wybierz polski lub angielski w menu **Ustawienia → Język**. Gra zapamięta wybór na kolejne uruchomienia.

## Sterowanie

| Akcja      | Gracz 1 | Gracz 2 | Pad                     |
| ---------- | ------- | ------- | ----------------------- |
| Chodzenie  | ← / →   | A / D   | Krzyżak lub lewy drążek |
| Wspinaczka | ↑ / ↓   | W / S   | Góra / dół              |
| Interakcja | Enter   | F       | A / Cross               |
| Pauza      | Esc     | Esc     | Start                   |

Przycisk interakcji pobiera, układa i odzyskuje cegły. Przy kołach drabiny przytrzymaj go z pustymi rękami i rusz w bok. W menu używaj strzałek lub krzyżaka. Enter i A zatwierdzają, Esc i B cofają. Przypisania klawiszy, medale i najlepsze czasy solo i w parze zapisują się w przeglądarce.

## Build i testy

```sh
npm run build
npx playwright install chromium firefox
npm run check
```

`npm run build` tworzy statyczny katalog `dist/`. `npm run check` uruchamia analizę kodu, testy Vitest, kontrolę architektury i testy Playwright w obu przeglądarkach.

[Architektura](ARCHITECTURE.md) · [Raport testów](TESTING.md) · [Historia zmian](CHANGELOG.md)
