import { expect, it } from "vitest";
import {
  createPreferencesStore,
  defaultSettings,
  type KeyValueStorage,
  type Settings,
} from "../../src/adapters/storage";
import { defaultBindings, type Bindings } from "../../src/adapters/input";

function storage(initial: unknown = null) {
  const data = new Map<string, string>();
  const prefs = "pixel-builders/v1";
  if (initial !== null) data.set(prefs, JSON.stringify(initial));
  let writes = 0;
  const port: KeyValueStorage = {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (key) => data.get(key) ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, value);
      writes++;
    },
  };
  const open = () => createPreferencesStore(() => port);
  return {
    store: open(),
    open,
    port,
    saved: () => JSON.parse(port.getItem(prefs) ?? "null"),
    writeCount: () => writes,
  };
}

const oldFive = (): Bindings => {
  const [arrows, wasd] = defaultBindings();
  return [wasd, arrows];
};
type FormerKeys = Bindings[number] & { grip: string };
const oldSix = (): [FormerKeys, FormerKeys] => {
  const [first, second] = oldFive();
  return [
    { ...first, grip: "KeyG" },
    { ...second, grip: "ShiftRight" },
  ];
};

it("tworzy niezależne domyślne preferencje i odtwarza język, dźwięk, deadzone, ekipę, medale i klawisze", () => {
  const { store, writeCount } = storage();
  const settings = store.load();
  expect(settings).toEqual({
    language: "pl",
    muted: false,
    music: true,
    deadzone: 0.25,
    bindings: defaultBindings(),
    crew: 2,
    appearances: ["blue", "gold"],
    medals: {},
  });
  settings.language = "en";
  settings.muted = true;
  expect(settings.music).toBe(true);
  settings.deadzone = 0.4;
  settings.crew = 1;
  settings.appearances = ["red", "red"];
  store.award(settings, "city-hall", 1, 4800);
  store.award(settings, "city-hall", 1, 4800);
  store.award(settings, "history-museum", 2, 7000);
  settings.bindings[1].action = "KeyP";
  store.save(settings);
  expect(store.load()).toEqual(settings);
  settings.muted = false;
  settings.music = false;
  store.save(settings);
  expect(store.load()).toEqual(settings);
  expect(writeCount()).toBe(4);
  expect(defaultSettings().medals).toEqual({});
  expect(defaultSettings().bindings[1].action).toBe("KeyF");
});

it.each([oldFive, oldSix])(
  "migruje dawną domyślną parę na strzałki P1 i WASD P2 jeden raz",
  (create) => {
    const { store, saved, writeCount } = storage({
      record: 12345,
      muted: true,
      deadzone: 0.3,
      bindings: create(),
    });
    const expected = {
      ...defaultSettings(),
      muted: true,
      music: false,
      deadzone: 0.3,
    };
    expect(store.load()).toEqual(expected);
    expect(saved()).toEqual({
      language: "pl",
      muted: true,
      music: false,
      deadzone: 0.3,
      crew: 2,
      appearances: ["blue", "gold"],
      bindings: expected.bindings,
      bindingsVersion: 2,
    });
    expect(store.load()).toEqual(expected);
    expect(writeCount()).toBe(1);
  },
);

it.each(["KeyG", "KeyQ", "ShiftRight"])(
  "usuwa chwyt i rekord, zachowując indywidualnie przypisany %s",
  (action) => {
    const original = oldSix();
    original[1].action = action;
    const { store, saved, writeCount } = storage({
      record: 12345,
      muted: true,
      deadzone: 0.35,
      bindings: original,
    });
    const result = store.load();
    expect(result).toMatchObject({
      muted: true,
      deadzone: 0.35,
      bindings: [{ action: "KeyF" }, { action }],
    });
    expect(result.bindings.every((keys) => !("grip" in keys))).toBe(true);
    expect(saved().bindings).toEqual(result.bindings);
    expect(saved()).not.toHaveProperty("record");
    expect(store.load()).toEqual(result);
    expect(writeCount()).toBe(1);
  },
);

it("zachowuje graczy dla dawniejszej nietypowej konfiguracji i późniejszego świadomego wyboru WASD dla P1", () => {
  const keys = oldSix();
  keys[0].grip = "KeyV";
  const { store } = storage({ bindings: keys });
  const expected = oldFive();
  expect(store.load().bindings).toEqual(expected);
  const fresh = storage();
  const settings = fresh.store.load();
  settings.bindings = [settings.bindings[1], settings.bindings[0]];
  fresh.store.save(settings);
  expect(fresh.store.load().bindings).toEqual(expected);
});

