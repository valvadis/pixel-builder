import type { GameState, LevelDefinition } from "../domain";
import { workerPortrait } from "../adapters/art";
import type { Appearance } from "../config";
import { controls, keyLabel, type InputHub } from "../adapters/input";
import type { Settings } from "../adapters/storage";
import { icon, type Icon } from "./icons";
import { medalIcon } from "./medals";
import { formatDuration } from "./duration";
import { manualHTML } from "./manual";

export type Screen =
  | "home"
  | "manual"
  | "join"
  | "levels"
  | "settings"
  | "reset-settings"
  | "reset-medals"
  | "keys"
  | "play"
  | "pause"
  | "result";
type Options = {
  screen: Screen;
  hub: InputHub;
  settings: Settings;
  state: GameState;
  level: LevelDefinition;
  levels: readonly LevelDefinition[];
  selectedLevelIndex: number;
  manualPage: number;
  notice: string;
};
const btn = (id: string, label: string, symbol: Icon, hint = "") =>
  `<button class="choice" data-id="${id}">${icon(symbol)}<span>${label}</span>${hint ? `<kbd>${hint}</kbd>` : ""}</button>`;
const labels = {
  left: "W lewo",
  right: "W prawo",
  up: "W górę",
  down: "W dół",
  action: "Interakcja",
};
const action = (id: string, label: string, symbol: "check" | "cross") =>
  `<button class="panel-action ${symbol}" data-id="${id}" title="${label}" aria-label="${label}">${icon(symbol)}</button>`;
const actions = (...buttons: string[]) =>
  `<div class="action-row">${buttons.join("")}</div>`;
const back = () => actions(action("back", "Wróć", "cross"));
const panel = (title: string, body: string) =>
  `<section class="panel"><h2>${title}</h2>${body}</section>`;
