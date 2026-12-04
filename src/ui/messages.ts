import type { Language } from "../config";
import type { LevelDefinition } from "../domain";

const en = {
  pageTitle: "Pixel Builders · A game for 1–2 players",
  play: "Play",
  settings: "Settings",
  instructions: "How to play",
  languageName: "English",
  back: "Back",
  home: "Back to the main menu",
  confirm: "Confirm",
  cancel: "Cancel",
  on: "ON",
  off: "OFF",
  player: (number: number) => `Player ${number}`,
  keyboardNav: "ARROWS  ·  ENTER OK  ·  ESC BACK",
  padNav: "✚ SELECT  ·  A OK  ·  B BACK",
  crew: {
    title: "Crew",
    lobby: "Assemble your crew",
    appearance: "appearance",
    appearances: {
      blue: "Foreman",
      gold: "Miner",
      mint: "Gardener",
      violet: "Mechanic",
      red: "Rescuer",
    },
    padControls: "D-pad · A",
    pad: "Controller",
    second: "Second player",
    start: "Start building",
    back: "Back to menu",
    resume: "Resume game",
    quit: "Quit game",
    padLost: (number: number) => `Player ${number}'s gamepad disconnected.`,
    padJoined: "Gamepad assigned.",
    padUnavailable:
      "Gamepad API unavailable. Use a keyboard in a desktop browser.",
    padNonstandard:
      "This gamepad uses a non-standard layout. Use a standard gamepad or the keyboard.",
  },
  levels: {
    label: "Level",
    select: "Choose a level",
    soloTime: "Best solo time",
    duoTime: "Best two-player time",
    medal: "Completion medal",
  },
  options: {
    sound: "Sound",
    music: "Music",
    deadzone: "Analog stick dead zone",
    keys: "Change keys",
    fullscreen: "Fullscreen",
    fullscreenHint: "Press Enter to enable fullscreen, or use F11.",
    language: "Language",
    reset: "Restore defaults",
    resetTitle: "Restore default settings?",
    resetInfo:
      "This restores the default controls, audio and crew. You keep your language, medals and times.",
    wipe: "Clear medals",
    wipeTitle: "Clear all medals?",
    wipeInfo: "This removes medals and best times for all five levels.",
  },
  keys: {
    title: "Key bindings",
    prompt: "Choose an action and press its new key.",
    listening: "Press a new key. Use Esc or B on the gamepad to cancel.",
    saved: "Key binding saved.",
    cancelled: "Change cancelled.",
    unsupported:
      "Choose a letter, number, symbol, arrow, Shift, Enter or Space.",
    taken: "This key is already assigned.",
    controls: {
      left: "Left",
      right: "Right",
      up: "Up",
      down: "Down",
      action: "Action",
    },
    names: {
      ShiftRight: "Right Shift",
      ShiftLeft: "Left Shift",
      Space: "Space",
    },
  },
  exit: {
    question: "Do you want to quit the game?",
    yes: "Yes, quit the game",
    no: "No, return to the crew",
  },
  congratulations: "Congratulations!",
  hud: {
    clock: "Build time",
    bricks: "Brick count",
    carrying: "carrying a brick",
    gripping: "holding the ladder",
    emptyHands: "hands free",
    dog: "The dog is at the ladder wheels.",
    thief: "A thief is eyeing the bricks.",
    thiefWithBrick: "The thief is fleeing with a brick.",
    thiefFleeing: "The thief is fleeing.",
    palletWarning: (floor: number) =>
      `A pallet is about to drop on ${floor === 0 ? "the ground floor" : `floor ${floor}`}.`,
    palletDown: (floor: number) =>
      `The pallet blocks two spots on ${floor === 0 ? "the ground floor" : `floor ${floor}`}.`,
    storm: "A storm is coming. Get off the roof.",
    lightning: "Lightning on the roof.",
  },
  manual: {
    goal: "Your objective",
    controls: "Controls",
    building: "Building and ladder",
    hazards: "Hazards",
    levels: "Five levels",
    navigation: "Guide pages",
    page: (number: number, count: number) => `Page ${number} of ${count}`,
    previous: "Previous page",
    next: "Next page",
    walk: "Walk",
    climb: "Climb",
    action: "Action",
    pause: "Pause",
    chooseLevel: "Choose any level from the crew screen.",
    padControls:
      "Move with the D-pad or left stick. A / Cross performs the action, and B / Circle goes back in menus.",
    pauseControls: "Press Esc on the keyboard or Start on the gamepad.",
    goalCopy: `<p>Build solo or in a pair. Approach the <strong>PLAN</strong> board by the left supply rack and press Action to reveal the outline for 6 seconds.</p>
        <p>Fill every spot in the outline and remove any extra bricks. When the wall is ready, bring the whole crew to the <strong>H landing pad</strong>.</p>
        <p>The helicopter completes the mission. Your medal and best times for solo and two-player runs appear in the level list.</p>`,
    buildingCopy: `<p><strong>Action</strong> picks up a brick at the rack, places it at the crosshair, or passes it to a teammate with free hands.</p>
        <p>With empty hands you can remove a brick. Start each column with the bottom brick and remove from the top.</p>
        <p><strong>Move the ladder.</strong> Stand by its wheels with empty hands, hold Action and move sideways. Use up and down to climb.</p>`,
    hazardsCopy: `<dl class="manual-hazards">
        <div><dt>Dog</dt><dd>Pushes the ladder. Hold the handle to stop its wheels.</dd></div>
        <div><dt>Thief</dt><dd>Whistles, then tries to steal a ground-floor brick. Walk toward him on the ground to scare him off.</dd></div>
        <div><dt>Pallet</dt><dd>Its shadow marks where it will drop. Step out from under the load.</dd></div>
        <div><dt>Lightning</dt><dd>Get off the roof when you hear thunder. A pallet or lightning makes you drop your brick and stuns you for 3 seconds. So does a fall from a pushed ladder.</dd></div>
      </dl>`,
  },
};

