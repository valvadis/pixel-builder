import type { GameSession } from "../application";
import {
  attachBrowserInput,
  type InputHub,
  type Seat,
  controls,
  type Control,
} from "../adapters/input";
import {
  defaultSettings,
  type PreferencesStore,
  type Settings,
} from "../adapters/storage";
import type { FrameView } from "../scenes";
import { APPEARANCES, BOARD } from "../config";
import { screenHTML, type Screen } from "./screen";
import { MANUAL_PAGE_COUNT } from "./manual";
import { createHud, type Hud } from "./hud";
import { messages, type Messages } from "./messages";

type PadNotice = "padUnavailable" | "padNonstandard";

export function createInterface(
  session: GameSession,
  hub: InputHub,
  store: PreferencesStore,
  settings: Settings,
) {
  const el = (id: string) => document.getElementById(id)!;
  const stage = el("stage"),
    ui = el("interface"),
    toast = el("toast");
  stage.addEventListener("pointerdown", (event) => event.preventDefault());
  let screen: Screen = "home",
    notice = "";
  let padNotice: PadNotice | undefined;
  let pausedFor: "reconnected" | Seat | undefined;
  let keysFrom: "settings" | "join" = "settings";
  let renderDevice = hub.lastDevice;
  let lastToast = 0;
  let selectedLevelIndex = 0;
  let manualPage = 0;
  let hud: Hud | undefined;
  function resize() {
    const portWidth = window.innerWidth,
      portHeight = window.innerHeight;
    const expanded = !!document.fullscreenElement;
    const available = Math.min(
      (portWidth - (expanded ? 0 : 24)) / BOARD.width,
      (portHeight - (expanded ? 0 : 80)) / BOARD.height,
    );
    const scale =
      available >= 1 ? Math.floor(available) : Math.max(0.1, available);
    document.documentElement.style.setProperty(
      "--board-width",
      BOARD.width * scale + "px",
    );
  }
  window.addEventListener("resize", resize);
  document.addEventListener("fullscreenchange", resize);
  resize();
  function flash(text: string) {
    toast.textContent = text;
    lastToast = performance.now();
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await el("cabinet").requestFullscreen();
    } catch {
      flash(messages[settings.language].options.fullscreenHint);
    }
  }
  function buttons() {
    return Array.from(
      ui.querySelectorAll<HTMLButtonElement>("button[data-id]:not(:disabled)"),
    );
  }
  function defaultButton(options: HTMLButtonElement[]) {
    return screen === "pause"
      ? options.find((button) => button.dataset.id === "back")
      : options[0];
  }
  function crewNotice({ crew }: Messages) {
    if (typeof pausedFor === "number") return crew.padLost(pausedFor + 1);
    if (pausedFor === "reconnected") return crew.padJoined;
    return padNotice ? crew[padNotice] : "";
  }
  function draw(focus?: string) {
    const { language } = settings;
    const text = messages[language];
    document.documentElement.lang = language;
    document.title = text.pageTitle;
    renderDevice = hub.lastDevice;
    stage.dataset.screen = screen;
    const previous =
      focus ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement.dataset.id
        : undefined);
    ui.innerHTML = screenHTML({
      screen,
      hub,
      settings,
      state: session.state,
      level: session.level,
      levels: session.levels,
      selectedLevelIndex,
      manualPage,
      notice: screen === "join" ? crewNotice(text) : notice,
    });
    if (screen === "levels" || screen === "settings" || screen === "keys") {
      const hint = document.createElement("div");
      hint.className = "navhint";
      hint.textContent =
        hub.lastDevice === "pad" ? text.padNav : text.keyboardNav;
      ui.append(hint);
    }
    const options = buttons();
    (
      options.find((b) => b.dataset.id === previous) ?? defaultButton(options)
    )?.focus({
      preventScroll: true,
    });
    hud = screen === "play" ? createHud(ui) : undefined;
    hud?.update(session, text);
  }
  function go(next: Screen, message = "", focus?: string) {
    screen = next;
    notice = message;
    hub.clear();
    toast.textContent = "";
    draw(focus);
  }
  function turnPage(direction: -1 | 1) {
    const next = manualPage + direction;
    if (next < 0 || next >= MANUAL_PAGE_COUNT) return;
    manualPage = next;
    draw(direction === 1 ? "manual-next" : "manual-prev");
  }
  function pause(disconnectedSeat?: Seat) {
    if (screen === "play") {
      session.pause();
      pausedFor = disconnectedSeat;
      go("join", "", "resume");
    }
  }
  function resume() {
    pausedFor = undefined;
    session.resume();
    go("play");
  }
  function back() {
    if (screen === "reset-settings" || screen === "reset-medals")
      go("settings", "", screen);
    else if (screen === "keys") go(keysFrom, "", "keys");
    else if (screen === "settings") go("home");
    else if (screen === "manual") go("home", "", "manual");
    else if (screen === "levels") go("join", "", "levels");
    else if (screen === "pause") go("join", "", "interrupt");
    else if (screen === "join") {
      if (session.state.phase === "paused") resume();
      else go("home");
    }
  }
  function activate(id: string) {
    if (id === "play") {
      selectedLevelIndex = 0;
      go("join", "", "start");
    } else if (id === "levels") {
      go("levels", "", "level-" + selectedLevelIndex);
    } else if (id.startsWith("level-")) {
      const index = session.levels.findIndex((_, i) => id === "level-" + i);
      if (index >= 0) {
        selectedLevelIndex = index;
        go("join", "", "start");
      }
    } else if (id === "manual") {
      manualPage = 0;
      go("manual");
    } else if (id === "manual-prev" || id === "manual-next") {
      turnPage(id === "manual-next" ? 1 : -1);
    } else if (id === "settings") go("settings");
    else if (id === "keys") {
      keysFrom = screen === "join" ? "join" : "settings";
      go("keys");
    } else if (id === "crew") {
      settings.crew = settings.crew === 1 ? 2 : 1;
      const [first, second] = settings.appearances;
      if (settings.crew === 2 && first === second) {
        const available = APPEARANCES.find((look) => look !== first)!;
        settings.appearances = [first, available];
      }
      session.setCrew(settings.crew);
      if (settings.crew === 1 && pausedFor === 1) pausedFor = undefined;
      store.save(settings);
      draw(id);
    } else if (id === "appearance-0" || id === "appearance-1") {
      const seat = id === "appearance-0" ? 0 : 1;
      const options = APPEARANCES.filter(
        (look) =>
          settings.crew === 1 || look !== settings.appearances[1 - seat],
      );
      const next =
        options[
          (options.indexOf(settings.appearances[seat]) + 1) % options.length
        ];
      settings.appearances =
        seat === 0
          ? [next, settings.appearances[1]]
          : [settings.appearances[0], next];
      store.save(settings);
      draw(id);
    } else if (id === "start") {
      session.start(selectedLevelIndex, settings.crew);
      go("play");
    } else if (id === "resume") resume();
    else if (id === "interrupt") go("pause", "", "back");
    else if (id === "back" || id === "cancel-reset") back();
    else if (id === "reset-settings" || id === "reset-medals") {
      go(id, "", "cancel-reset");
    } else if (
      id === "confirm-reset" &&
      (screen === "reset-settings" || screen === "reset-medals")
    ) {
      if (screen === "reset-medals") store.clearMedals(settings);
      else {
        const defaults = defaultSettings();
        hub.restoreBindings(defaults.bindings);
        hub.deadzone = defaults.deadzone;
        Object.assign(settings, defaults, {
          bindings: hub.bindings,
          language: settings.language,
          medals: settings.medals,
        });
        store.save(settings);
      }
      go("settings", "", screen);
    } else if (id === "exit" || id === "home") {
      pausedFor = undefined;
      session.menu();
      go("home", "", "play");
    } else if (id === "mute" || id === "music") {
      if (id === "mute") settings.muted = !settings.muted;
      else settings.music = !settings.music;
      store.save(settings);
      draw(id);
    } else if (id === "zone") {
      const zones = [0.1, 0.2, 0.25, 0.3, 0.4, 0.5];
      hub.deadzone = settings.deadzone =
        zones[(zones.indexOf(hub.deadzone) + 1) % zones.length];
      store.save(settings);
      draw(id);
    } else if (id === "language") {
      settings.language = settings.language === "pl" ? "en" : "pl";
      store.save(settings);
      toast.textContent = "";
      draw(id);
    } else if (id === "fullscreen") void fullscreen();
    else if (id.startsWith("bind-")) {
      const [, seat, control] = id.split("-");
      if (!controls.includes(control as Control)) return;
      const text = messages[settings.language].keys;
      el("keynotice").textContent = text.listening;
      hub.capture(seat === "0" ? 0 : 1, control as Control, (error) => {
        notice = text[error ?? "saved"];
        store.save(settings);
        draw(id);
      });
    }
  }
  const bindInput = () =>
    attachBrowserInput(
      hub,
      () => screen === "play",
      () => pause(),
    );

  draw();
  const frame = (delta: number): FrameView => {
    const context =
      screen === "play"
        ? "playing"
        : screen === "join"
          ? session.state.phase === "paused"
            ? "paused"
            : "join"
          : "menu";
    const now = performance.now(),
      input = hub.poll(now, context, settings.crew);
    if (toast.textContent && now - lastToast > 6000) toast.textContent = "";
    const status = input.unavailable
      ? "padUnavailable"
      : input.nonstandard
        ? "padNonstandard"
        : undefined;
    if (
      status !== padNotice ||
      input.joined.length ||
      renderDevice !== hub.lastDevice
    ) {
      padNotice = status;
      if (typeof pausedFor === "number" && input.joined.includes(pausedFor))
        pausedFor = "reconnected";
      if (
        screen === "join" ||
        (screen !== "play" && renderDevice !== hub.lastDevice && !hub.capturing)
      )
        draw();
    }
    let events: FrameView["events"] = [];
    const disconnected = input.disconnected.find(
      (seat) => seat < settings.crew,
    );
    if (disconnected !== undefined) {
      if (screen === "play") pause(disconnected);
      else {
        if (session.state.phase === "paused") pausedFor = disconnected;
        if (screen === "join") draw();
      }
    } else if (screen === "play") {
      if (input.pause) pause();
      else {
        events = session.advance(delta, input.commands);
        if (session.state.phase === "levelComplete") {
          store.award(
            settings,
            session.level.id,
            session.timedCrew,
            session.state.ticks,
          );
          go("result", "", "home");
        } else hud?.update(session, messages[settings.language]);
      }
    } else if (!hub.capturing) {
      if (input.back) back();
      else if (session.state.phase === "paused" && input.pause) back();
      else if (
        screen === "manual" &&
        (input.nav === "left" || input.nav === "right")
      ) {
        turnPage(input.nav === "right" ? 1 : -1);
      } else if (input.nav) {
        const items = buttons(),
          idx = items.indexOf(document.activeElement as HTMLButtonElement);
        const offset = input.nav === "down" || input.nav === "right" ? 1 : -1;
        items[(idx + offset + items.length) % items.length]?.focus({
          preventScroll: true,
        });
      } else if (input.confirm) {
        const options = buttons();
        const current =
          options.find((b) => b === document.activeElement) ??
          defaultButton(options);
        if (current?.dataset.id) activate(current.dataset.id);
      }
    }
    const background =
      screen === "result" && session.state.phase === "levelComplete"
        ? "results"
        : session.state.phase === "menu"
          ? "menu"
          : "game";
    return {
      screen: background,
      state: session.state,
      level: session.level,
      events,
      muted: settings.muted,
      music: settings.music,
      appearances: settings.appearances,
    };
  };
  return { frame, bindInput };
}