const characterNames: Record<Appearance, string> = {
  blue: "Brygadzista",
  gold: "Górniczka",
  mint: "Ogrodnik",
  violet: "Mechaniczka",
  red: "Ratownik",
};
export function screenHTML(o: Options): string {
  const { screen, hub, settings, state, level } = o;
  const pad = hub.lastDevice === "pad";
  switch (screen) {
    case "home":
      return `<div class="titleblock"><h1><img alt="Pixel Builders" src="./title.png"></h1></div>
 <nav class="homemenu">${btn("play", "Graj", "play", pad ? "A" : "ENTER")}${btn("settings", "Ustawienia", "gear")}${btn("manual", "Instrukcja", "brick")}</nav>`;
    case "manual":
      return manualHTML(o.manualPage, hub.bindings, o.levels, hub.lastDevice);
    case "join": {
      const paused = state.phase === "paused";
      const seats = ([0, 1] as const).slice(0, settings.crew).map((i) => {
        const padIndex = hub.assignments[i];
        const controlHint =
          padIndex === null
            ? [
                hub.bindings[i].left,
                hub.bindings[i].right,
                hub.bindings[i].action,
              ]
                .map(keyLabel)
                .join(" · ")
            : "Krzyżak · A";
        const look = settings.appearances[i];
        return `<button class="choice seat" data-id="appearance-${i}" aria-label="Gracz ${i + 1}, wygląd: ${characterNames[look]}">
          <img alt="" src="${workerPortrait(look)}">
          <span><b>Gracz ${i + 1}</b><strong>${characterNames[look]}</strong><small>${padIndex === null ? controlHint : "Pad " + (padIndex + 1) + " · " + controlHint}</small></span>
        </button>`;
      });
      return panel(
        paused ? "Ekipa" : "Zbierz ekipę",
        `
        <div class="seats ${settings.crew === 1 ? "solo" : ""}">${seats.join("")}</div>
        ${btn("crew", "Drugi gracz", "people", settings.crew === 2 ? "WŁ." : "WYŁ.")}
        ${btn("keys", "Zmień klawisze", "key")}
        <p class="notice" role="status">${o.notice}</p>
        ${
          paused
            ? actions(
                action("resume", "Wznów grę", "check"),
                action("interrupt", "Przerwij grę", "cross"),
              )
            : `<button class="choice level-picker" data-id="levels"><span>Poziom</span><strong>${o.levels[o.selectedLevelIndex].name}</strong>${icon("play")}</button>
             ${actions(action("start", "Rozpocznij budowę", "check"), action("back", "Wróć do menu", "cross"))}`
        }
      `,
      );
    }
    case "levels": {
      const rows = o.levels.map((entry, i) => {
        const medal = settings.medals[entry.id];
        const time =
          typeof medal === "number"
            ? `<span class="best-time"><span class="visually-hidden">Najlepszy czas </span>${formatDuration(medal)}</span>`
            : "";
        return `<button class="choice level-option" aria-pressed="${i === o.selectedLevelIndex}" data-id="level-${i}">
        <span class="level-number">${i + 1}</span><span>${entry.name}</span><span class="level-medals">${medal ? medalIcon() : ""}${time}</span>
      </button>`;
      });
      return panel(
        "Wybierz poziom",
        `
        <div class="level-options">${rows.join("")}</div>
        ${actions(action("select-level", "Zatwierdź poziom", "check"), action("back", "Anuluj wybór", "cross"))}
      `,
      );
    }
    case "settings":
      return panel(
        "Ustawienia",
        [
          btn(
            "mute",
            "Dźwięk",
            settings.muted ? "mute" : "sound",
            settings.muted ? "WYŁ." : "WŁ.",
          ),
          btn("music", "Muzyka", "music", settings.music ? "WŁ." : "WYŁ."),
          btn(
            "zone",
            "Martwa strefa analogu",
            "target",
            Math.round(hub.deadzone * 100) + "%",
          ),
          btn("keys", "Zmień klawisze", "key"),
          btn("fullscreen", "Pełny ekran", "expand"),
          btn("reset-settings", "Przywróć ustawienia domyślne", "reset"),
          btn("reset-medals", "Wyczyść medale", "medal"),
          back(),
        ].join(""),
      );
    case "reset-settings":
    case "reset-medals":
      return panel(
        screen === "reset-settings"
          ? "Przywrócić ustawienia domyślne?"
          : "Usunąć wszystkie medale?",
        `<p>${screen === "reset-settings" ? "Przywrócisz domyślne sterowanie, dźwięk, muzykę i ekipę. Zachowasz medale i czasy." : "Usuniesz medale i najlepsze czasy ze wszystkich pięciu plansz."}</p>${actions(action("confirm-reset", "Zatwierdź", "check"), action("cancel-reset", "Anuluj", "cross"))}`,
      );
    case "keys":
      return panel(
        "Przypisanie klawiszy",
        `<div class="keygrid">${([0, 1] as const).map((i) => `<div><h3>Gracz ${i + 1}</h3>${controls.map((k) => btn("bind-" + i + "-" + k, labels[k], k, keyLabel(hub.bindings[i][k]))).join("")}</div>`).join("")}</div><p id="keynotice" role="status">${o.notice || "Wybierz akcję i naciśnij nowy klawisz."}</p>${back()}`,
      );
    case "pause":
      return panel(
        "Czy chcesz przerwać grę?",
        actions(
          action("exit", "Tak, przerwij grę", "check"),
          action("back", "Nie, wróć do ekipy", "cross"),
        ),
      );
    case "result":
      return `<section class="panel">
        <div class="award">${medalIcon()}<div class="award-copy">
          <h2>Gratulacje!</h2><p>${level.name} · <span id="result-time">${formatDuration(state.ticks)}</span></p>
        </div></div>
        ${actions(action("home", "Wróć do menu głównego", "check"))}
      </section>`;
    case "play":
      return `<div id="hud"><strong class="name">${level.name}</strong>
        <div class="hud-metrics">
          <strong id="build-clock" role="timer" aria-label="Czas budowy">${formatDuration(state.ticks)}</strong>
          <div role="group" aria-label="Licznik cegieł"><strong id="progress">${state.filled.length} / ${level.blueprint.length}</strong></div>
        </div>
      </div><div class="visually-hidden"><span id="builder-1" role="img"></span><span id="builder-2" role="img"></span><span id="site-status" role="status"></span><span id="storm-status" role="status"></span></div>`;
  }
}
