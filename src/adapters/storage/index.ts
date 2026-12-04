import type { CrewSize } from "../../domain";
import {
  APPEARANCES,
  type Appearance,
  type CrewAppearance,
  type Language,
} from "../../config";
import {
  controls,
  defaultBindings,
  validBindings,
  type Bindings,
} from "../input";

type MedalTimes = Partial<Record<CrewSize, number>>;

export interface Settings {
  language: Language;
  muted: boolean;
  music: boolean;
  deadzone: number;
  bindings: Bindings;
  crew: CrewSize;
  appearances: CrewAppearance;
  medals: Partial<Record<string, MedalTimes>>;
}

export interface PreferencesStore {
  load(): Settings;
  save(settings: Settings): void;
  award(
    settings: Settings,
    levelId: string,
    crew: CrewSize,
    ticks: number,
  ): void;
  clearMedals(settings: Settings): void;
}

export type KeyValueStorage = Pick<
  Storage,
  "length" | "key" | "getItem" | "setItem" | "removeItem"
>;

const storeKey = "pixel-builders/v1";
const medalPrefix = "pixel-builders/medals/";
const bindingsVersion = 2;
export const defaultSettings = (): Settings => ({
  language: "pl",
  muted: false,
  music: true,
  deadzone: 0.25,
  bindings: defaultBindings(),
  crew: 2,
  appearances: ["blue", "gold"],
  medals: {},
});

function activeControls({ left, right, up, down, action }: Bindings[number]) {
  return { left, right, up, down, action };
}

function usedOldDefaults(bindings: Bindings): boolean {
  const [arrows, wasd] = defaultBindings();
  const [first, second] = bindings;
  // Recognize the original five-action layout and the later version with
  // separate grips. A custom layout stays with its original player.
  const defaultGrips =
    (!("grip" in first) && !("grip" in second)) ||
    ("grip" in first &&
      first.grip === "KeyG" &&
      "grip" in second &&
      second.grip === "ShiftRight");
  return (
    defaultGrips &&
    controls.every((c) => first[c] === wasd[c] && second[c] === arrows[c])
  );
}

function validId(id: string) {
  return (
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) &&
    !Object.hasOwn(Object.prototype, id)
  );
}
function isLegacyMedal(value: unknown): boolean {
  return value === "silver" || value === "gold";
}

function isAppearance(value: unknown): value is Appearance {
  return APPEARANCES.some((appearance) => appearance === value);
}

function medalKeys(port: KeyValueStorage) {
  const keys: string[] = [];
  for (let i = 0; i < port.length; i++) {
    const key = port.key(i);
    if (key?.startsWith(medalPrefix)) keys.push(key);
  }
  return keys;
}
const timeKey = (id: string, crew: CrewSize, ticks: number) =>
  `${medalPrefix}${id}/time-${crew}-${ticks}`;
const validTime = (ticks: number) => Number.isSafeInteger(ticks) && ticks > 0;

function storedMedals(port: KeyValueStorage): Settings["medals"] {
  const medals: Settings["medals"] = {};
  for (const key of medalKeys(port)) {
    const [id, suffix, extra] = key.slice(medalPrefix.length).split("/");
    if (!validId(id) || extra !== undefined || port.getItem(key) !== "1")
      continue;
    if (suffix === undefined || isLegacyMedal(suffix)) {
      medals[id] ??= {};
      continue;
    }
    const time = /^time-(?:([12])-)?([1-9]\d*)$/.exec(suffix);
    if (!time) continue;
    const ticks = Number(time[2]);
    if (!validTime(ticks)) continue;
    const times = (medals[id] ??= {});
    // Older times did not record the crew size, but still confer a medal.
    if (time[1]) {
      const crew = time[1] === "1" ? 1 : 2;
      times[crew] = Math.min(ticks, times[crew] ?? Infinity);
    }
  }
  return medals;
}
function legacyMedals(value: unknown, medals: Settings["medals"]): string[] {
  const keys: string[] = [];
  if (!value || Array.isArray(value) || typeof value !== "object") return keys;
  for (const [id, earned] of Object.entries(value)) {
    if (!validId(id) || !Array.isArray(earned) || !earned.some(isLegacyMedal))
      continue;
    medals[id] ??= {};
    keys.push(medalPrefix + id);
  }
  return keys;
}

