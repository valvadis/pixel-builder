import type { CrewSize, GameState, LevelDefinition } from "../domain";
import { workerPortrait } from "../adapters/art";
import { controls, keyLabel, type InputHub } from "../adapters/input";
import type { Settings } from "../adapters/storage";
import { icon, type Icon } from "./icons";
import { medalIcon } from "./medals";
import { formatDuration } from "./duration";
import { manualHTML } from "./manual";
import { levelName, messages } from "./messages";
import title from "./title.png";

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
const action = (
  id: string,
  label: string,
  symbol: Icon,
  tone: "check" | "cross" = symbol === "cross" ? "cross" : "check",
) =>
  `<button class="panel-action ${tone}" data-id="${id}" title="${label}" aria-label="${label}">${icon(symbol)}</button>`;
const actions = (...buttons: string[]) =>
  `<div class="action-row">${buttons.join("")}</div>`;
const panel = (title: string, body: string) =>
  `<section class="panel"><h2>${title}</h2>${body}</section>`;
const timeColumn = (crew: CrewSize, label: string, ticks = 0) =>
  `<span class="level-time" data-crew="${crew}">${icon(crew === 1 ? "person" : "people")}
    <span class="visually-hidden">${label}</span> <span class="best-time">${formatDuration(ticks)}</span>
  </span>`;
export function screenHTML(o: Options): string {
  const { screen, hub, settings, state, level } = o;
  const { language } = settings;
  const text = messages[language];
  const back = () => actions(action("back", text.back, "cross"));
  const onOff = (enabled: boolean) => (enabled ? text.on : text.off);
  const labelKey = (code: string) => keyLabel(code, text.keys.names);
  const reset = screen === "reset-settings";
  const pad = hub.lastDevice === "pad";
  switch (screen) {
    case "home":
      return `<div class="titleblock"><h1><img alt="Pixel Builders" src="${title}"></h1></div>
 <nav class="homemenu">${btn("play", text.play, "play", pad ? "A" : "ENTER")}${btn("settings", text.settings, "gear")}${btn("manual", text.instructions, "brick")}</nav>`;
    case "manual":
      return manualHTML(o.manualPage, hub.bindings, o.levels, language);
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
                .map(labelKey)
                .join(" · ")
            : text.crew.padControls;
        const look = settings.appearances[i];
        return `<button class="choice seat" data-id="appearance-${i}" aria-label="${text.player(i + 1)}, ${text.crew.appearance}: ${text.crew.appearances[look]}">
          <img alt="" src="${workerPortrait(look)}">
          <span><b>${text.player(i + 1)}</b><strong>${text.crew.appearances[look]}</strong><small>${padIndex === null ? controlHint : text.crew.pad + " " + (padIndex + 1) + " · " + controlHint}</small></span>
        </button>`;
      });
      return panel(
        paused ? text.crew.title : text.crew.lobby,
        `
        <div class="seats ${settings.crew === 1 ? "solo" : ""}">${seats.join("")}</div>
        ${btn("crew", text.crew.second, "people", onOff(settings.crew === 2))}
        ${btn("keys", text.options.keys, "key")}
        <p class="notice" role="status">${o.notice}</p>
        ${
          paused
            ? actions(
                action("resume", text.crew.resume, "play", "check"),
                action("interrupt", text.crew.quit, "exit", "cross"),
              )
            : `<button class="choice level-picker" data-id="levels"><span>${text.levels.label}</span><strong>${levelName(o.levels[o.selectedLevelIndex], language)}</strong>${icon("play")}</button>
             ${actions(action("start", text.crew.start, "check"), action("back", text.crew.back, "cross"))}`
        }
      `,
      );
    }
    case "levels": {
      const rows = o.levels.map((entry, i) => {
        const medal = settings.medals[entry.id];
        return `<button class="choice level-option" data-id="level-${i}">
        <span class="level-number">${i + 1}</span><span>${levelName(entry, language)}</span>
        <span class="level-medal">${medal ? medalIcon(text.levels.medal) : ""}</span>
        ${timeColumn(1, text.levels.soloTime, medal?.[1])}
        ${timeColumn(2, text.levels.duoTime, medal?.[2])}
      </button>`;
      });
      return panel(
        text.levels.select,
        `
        <div class="level-options">${rows.join("")}</div>
        ${back()}
      `,
      );
    }
    case "settings":
      return panel(
        text.settings,
        [
          btn(
            "mute",
            text.options.sound,
            settings.muted ? "mute" : "sound",
            onOff(!settings.muted),
          ),
          btn("music", text.options.music, "music", onOff(settings.music)),
          btn(
            "zone",
            text.options.deadzone,
            "target",
            Math.round(hub.deadzone * 100) + "%",
          ),
          btn("keys", text.options.keys, "key"),
          btn("fullscreen", text.options.fullscreen, "expand"),
          btn("language", text.options.language, "language", text.languageName),
          btn("reset-settings", text.options.reset, "reset"),
          btn("reset-medals", text.options.wipe, "medal"),
          back(),
        ].join(""),
      );
    case "reset-settings":
    case "reset-medals":
      return panel(
        reset ? text.options.resetTitle : text.options.wipeTitle,
        `<p>${reset ? text.options.resetInfo : text.options.wipeInfo}</p>${actions(action("confirm-reset", text.confirm, "check"), action("cancel-reset", text.cancel, "cross"))}`,
      );
    case "keys":
      return panel(
        text.keys.title,
        `<div class="keygrid">${([0, 1] as const).map((i) => `<div><h3>${text.player(i + 1)}</h3>${controls.map((k) => btn("bind-" + i + "-" + k, text.keys.controls[k], k, labelKey(hub.bindings[i][k]))).join("")}</div>`).join("")}</div><p id="keynotice" role="status">${o.notice || text.keys.prompt}</p>${back()}`,
      );
    case "pause":
      return panel(
        text.exit.question,
        actions(
          action("exit", text.exit.yes, "check"),
          action("back", text.exit.no, "cross"),
        ),
      );
    case "result":
      return `<section class="panel">
        <div class="award">${medalIcon(text.levels.medal)}<div class="award-copy">
          <h2>${text.congratulations}</h2><p>${levelName(level, language)} · <span id="result-time">${formatDuration(state.ticks)}</span></p>
        </div></div>
        ${actions(action("home", text.home, "check"))}
      </section>`;
    case "play":
      return `<div id="hud"><strong class="name">${levelName(level, language)}</strong>
        <div class="hud-metrics">
          <strong id="build-clock" role="timer" aria-label="${text.hud.clock}">${formatDuration(state.ticks)}</strong>
          <div role="group" aria-label="${text.hud.bricks}"><strong id="progress">${state.filled.length} / ${level.blueprint.length}</strong></div>
        </div>
      </div><div class="visually-hidden"><span id="builder-1" role="img"></span><span id="builder-2" role="img"></span><span id="site-status" role="status"></span><span id="storm-status" role="status"></span></div>`;
  }
}