it("po odmowie migracji zwraca prawidłowe preferencje i osobno zdobyte medale", () => {
  const saved = {
    difficulty: "easy",
    muted: true,
    deadzone: 0.4,
    medals: { "city-hall": ["gold"] },
    bindings: oldSix(),
  };
  const store = createPreferencesStore(() => ({
    length: 0,
    key: () => null,
    removeItem: () => {
      throw Error("denied");
    },
    getItem: () => JSON.stringify(saved),
    setItem: () => {
      throw Error("denied");
    },
  }));
  expect(store.load()).toEqual({
    ...defaultSettings(),
    muted: true,
    deadzone: 0.4,
    medals: { "city-hall": {} },
    music: false,
    bindings: defaultBindings(),
  });
});

it("odrzuca uszkodzone identyfikatory i wartości, scala historyczne medale dla ukończonej planszy", () => {
  const { store, saved, writeCount } = storage({
    difficulty: "legendary",
    medals: {
      "city-hall": ["silver", "gold", "silver", 5, "bronze"],
      "history-museum": ["gold"],
      "commercial-centre": ["silver"],
      "memorial-building": [],
      "catholic-church": "gold",
      "<img>": ["gold"],
      constructor: ["gold"],
    },
  });
  const result = store.load();
  expect(result.crew).toBe(2);
  expect(saved()).not.toHaveProperty("difficulty");
  expect(result.medals).toEqual({
    "city-hall": {},
    "history-museum": {},
    "commercial-centre": {},
  });
  expect(saved()).not.toHaveProperty("medals");
  expect(store.load()).toEqual(result);
  expect(writeCount()).toBe(4);
  const stale: Settings = {
    ...result,
    bindings: oldSix(),
    medals: { "history-museum": {} },
  };
  store.save(stale);
  expect(store.load().medals).toEqual(result.medals);
  expect(saved().bindings).toEqual(oldFive());
});

it("uszkodzone ustawienia lub blokada zapisu nie przerywają gry", () => {
  const values = [
    "{",
    "null",
    "[]",
    JSON.stringify({ muted: 1, deadzone: 2, bindings: [], medals: 5 }),
    JSON.stringify({ medals: [] }),
  ];
  const store = createPreferencesStore(() => ({
    length: 0,
    key: () => null,
    removeItem: () => {
      throw Error("quota");
    },
    getItem: () => values.shift() ?? null,
    setItem() {
      throw Error("quota");
    },
  }));
  for (let i = 0; i < 5; i++) expect(store.load()).toEqual(defaultSettings());
  expect(() => store.save(defaultSettings())).not.toThrow();
  const blocked = createPreferencesStore(() => {
    throw Error("denied");
  });
  expect(blocked.load()).toEqual(defaultSettings());
  const local = defaultSettings();
  blocked.award(local, "city-hall", 1, 4800);
  blocked.award(local, "city-hall", 1, 4900);
  blocked.award(local, "city-hall", 2, 7100);
  blocked.save(local);
  expect(local.medals).toEqual({ "city-hall": { 1: 4800, 2: 7100 } });
  blocked.clearMedals(local);
  expect(local.medals).toEqual({});
});

it("dwie karty zapisują opcje i niezależne czasy dla obu ekip bez przywracania wyczyszczonych medali", () => {
  const { store: first, open, port } = storage();
  const second = open();
  const a = first.load(),
    b = second.load();
  port.setItem("other-game/medals/city-hall/gold", "1");
  a.muted = true;
  a.crew = 1;
  first.save(a);
  second.award(b, "city-hall", 1, 4500);
  first.award(a, "city-hall", 1, 4300);
  second.award(b, "city-hall", 2, 4200);
  second.award(b, "city-hall", 1, 4400);
  second.award(b, "history-museum", 2, 8100);
  a.deadzone = 0.4;
  first.save(a);
  expect(open().load()).toMatchObject({
    crew: 1,
    muted: true,
    deadzone: 0.4,
    medals: {
      "city-hall": { 1: 4300, 2: 4200 },
      "history-museum": { 2: 8100 },
    },
  });
  second.clearMedals(b);
  a.muted = false; // This tab still has its older collection in memory.
  first.save(a);
  expect(open().load()).toMatchObject({
    muted: false,
    deadzone: 0.4,
    crew: 1,
    medals: {},
  });
  first.award(a, "city-hall", 1, 4900);
  expect(a.medals).toEqual({ "city-hall": { 1: 4900 } });
  expect(open().load().medals).toEqual(a.medals);
  expect(port.getItem("other-game/medals/city-hall/gold")).toBe("1");
});