function readRecord(raw: string | null): Record<string, unknown> | null {
  try {
    const data: unknown = raw === null ? null : JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data))
      return data as Record<string, unknown>;
  } catch {
    /* A damaged preferences record does not affect awards stored separately. */
  }
  return null;
}

function migrateMedals(
  port: KeyValueStorage,
  value: unknown,
  medals: Settings["medals"],
) {
  for (const key of legacyMedals(value, medals)) port.setItem(key, "1");
}

function encode(settings: Settings): string {
  return JSON.stringify({
    bindingsVersion,
    language: settings.language,
    muted: settings.muted,
    music: settings.music,
    deadzone: settings.deadzone,
    bindings: settings.bindings.map(activeControls),
    crew: settings.crew,
    appearances: settings.appearances,
  });
}

/** Access is lazy because merely reading window.localStorage may throw. */
export function createPreferencesStore(
  storage: () => KeyValueStorage,
): PreferencesStore {
  return {
    load() {
      const result = defaultSettings();
      try {
        const port = storage();
        result.medals = storedMedals(port);
        const raw = port.getItem(storeKey);
        const value = readRecord(raw);
        if (!value) return result;
        if (value.language === "en") result.language = "en";
        if ("muted" in value && typeof value.muted === "boolean")
          result.muted = value.muted;
        // Keep older profiles that chose silence quiet after migration.
        result.music =
          typeof value.music === "boolean" ? value.music : !result.muted;
        if (
          "deadzone" in value &&
          typeof value.deadzone === "number" &&
          value.deadzone >= 0 &&
          value.deadzone < 1
        )
          result.deadzone = value.deadzone;
        if (value.crew === 1) result.crew = 1;
        if (
          Array.isArray(value.appearances) &&
          value.appearances.length === 2
        ) {
          const [first, second] = value.appearances;
          if (
            isAppearance(first) &&
            isAppearance(second) &&
            (result.crew === 1 || first !== second)
          )
            result.appearances = [first, second];
        }
        if ("bindings" in value && validBindings(value.bindings)) {
          const current =
            "bindingsVersion" in value &&
            value.bindingsVersion === bindingsVersion;
          if (current || !usedOldDefaults(value.bindings)) {
            const [p1, p2] = value.bindings;
            result.bindings = [activeControls(p1), activeControls(p2)];
          }
        }
        // Persist migrations once. If writing fails, the parsed preferences and
        // earned medals are still available for the current session.
        migrateMedals(port, value.medals, result.medals);
        const canonical = encode(result);
        if (canonical !== raw) port.setItem(storeKey, canonical);
      } catch {
        // A corrupt file or disabled storage leaves the game playable.
      }
      return result;
    },
    save(settings) {
      try {
        const port = storage();
        // A previous migration may have stopped at a quota or permission error.
        // Copy the remaining historical awards before replacing that record.
        migrateMedals(port, readRecord(port.getItem(storeKey))?.medals, {});
        port.setItem(storeKey, encode(settings));
      } catch {
        /* The caller retains the current settings throughout this session. */
      }
    },
    award(settings, id, crew, ticks) {
      if (!validId(id) || !validTime(ticks)) return;
      const local = (settings.medals[id] ??= {});
      local[crew] = Math.min(ticks, local[crew] ?? Infinity);
      try {
        const port = storage();
        const medals = storedMedals(port);
        const times = (medals[id] ??= {});
        const previous = times[crew];
        if (previous === undefined || ticks < previous) {
          // Concurrent finishes use distinct keys, so a slower run cannot
          // overwrite a faster time. Retire the known previous best.
          port.setItem(timeKey(id, crew, ticks), "1");
          if (previous !== undefined)
            port.removeItem(timeKey(id, crew, previous));
          times[crew] = ticks;
        }
        legacyMedals(readRecord(port.getItem(storeKey))?.medals, medals);
        settings.medals = medals;
      } catch {
        /* Keep the award in this session when persistent storage is unavailable. */
      }
    },
    clearMedals(settings) {
      settings.medals = {};
      try {
        const port = storage();
        const old = readRecord(port.getItem(storeKey));
        if (old && "medals" in old) {
          delete old.medals;
          port.setItem(storeKey, JSON.stringify(old));
        }
        for (const key of medalKeys(port)) port.removeItem(key);
      } catch {
        /* The in-memory collection was cleared immediately. */
      }
    },
  };
}

export function createBrowserStore(): PreferencesStore {
  return createPreferencesStore(() => window.localStorage);
}
