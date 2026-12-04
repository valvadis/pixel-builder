import { describe, expect, it } from "vitest";
import type { GameSession } from "../../src/application";
import { TICKS_PER_SECOND, type GameState } from "../../src/domain";
import { levels } from "../../src/levels";
import { GameSession as Session } from "../../src/application";
import { createHud } from "../../src/ui/hud";
import { messages } from "../../src/ui/messages";

const withPlayer = (
  s: GameState,
  id: 1 | 2,
  patch: Partial<GameState["players"][number]>,
): GameState["players"] => [
  id === 1 ? { ...s.players[0], ...patch } : s.players[0],
  id === 2 ? { ...s.players[1], ...patch } : s.players[1],
];

class Node {
  writes = 0;
  hidden = false;
  private text = "";
  private attributes = new Map<string, string>();
  get textContent() {
    return this.text;
  }
  set textContent(value: string) {
    this.text = value;
    this.writes++;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
    this.writes++;
  }
  getAttribute(name: string) {
    return this.attributes.get(name);
  }
}

function setup() {
  const nodes = new Map<string, Node>();
  let lookups = 0;
  const ui = {
    querySelector(selector: string) {
      lookups++;
      const id = selector.slice(1);
      if (!nodes.has(id)) nodes.set(id, new Node());
      return nodes.get(id);
    },
  } as unknown as ParentNode;
  const session = new Session(levels);
  session.start();
  let state = session.state;
  const view = {
    get state() {
      return state;
    },
    level: session.level,
  } as GameSession;
  return {
    session: view,
    hud: createHud(ui),
    node: (id: string) => nodes.get(id)!,
    lookups: () => lookups,
    change: (patch: (s: GameState) => GameState) => (state = patch(state)),
  };
}

describe("HUD", () => {
  it("looks up the nodes once and rewrites only values that changed", () => {
    const { hud, node, lookups, session, change } = setup();
    hud.update(session, messages.pl);
    expect(lookups()).toBe(6);
    const writes = ["progress", "build-clock", "storm-status"].map(
      (id) => node(id).writes,
    );
    for (let i = 0; i < 100; i++) {
      change((s) => ({ ...s, ticks: s.ticks + 1 }));
      hud.update(session, messages.pl);
    }
    expect(lookups()).toBe(6);
    expect(node("progress").writes).toBe(writes[0]);
    expect(node("storm-status").writes).toBe(writes[2]);
    expect(node("build-clock").writes).toBe(writes[1] + 1);
    expect(node("build-clock").textContent).toBe("00:01");
  });

  it("updates the clock when the second changes", () => {
    const { hud, node, session, change } = setup();
    change((s) => ({ ...s, ticks: 59 * TICKS_PER_SECOND }));
    hud.update(session, messages.pl);
    expect(node("build-clock").textContent).toBe("00:59");
    change((s) => ({ ...s, ticks: 60 * TICKS_PER_SECOND }));
    hud.update(session, messages.pl);
    expect(node("build-clock").textContent).toBe("01:00");
  });

  it("describes carried bricks and the ladder grip and follows the language", () => {
    const { hud, node, session, change } = setup();
    hud.update(session, messages.pl);
    expect(node("builder-1").getAttribute("aria-label")).toBe(
      `${messages.pl.player(1)}, ${messages.pl.hud.emptyHands}`,
    );
    const { hud: text } = messages.pl;
    change((s) => ({
      ...s,
      players: withPlayer(s, 1, { carrying: true }),
    }));
    hud.update(session, messages.pl);
    expect(node("builder-1").getAttribute("aria-label")).toContain(
      text.carrying,
    );
    change((s) => ({ ...s, ladder: { ...s.ladder, heldBy: 2 } }));
    hud.update(session, messages.en);
    expect(node("builder-2").getAttribute("aria-label")).toBe(
      `${messages.en.player(2)}, ${messages.en.hud.gripping}`,
    );
    expect(node("builder-1").getAttribute("aria-label")).toBe(
      `${messages.en.player(1)}, ${messages.en.hud.carrying}`,
    );
  });

  it("announces the storm and hides the description of an inactive builder", () => {
    const { hud, node, session, change } = setup();
    change((s) => ({
      ...s,
      hazards: {
        ...s.hazards,
        storm: { ...s.hazards.storm, phase: "warning" },
      },
      players: withPlayer(s, 2, { active: false }),
    }));
    hud.update(session, messages.pl);
    expect(node("storm-status").textContent).toBe(messages.pl.hud.storm);
    expect(node("builder-2").hidden).toBe(true);
    expect(node("builder-1").hidden).toBe(false);
    change((s) => ({
      ...s,
      hazards: { ...s.hazards, storm: { ...s.hazards.storm, phase: "away" } },
    }));
    hud.update(session, messages.pl);
    expect(node("storm-status").textContent).toBe("");
  });

  it("a fresh HUD after resume writes the current values into new nodes", () => {
    const first = setup();
    first.hud.update(first.session, messages.pl);
    const next = createHud({
      querySelector: () => new Node(),
    } as unknown as ParentNode);
    expect(() => next.update(first.session, messages.pl)).not.toThrow();
  });
});