it("po częściowej migracji następny zapis ustawień zachowuje medale, zaś reset usuwa także starą kopię", () => {
  const legacy = {
    ...defaultSettings(),
    muted: true,
    medals: { "city-hall": ["silver", "gold"] },
  };
  for (const reset of [false, true]) {
    const { open, port } = storage(legacy);
    const original = port.setItem;
    port.setItem = (key, value) => {
      if (key.endsWith("/city-hall")) throw Error("quota");
      original(key, value);
    };
    const store = open();
    const settings = store.load();
    expect(settings.medals).toEqual({ "city-hall": {} });
    port.setItem = original;
    if (reset) store.clearMedals(settings);
    else store.save(settings);
    expect(open().load()).toMatchObject({
      muted: true,
      medals: reset ? {} : { "city-hall": {} },
    });
  }
});

it("odczytuje dawne rozdzielone medale i odrzuca złą ekipę", () => {
  const { port, store } = storage({
    crew: 3,
    appearances: ["invalid", "blue"],
  });
  port.setItem("pixel-builders/medals/city-hall/gold", "1");
  port.setItem("pixel-builders/medals/city-hall/silver", "1");
  port.setItem("pixel-builders/medals/catholic-church/silver", "1");
  port.setItem("pixel-builders/medals/memorial-building/invalid", "1");
  const settings = store.load();
  expect(settings).toMatchObject({
    crew: 2,
    appearances: ["blue", "gold"],
    medals: { "city-hall": {}, "catholic-church": {} },
  });
  store.clearMedals(settings);
  expect(store.load().medals).toEqual({});
});

it("zachowuje ukończenia ze wspólnym czasem i odrzuca błędne pomiary", () => {
  const { port, open } = storage({ medals: { "city-hall": ["gold"] } });
  const prefix = "pixel-builders/medals/";
  const hall = prefix + "city-hall/";
  const church = prefix + "catholic-church/";
  port.setItem(church + "time-4501", "1");
  port.setItem(hall + "time-1-4600", "1");
  port.setItem(hall + "time-1-4400", "1");
  port.setItem(hall + "time-2-5400", "1");
  for (const suffix of [
    "time-1.5",
    "time-0",
    "time-0300",
    "time-3-300",
    "time-2-0300",
    "time-1-0",
    "time-2-1.5",
    "time-2-9007199254740992",
    "time-1-4000/extra",
  ])
    port.setItem(prefix + "history-museum/" + suffix, "1");
  port.setItem(hall + "time-2-4000", "bad");
  port.setItem(hall + "silver", "1");

  const store = open();
  const settings = store.load();
  const initial = { "city-hall": { 1: 4400, 2: 5400 }, "catholic-church": {} };
  expect(settings.medals).toEqual(initial);
  for (const ticks of [0, Infinity, NaN, 60.5, 4600, 4400])
    store.award(settings, "city-hall", 1, ticks);
  store.award(settings, "__proto__", 2, 3000);
  expect(open().load().medals).toEqual(initial);

  store.award(settings, "city-hall", 1, 4399);
  store.award(settings, "catholic-church", 2, 5200);
  expect(port.getItem(hall + "time-1-4400")).toBeNull();
  expect(port.getItem(hall + "time-2-5400")).toBe("1");
  expect(port.getItem(church + "time-4501")).toBe("1");
  expect(open().load().medals).toEqual({
    "city-hall": { 1: 4399, 2: 5400 },
    "catholic-church": { 2: 5200 },
  });
  store.clearMedals(settings);
  expect(open().load().medals).toEqual({});
  expect(port.getItem(church + "time-4501")).toBeNull();
});

it("migruje nieznany język na polski i zachowuje pozostałe preferencje", () => {
  const { store, saved } = storage({ language: "fr", music: false });
  expect(store.load()).toMatchObject({ language: "pl", music: false });
  expect(saved()).toMatchObject({ language: "pl", music: false });
});