const pl: typeof en = {
  pageTitle: "Pixel Builders · Gra dla 1–2 osób",
  play: "Graj",
  settings: "Ustawienia",
  instructions: "Instrukcja",
  languageName: "Polski",
  back: "Wróć",
  home: "Wróć do menu głównego",
  confirm: "Zatwierdź",
  cancel: "Anuluj",
  on: "WŁ.",
  off: "WYŁ.",
  player: (number) => `Gracz ${number}`,
  keyboardNav: "STRZAŁKI  ·  ENTER OK  ·  ESC WRÓĆ",
  padNav: "✚ WYBÓR  ·  A OK  ·  B WRÓĆ",
  crew: {
    title: "Ekipa",
    lobby: "Zbierz ekipę",
    appearance: "wygląd",
    appearances: {
      blue: "Brygadzista",
      gold: "Górniczka",
      mint: "Ogrodnik",
      violet: "Mechaniczka",
      red: "Ratownik",
    },
    padControls: "Krzyżak · A",
    pad: "Pad",
    second: "Drugi gracz",
    start: "Rozpocznij budowę",
    back: "Wróć do menu",
    resume: "Wznów grę",
    quit: "Przerwij grę",
    padLost: (number) => `Odłączono pad gracza ${number}.`,
    padJoined: "Pad przypisany.",
    padUnavailable:
      "Brak Gamepad API. Zagrajcie na klawiaturze w przeglądarce komputera.",
    padNonstandard:
      "Niestandardowy pad. Użyj klawiatury lub pada z mapowaniem standardowym.",
  },
  levels: {
    label: "Poziom",
    select: "Wybierz poziom",
    soloTime: "Najlepszy czas solo",
    duoTime: "Najlepszy czas w parze",
    medal: "Medal za ukończenie",
  },
  options: {
    sound: "Dźwięk",
    music: "Muzyka",
    deadzone: "Martwa strefa analogu",
    keys: "Zmień klawisze",
    fullscreen: "Pełny ekran",
    fullscreenHint: "Wybierz pełny ekran klawiszem Enter lub użyj F11.",
    language: "Język",
    reset: "Przywróć ustawienia domyślne",
    resetTitle: "Przywrócić ustawienia domyślne?",
    resetInfo:
      "Przywrócisz domyślne sterowanie, dźwięk, muzykę i ekipę. Zachowasz język, medale i czasy.",
    wipe: "Wyczyść medale",
    wipeTitle: "Usunąć wszystkie medale?",
    wipeInfo: "Usuniesz medale i najlepsze czasy ze wszystkich pięciu plansz.",
  },
  keys: {
    title: "Przypisanie klawiszy",
    prompt: "Wybierz akcję i naciśnij nowy klawisz.",
    listening: "Naciśnij nowy klawisz. Esc lub B na padzie anuluje.",
    saved: "Zapisano przypisanie.",
    cancelled: "Zmiana anulowana.",
    unsupported:
      "Wybierz literę, cyfrę, znak, strzałkę, Shift, Enter lub spację.",
    taken: "Ten klawisz jest już przypisany.",
    controls: {
      left: "W lewo",
      right: "W prawo",
      up: "W górę",
      down: "W dół",
      action: "Interakcja",
    },
    names: {
      ShiftRight: "Prawy Shift",
      ShiftLeft: "Lewy Shift",
      Space: "Spacja",
    },
  },
  exit: {
    question: "Czy chcesz przerwać grę?",
    yes: "Tak, przerwij grę",
    no: "Nie, wróć do ekipy",
  },
  congratulations: "Gratulacje!",
  hud: {
    clock: "Czas budowy",
    bricks: "Licznik cegieł",
    carrying: "niesie cegłę",
    gripping: "trzyma drabinę",
    emptyHands: "wolne ręce",
    dog: "Pies jest przy kołach drabiny.",
    thief: "Złodziej czai się przy cegłach.",
    thiefWithBrick: "Złodziej ucieka z cegłą.",
    thiefFleeing: "Złodziej ucieka.",
    palletWarning: (floor) =>
      `Paleta zaraz opadnie ${floor === 0 ? "na parterze" : `na piętrze ${floor}`}.`,
    palletDown: (floor) =>
      `Paleta zajmuje dwa miejsca ${floor === 0 ? "na parterze" : `na piętrze ${floor}`}.`,
    storm: "Nadciąga burza. Zejdź z dachu.",
    lightning: "Piorun na dachu.",
  },
  manual: {
    goal: "Cel gry",
    controls: "Sterowanie",
    building: "Budowanie i drabina",
    hazards: "Przeszkody",
    levels: "Pięć plansz",
    navigation: "Strony instrukcji",
    page: (number, count) => `Strona ${number} z ${count}`,
    previous: "Poprzednia strona",
    next: "Następna strona",
    walk: "Chodzenie",
    climb: "Wspinaczka",
    action: "Akcja",
    pause: "Pauza",
    chooseLevel: "Dowolną planszę wybierzesz na ekranie ekipy.",
    padControls:
      "Krzyżak lub lewy drążek steruje ruchem. A / krzyżyk wykonuje akcję, a B / kółko cofa w menu.",
    pauseControls: "Esc albo Start na padzie.",
    goalCopy: `<p>Buduj samodzielnie lub w parze. Podejdź do tablicy <strong>PLAN</strong> przy lewym magazynie i naciśnij akcję, aby na 6 sekund zobaczyć obrys.</p>
        <p>Wypełnij wszystkie pola obrysu i zdejmij cegły ułożone poza nim. Gdy mur będzie gotowy, doprowadź całą ekipę na <strong>lądowisko H</strong>.</p>
        <p>Śmigłowiec kończy misję. Medal i najlepsze czasy gry solo i w parze znajdziesz na liście plansz.</p>`,
    buildingCopy: `<p><strong>Przycisk akcji</strong> pobiera cegłę w magazynie, układa ją w polu wskazanym celownikiem lub podaje partnerowi z wolnymi rękami.</p>
        <p>Pustymi rękami możesz zdjąć cegłę. W każdej kolumnie połóż najpierw dolną, a zdejmuj od górnej.</p>
        <p><strong>Przesuń drabinę.</strong> Stań z pustymi rękami przy kołach, przytrzymaj akcję i rusz w bok. Góra i dół pozwalają się wspinać.</p>`,
    hazardsCopy: `<dl class="manual-hazards">
        <div><dt>Pies</dt><dd>Przesuwa drabinę. Przytrzymaj uchwyt, aby zatrzymać koła.</dd></div>
        <div><dt>Złodziej</dt><dd>Po gwizdnięciu próbuje zabrać cegłę z parteru. Idź po ziemi w jego stronę, żeby go spłoszyć.</dd></div>
        <div><dt>Paleta</dt><dd>Cień pokazuje miejsce upadku. Zejdź spod ładunku.</dd></div>
        <div><dt>Piorun</dt><dd>Po grzmocie zejdź z dachu. Paleta i błysk wytrącają cegłę i ogłuszają na 3 sekundy. Upadek z przesuniętej drabiny także.</dd></div>
      </dl>`,
  },
};

export type Messages = typeof en;
export const messages: Record<Language, Messages> = { pl, en };

const polishLevelNames = new Map([
  ["city-hall", "Ratusz"],
  ["catholic-church", "Kościół katolicki"],
  ["commercial-centre", "Centrum handlowe"],
  ["history-museum", "Muzeum historyczne"],
  ["memorial-building", "Memoriał"],
]);

export function levelName(level: LevelDefinition, language: Language) {
  return language === "pl"
    ? (polishLevelNames.get(level.id) ?? level.name)
    : level.name;
}
