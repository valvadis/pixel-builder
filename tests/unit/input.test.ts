import { describe, expect, it } from "vitest";
import {
  InputHub,
  assignKey,
  defaultBindings,
  keyLabel,
  validBindings,
} from "../../src/adapters/input";
import { TestPad } from "../helpers/pads";

function rig() {
  const pad = new TestPad(3);
  const hub = new InputHub(() => [null, pad]);
  pad.hold(2);
  hub.poll(0, "join");
  pad.hold();
  hub.poll(0, "join");
  return { hub, pad };
}

describe("standardowy pad", () => {
  it.each([
    [0.25, 0],
    [-0.25, 0],
    [0.25001, 1],
    [-0.25001, -1],
    [0, 0],
    [1, 1],
    [-1, -1],
  ])("oś %s daje kierunek %s", (raw, expected) => {
    const { hub, pad } = rig();
    pad.axes = [raw, raw];
    expect(hub.poll(0, "playing").commands[0]).toEqual({
      x: expected,
      y: expected,
      action: false,
      actionHeld: false,
    });
  });
  it("zmienia martwą strefę, sumuje D-pad i analog; przeciwne kierunki znoszą się", () => {
    const { hub, pad } = rig();
    hub.deadzone = 0.5;
    pad.axes = [0.4, -1];
    pad.hold(13, 14);
    expect(hub.poll(0, "playing").commands[0]).toEqual({
      x: -1,
      y: 0,
      action: false,
      actionHeld: false,
    });
    pad.hold(12, 13, 14, 15);
    expect(hub.poll(0, "playing").commands[0]).toEqual({
      x: 0,
      y: 0,
      action: false,
      actionHeld: false,
    });
  });
  it("wyzwala A, B i Start raz na wciśnięcie; przytrzymanie po pauzie nie wywołuje montażu", () => {
    const { hub, pad } = rig();
    pad.hold(0, 1, 9, 15);
    expect(hub.poll(0, "playing")).toMatchObject({
      pause: true,
      commands: [{ action: true, x: 1 }, { action: false }],
    });
    hub.clear();
    expect(hub.poll(16, "paused")).toMatchObject({
      confirm: false,
      back: false,
      pause: false,
      nav: null,
    });
    expect(hub.poll(32, "playing").commands[0]).toEqual({
      action: false,
      actionHeld: false,
      x: 0,
      y: 0,
    });
    pad.hold();
    hub.poll(48, "paused");
    pad.hold(0, 1, 9);
    expect(hub.poll(64, "paused")).toMatchObject({
      confirm: true,
      back: true,
      pause: true,
    });
    expect(hub.poll(80, "paused")).toMatchObject({
      confirm: false,
      back: false,
      pause: false,
    });
  });
  it("powtarza nawigację po początkowym opóźnieniu, a zmianę kierunku od razu", () => {
    const { hub, pad } = rig();
    pad.hold(13);
    const nav = (t: number) => hub.poll(t, "menu").nav;
    expect([nav(0), nav(379), nav(380), nav(509), nav(510)]).toEqual([
      "down",
      null,
      "down",
      null,
      "down",
    ]);
    pad.hold(12);
    expect(nav(511)).toBe("up");
    pad.hold(12, 13);
    expect(nav(512)).toBeNull();
    pad.hold(12);
    expect(nav(513)).toBe("up");
  });
  it("trzyma wspólną akcję na A i klawiszu, wznawia po puszczeniu i zachowuje B do menu", () => {
    const { hub, pad } = rig();
    pad.hold(0, 15);
    hub.keyDown("KeyF");
    for (const tick of [0, 1, 2]) {
      const { commands, back, pause } = hub.poll(tick, "playing");
      expect(commands).toEqual([
        { x: 1, y: 0, action: tick === 0, actionHeld: true },
        { x: 0, y: 0, action: tick === 0, actionHeld: true },
      ]);
      expect(back || pause).toBe(false);
    }
    hub.clear();
    expect(hub.poll(3, "paused").confirm).toBe(false);
    expect(hub.poll(4, "playing").commands.map((c) => c.actionHeld)).toEqual([
      false,
      false,
    ]);
    pad.hold();
    hub.keyUp("KeyF");
    hub.poll(5, "playing");
    pad.hold(1);
    expect(hub.poll(6, "playing")).toMatchObject({
      back: false,
      commands: [
        { action: false, actionHeld: false },
        { action: false, actionHeld: false },
      ],
    });
    pad.hold();
    hub.poll(7, "menu");
    pad.hold(1);
    expect(hub.poll(8, "menu").back).toBe(true);
    expect(hub.poll(9, "menu").back).toBe(false);
  });
  it("nakładające się naciśnięcia z dwóch urządzeń tego samego gracza tworzą jeden gest", () => {
    const { hub, pad } = rig();
    const read = () => {
      const [input] = hub.poll(0, "playing").commands;
      return [input.action, input.actionHeld];
    };
    pad.hold(0);
    expect(read()).toEqual([true, true]);
    hub.keyDown("Enter");
    expect(read()).toEqual([false, true]);
    pad.hold();
    expect(read()).toEqual([false, true]);
    pad.hold(0);
    expect(read()).toEqual([false, true]);
    hub.keyUp("Enter");
    pad.hold();
    expect(read()).toEqual([false, false]);
    hub.keyDown("Enter");
    pad.hold(0);
    expect(read()).toEqual([true, true]);
  });
  it("oddziela dołączenie od potwierdzenia, obsługuje podpowiedzi i nietypowe urządzenia", () => {
    const pad = new TestPad(1);
    const hub = new InputHub(() => [pad]);
    pad.hold(0);
    expect(hub.poll(0, "join")).toMatchObject({ joined: [0], confirm: false });
    expect(hub.poll(16, "join")).toMatchObject({ joined: [], confirm: false });
    expect(hub.lastDevice).toBe("pad");
    pad.mapping = "";
    expect(hub.poll(32, "playing")).toMatchObject({
      disconnected: [0],
      nonstandard: true,
    });
    hub.keyDown("Enter");
    expect(hub.lastDevice).toBe("keyboard");
    expect(new InputHub(() => null).poll(0, "join").unavailable).toBe(true);
  });
});

describe("klawiatura", () => {
  it("łączy jednoczesne ruchy, kasuje przeciwne kierunki i zapamiętuje szybkie naciśnięcie akcji", () => {
    const hub = new InputHub(() => []);
    ["KeyA", "KeyD", "KeyF", "ArrowLeft"].forEach((code) => hub.keyDown(code));
    hub.keyUp("KeyF");
    expect(hub.poll(0, "playing").commands).toEqual([
      { x: -1, y: 0, action: false, actionHeld: false },
      { x: 0, y: 0, action: true, actionHeld: false },
    ]);
    hub.keyUp("KeyA");
    hub.keyDown("KeyF", true);
    expect(hub.poll(1, "playing").commands[1]).toEqual({
      x: 1,
      y: 0,
      action: false,
      actionHeld: false,
    });
    hub.clear();
    expect(hub.poll(2, "playing").commands).toEqual([
      { x: 0, y: 0, action: false, actionHeld: false },
      { x: 0, y: 0, action: false, actionHeld: false },
    ]);
  });
  it("dwa szybkie naciśnięcia strzałki w kolejnych klatkach przesuwają fokus dwa razy", () => {
    const hub = new InputHub(() => []);
    hub.keyDown("ArrowDown");
    expect(hub.poll(0, "menu").nav).toBe("down");
    hub.keyUp("ArrowDown");
    hub.keyDown("ArrowDown");
    hub.keyUp("ArrowDown");
    expect(hub.poll(16, "menu").nav).toBe("down");
    expect(hub.poll(32, "menu").nav).toBeNull();
  });
  it("Enter uruchamia menu i wymaga zwolnienia do akcji", () => {
    const hub = new InputHub(() => []);
    hub.keyDown("Enter");
    expect(hub.poll(0, "menu")).toMatchObject({
      confirm: true,
      commands: [{ action: false }, { action: false }],
    });
    hub.clear();
    hub.keyDown("Enter", true);
    expect(hub.poll(1, "playing").commands[0].actionHeld).toBe(false);
    hub.keyUp("Enter");
    hub.keyDown("Enter");
    expect(hub.poll(2, "playing")).toMatchObject({
      confirm: false,
      commands: [{ action: true, actionHeld: true }, { action: false }],
    });
  });
  it("weryfikuje przydziały obu graczy, rezerwuje klawisze przeglądarki", () => {
    const bindings = defaultBindings();
    expect(validBindings(bindings)).toBe(true);
    expect(assignKey(bindings, 0, "action", "KeyF")).toBeTruthy();
    expect(assignKey(bindings, 0, "action", "KeyD")).toBeTruthy();
    expect(assignKey(bindings, 0, "action", "Escape")).toBeTruthy();
    expect(assignKey(bindings, 0, "action", "F11")).toBeTruthy();
    expect(assignKey(bindings, 0, "action", "Enter")).toBeNull();
    expect(assignKey(bindings, 0, "action", "KeyQ")).toBeNull();
    expect(bindings[0].action).toBe("KeyQ");
    expect(keyLabel("KeyQ")).toBe("Q");
    expect(keyLabel("ArrowLeft")).toBe("←");
    expect(validBindings([bindings[0], bindings[0]])).toBe(false);
    expect(validBindings([{}, null])).toBe(false);
    expect(validBindings(null)).toBe(false);
  });
  it("przywraca domyślne mapy obu graczy i kasuje poprzednie zbocze", () => {
    const hub = new InputHub(() => []);
    const bindings = hub.bindings;
    assignKey(bindings, 0, "action", "KeyQ");
    hub.keyDown("KeyQ");
    hub.restoreBindings(defaultBindings());
    expect(bindings).toBe(hub.bindings);
    expect(bindings).toEqual(defaultBindings());
    hub.keyUp("KeyQ");
    hub.keyDown("KeyQ");
    expect(hub.poll(0, "playing").commands[0].action).toBe(false);
    hub.keyDown("Enter");
    expect(hub.poll(1, "playing").commands[0]).toMatchObject({
      action: true,
      actionHeld: true,
    });
  });
  it("B na padzie anuluje przypisywanie klawisza i przywraca nawigację bez klawiatury", () => {
    const { hub, pad } = rig();
    let result: string | null = null;
    hub.capture(1, "action", (reason) => {
      result = reason;
    });
    pad.hold(1);
    expect(hub.poll(0, "menu").back).toBe(false);
    expect(hub.capturing).toBe(false);
    expect(result).toBe("Zmiana anulowana.");
    pad.hold();
    hub.poll(1, "menu");
    pad.hold(1);
    expect(hub.poll(2, "menu").back).toBe(true);
  });
  it("przechwytuje nowy klawisz lub Escape bez przeniesienia ich na rozgrywkę", () => {
    const hub = new InputHub(() => []);
    const results: (string | null)[] = [];
    hub.capture(1, "action", (reason) => results.push(reason));
    hub.keyDown("KeyK");
    expect(hub.poll(0, "playing").commands[1].action).toBe(false);
    expect(hub.bindings[1].action).toBe("KeyK");
    hub.capture(1, "action", (reason) => results.push(reason));
    hub.keyDown("Escape");
    expect(hub.poll(1, "menu").back).toBe(false);
    expect(results).toEqual([null, "Zmiana anulowana."]);
  });
});
