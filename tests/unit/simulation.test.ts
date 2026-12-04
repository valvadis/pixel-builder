import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/application";
import {
  spawnPlayer,
  IDLE,
  NEUTRAL,
  atPlanStation,
  PLAN_PREVIEW_TICKS,
  planStation,
  buildProgress,
  closestSlot,
  isAvailable,
  isBuildComplete,
  nearestRecoverable,
  move,
  playTick,
  BOARDING_MARGIN,
} from "../../src/domain";
import type {
  BuildSlot,
  Commands,
  GameState,
  LevelDefinition,
  PlayerState,
} from "../../src/domain";

const ground = { left: 8, right: 312, y: 208 };
const level: LevelDefinition = {
  id: "test",
  name: "Plac",
  ground,
  platforms: [{ left: 100, right: 180, y: 184 }],
  ladder: { x: 112, minX: 112, maxX: 176, top: 184, bottom: 208 },
  stores: [
    { x: 32, y: 200 },
    { x: 288, y: 200 },
  ],
  spawns: [
    { x: 32, y: 208 },
    { x: 288, y: 208 },
  ],
  slots: [{ id: "one", x: 160, y: 200, floorY: 208, supportId: null }],
  blueprint: ["one"],
  holes: [],
  evacuation: { left: 140, right: 160, y: 184 },
};
const press = { ...IDLE, action: true };
const left = { ...IDLE, x: -1 as const };
const right = { ...IDLE, x: 1 as const };
const up = { ...IDLE, y: -1 as const };
const down = { ...IDLE, y: 1 as const };
const session = () => {
  const s = new GameSession([level]);
  s.start();
  return s;
};
const player = (x: number, y = 208, carrying = false): PlayerState => ({
  ...spawnPlayer(1, { x, y }),
  carrying,
});
function step(
  p: PlayerState,
  mate: PlayerState,
  commands: Commands,
  slots: readonly BuildSlot[] = level.slots,
  filled: readonly string[] = [],
) {
  return playTick(
    { ...session().state, players: [p, { ...mate, id: 2 }], filled },
    commands,
    { ...level, slots, blueprint: slots.map((s) => s.id) },
  );
}

describe("fizyka stałego kroku", () => {
  it("respects world and platform boundaries; gravity lands cleanly", () => {
    expect(move(player(8), left, level)).toMatchObject({
      x: 8,
      y: 208,
      facing: -1,
    });
    expect(move(player(312), right, level)).toMatchObject({ x: 312, y: 208 });
    expect(move(player(160, 184), left, level)).toMatchObject({
      x: 158,
      y: 184,
    });
    let falling = move(player(180, 184), right, level);
    expect(falling.y).toBe(187);
    for (let i = 0; i < 8; i++) falling = move(falling, IDLE, level);
    expect(falling.y).toBe(208);
  });
  it("climbs, rests, descends and stops at both ends; cannot climb in air", () => {
    expect(move(player(120), up, level).y).toBe(208);
    expect(move(player(116), up, level)).toMatchObject({ x: 112, y: 206 });
    expect(move(player(112, 196), IDLE, level).y).toBe(196);
    expect(move(player(112, 185), up, level).y).toBe(184);
    expect(move(player(112, 184), up, level).y).toBe(184);
    expect(move(player(112, 207), down, level).y).toBe(208);
    expect(move(player(112), down, level).y).toBe(208);
  });
  it("allows players to pass through each other independently", () => {
    const r = step(player(30), player(32), [right, left]);
    expect(r.state.players.map((p) => p.x)).toEqual([32, 30]);
  });
});

describe("single-brick interaction", () => {
  it("takes at reach 16 and ignores a store 17 pixels away", () => {
    const r = step(player(48), player(271), [press, press]);
    expect(r.state.players.map((p) => p.carrying)).toEqual([true, false]);
    expect(r.events).toEqual([{ type: "pickup", player: 1 }]);
  });
  it("returns a carried brick at store, or keeps it away from teammates and stores", () => {
    const r = step(player(32, 208, true), player(100, 208, true), [
      press,
      press,
    ]);
    expect(r.state.players.map((p) => p.carrying)).toEqual([false, true]);
    expect(r.events).toEqual([{ type: "return", player: 1 }]);
  });
  it("passes at 16 before returning, recipient need not act; simultaneous receiver action does not pass back", () => {
    for (const input of [IDLE, press]) {
      const r = step(player(32, 208, true), player(48), [press, input]);
      expect(r.state.players.map((p) => p.carrying)).toEqual([false, true]);
      expect(r.events).toEqual([{ type: "pass", player: 1 }]);
    }
    const r = step(player(80, 208, true), player(97), [press, IDLE]);
    expect(r.events).toEqual([]);
  });
  it("mounts before passing or returning, honoring exact reach", () => {
    const slots = [{ id: "one", x: 48, y: 200, floorY: 208, supportId: null }];
    const r = step(player(32, 208, true), player(32), [press, IDLE], slots);
    expect(r.events.map((e) => e.type)).toEqual(["build", "ready"]);
    expect(r.state.players.map((p) => p.carrying)).toEqual([false, false]);
    expect(
      step(player(65, 208, true), player(110), [press, IDLE], slots).events,
    ).toEqual([]);
  });
  it("selects by proximity then stable ID and respects lower-row support", () => {
    const slots = [
      { id: "top", x: 160, y: 192, floorY: 208, supportId: "left" },
      { id: "right", x: 176, y: 200, floorY: 208, supportId: null },
      { id: "left", x: 160, y: 200, floorY: 208, supportId: null },
    ];
    expect(
      step(player(168, 208, true), player(250), [press, IDLE], slots).state
        .filled,
    ).toEqual(["left"]);
    expect(
      step(player(175, 208, true), player(250), [press, IDLE], slots).state
        .filled,
    ).toEqual(["right"]);
    const upper = step(
      player(160, 208, true),
      player(250),
      [press, IDLE],
      slots,
      ["left"],
    );
    expect(upper.state.filled).toEqual(["left", "top"]);
  });
  it("mounts both rows from their own deck and never builds across floors or mid-climb", () => {
    const lower = { id: "lower", x: 112, y: 204, floorY: 208, supportId: null };
    const upper = { ...lower, id: "upper", y: 196, supportId: "lower" };
    const nextDeck = { ...lower, id: "deck", y: 188, floorY: 192 };
    const site = {
      ...level,
      platforms: [{ left: 100, right: 180, y: 192 }],
      slots: [upper, nextDeck, lower],
      blueprint: [lower.id, upper.id, nextDeck.id],
    };
    expect(isAvailable(upper, new Set())).toBe(false);
    expect(isAvailable(nextDeck, new Set())).toBe(true);
    expect(closestSlot(player(112), site, [])?.id).toBe("lower");
    expect(closestSlot(player(112), site, ["lower"])?.id).toBe("upper");
    expect(closestSlot(player(112), site, ["lower", "upper"])).toBeUndefined();
    expect(closestSlot(player(112, 192), site, [])?.id).toBe("deck");
    expect(
      closestSlot(player(112, 192), site, ["deck", "lower"]),
    ).toBeUndefined();
    expect(closestSlot(player(112, 200), site, [])).toBeUndefined();
    expect(
      closestSlot(
        player(184, 192),
        { ...site, slots: [{ ...nextDeck, x: 176 }] },
        [],
      ),
    ).toBeUndefined();
  });

  it("locks departure until the outline matches exactly", () => {
    const desired = { ...level.slots[0], x: 128 };
    const spare = { ...desired, id: "free", x: 160 };
    const site = { ...level, slots: [desired, spare] };
    const start = {
      ...session().state,
      players: [
        player(160, 208, true),
        { ...player(128, 208, true), id: 2 },
      ] as const,
    };
    const wrong = playTick(start, [press, IDLE], site);
    expect(wrong.state.filled).toEqual(["free"]);
    expect(wrong.events.map((e) => e.type)).toEqual(["build"]);
    expect(buildProgress(site, wrong.state.filled)).toBe(0);
    expect(isBuildComplete(site, wrong.state.filled)).toBe(false);
    const both = playTick(wrong.state, [IDLE, press], site);
    expect(both.events.map((e) => e.type)).toEqual(["build"]);
    expect(both.state.filled).toEqual(["free", "one"]);
    expect(buildProgress(site, both.state.filled)).toBe(1);
    expect(isBuildComplete(site, both.state.filled)).toBe(false);
    expect(closestSlot(player(128), site, both.state.filled)).toBeUndefined();
    const corrected = playTick(both.state, [press, IDLE], site);
    expect(corrected.events).toEqual([
      { type: "recover", player: 1, slot: "free" },
      { type: "ready" },
    ]);
    expect(corrected.state.players[0].carrying).toBe(true);
    expect(corrected.state.filled).toEqual(["one"]);
    expect(isBuildComplete(site, corrected.state.filled)).toBe(true);
    const extraPress = playTick(corrected.state, [press, IDLE], site);
    expect(extraPress.events).toEqual([]);
    expect(extraPress.state.filled).toEqual(["one"]);
    expect(
      nearestRecoverable(player(128), site, corrected.state.filled),
    ).toEqual(desired);
    const removed = playTick(corrected.state, [IDLE, press], site);
    expect(removed.events).toEqual([
      { type: "recover", player: 2, slot: "one" },
    ]);
    expect(removed.state.players[1].carrying).toBe(true);
    expect(removed.state.filled).toEqual([]);
    expect(isBuildComplete(site, removed.state.filled)).toBe(false);
    const repaired = playTick(removed.state, [IDLE, press], site);
    expect(repaired.events.map((e) => e.type)).toEqual(["build", "ready"]);
    expect(repaired.state.filled).toEqual(["one"]);
    expect(repaired.state.players[1].carrying).toBe(false);
    const boarding = playTick(
      {
        ...extraPress.state,
        players: [player(140, 184), { ...player(160, 184), id: 2 }],
      },
      NEUTRAL,
      site,
    );
    expect(boarding.events).toEqual([{ type: "evacuating" }]);
  });

  it("recovers both wrong rows safely in reverse support order, selecting equally near mistakes by ID", () => {
    const lower = { ...level.slots[0], id: "base", x: 128, y: 204 };
    const upper = { ...lower, id: "top", y: 196, supportId: "base" };
    const other = { ...lower, id: "z", x: 144 };
    const site = { ...level, slots: [other, lower, upper, ...level.slots] };
    expect(nearestRecoverable(player(128), site, [])).toBeUndefined();
    expect(nearestRecoverable(player(128), site, ["base", "top"])?.id).toBe(
      "top",
    );
    expect(nearestRecoverable(player(136), site, ["base", "z"])?.id).toBe(
      "base",
    );
    expect(
      nearestRecoverable(player(128, 184), site, ["base"]),
    ).toBeUndefined();
    const state = {
      ...session().state,
      filled: ["base"],
      players: [player(128), { ...player(128), id: 2 }] as const,
    };
    const reclaimed = playTick(state, [press, press], site);
    expect(reclaimed.state.players.map((p) => p.carrying)).toEqual([
      true,
      false,
    ]);
    expect(reclaimed.state.filled).toEqual([]);
    const rebuilt = playTick(reclaimed.state, [press, IDLE], site);
    expect(rebuilt.state.filled).toEqual(["base"]);
    expect(rebuilt.state.players[0].carrying).toBe(false);
    const again = playTick(rebuilt.state, [press, IDLE], site);
    expect(again.state.filled).toEqual([]);
    expect(again.state.players[0].carrying).toBe(true);
  });

  it("resolves concurrent assembly and recovery from the same initial wall", () => {
    const empty = {
      ...session().state,
      players: [player(160, 208, true), { ...player(160), id: 2 }] as const,
    };
    const install = playTick(empty, [press, press], level);
    expect(install.events.map((e) => e.type)).toEqual(["build", "ready"]);
    expect(install.state.filled).toEqual(["one"]);
    const completed = {
      ...install.state,
      players: [player(160), { ...player(160, 208, true), id: 2 }] as const,
    };
    const replace = playTick(completed, [press, press], level);
    expect(replace.events).toEqual([
      { type: "recover", player: 1, slot: "one" },
      { type: "build", player: 2, slot: "one" },
    ]);
    expect(replace.state.filled).toEqual(["one"]);
    expect(replace.state.players.map((p) => p.carrying)).toEqual([true, false]);
  });

  it("allows simultaneous independent removals and protects a base when a teammate adds its top", () => {
    const base = level.slots[0],
      top = { ...base, id: "top", y: 192, supportId: base.id },
      side = { ...base, id: "side", x: 208 };
    const site = {
      ...level,
      slots: [base, top, side],
      blueprint: [base.id, top.id, side.id],
    };
    const state = {
      ...session().state,
      filled: [base.id, side.id],
      players: [player(160), { ...player(208), id: 2 }] as const,
    };
    const remove = playTick(state, [press, press], site);
    expect(remove.state.filled).toEqual([]);
    expect(remove.events.map((e) => e.type)).toEqual(["recover", "recover"]);
    const upgrade = playTick(
      {
        ...state,
        players: [player(160, 208, true), { ...player(160), id: 2 }],
      },
      [press, press],
      site,
    );
    expect(upgrade.state.filled).toEqual([base.id, side.id, top.id]);
    expect(upgrade.events.map((e) => e.type)).toEqual(["build", "ready"]);
  });

  it("resolves contention in player order with one installation and keeps the losing brick", () => {
    const r = step(player(160, 208, true), player(160, 208, true), [
      press,
      press,
    ]);
    expect(r.state.players.map((p) => p.carrying)).toEqual([false, true]);
    expect(r.state.filled).toEqual(["one"]);
    expect(r.events).toEqual([
      { type: "build", player: 1, slot: "one" },
      { type: "ready" },
    ]);
  });
  it("requires a finished structure and both builders on or beside the helipad on its floor", () => {
    const s = session().state;
    const { left: zoneLeft, right: zoneRight } = level.evacuation;
    const pair = (x: number, y: number, first = 140): GameState["players"] => [
      player(first, 184),
      { ...player(x, y), id: 2 },
    ];
    const run = (p: GameState["players"], filled: readonly string[]) =>
      playTick({ ...s, players: p, filled }, NEUTRAL, level);
    const beyond = zoneRight + BOARDING_MARGIN + 2;
    expect(run(pair(160, 184), []).state.evacuationTicks).toBe(0);
    expect(run(pair(beyond, 184), ["one"]).state.evacuationTicks).toBe(0);
    expect(
      run(pair(160, 184, zoneLeft - BOARDING_MARGIN - 2), ["one"]).state
        .evacuationTicks,
    ).toBe(0);
    expect(run(pair(160, 208), ["one"]).state.evacuationTicks).toBe(0);
    expect(run(pair(160, 184), ["one"]).events).toEqual([
      { type: "evacuating" },
    ]);
    // Standing right next to the pad is close enough for the helicopter.
    expect(
      run(pair(zoneRight + BOARDING_MARGIN, 184, zoneLeft - BOARDING_MARGIN), [
        "one",
      ]).events,
    ).toEqual([{ type: "evacuating" }]);
  });
});

describe("shared blueprint station", () => {
  it("positions the sign to the left of the depot and requires feet within six pixels on the ground", () => {
    expect(planStation(level)).toEqual({ x: 8, y: 208 });
    const nearEdge = {
      ...level,
      stores: [{ x: 16, y: 200 }, level.stores[1]] as const,
    };
    expect(planStation(nearEdge)).toEqual({ x: 8, y: 208 });
    const shifted = {
      ...level,
      stores: [{ x: 80, y: 200 }, level.stores[1]] as const,
    };
    expect(planStation(shifted)).toEqual({ x: 56, y: 208 });
    expect(atPlanStation(player(50), shifted)).toBe(true);
    expect(atPlanStation(player(62), shifted)).toBe(true);
    expect(atPlanStation(player(63), shifted)).toBe(false);
    expect(atPlanStation(player(56, 207), shifted)).toBe(false);
  });

  it("either builder can read with full or empty hands, even next to bricks, a teammate or a store", () => {
    const site = {
      ...level,
      stores: [{ x: 16, y: 200 }, level.stores[1]] as const,
      slots: [{ ...level.slots[0], x: 16 }],
    };
    for (const commands of [
      [press, IDLE],
      [IDLE, press],
    ] as const) {
      const state = {
        ...session().state,
        players: [player(8, 208, true), { ...player(8), id: 2 }] as const,
      };
      const read = playTick(state, commands, site);
      expect(read.events).toEqual([]);
      expect(read.state).toMatchObject({
        planPreviewTicks: 360,
        filled: [],
      });
      expect(read.state.players.map((p) => p.carrying)).toEqual([true, false]);
    }
  });

  it("shows a full six seconds on each press, pauses, expires and resets on restart", () => {
    const s = new GameSession([
      { ...level, spawns: [planStation(level), level.spawns[1]] },
    ]);
    expect(s.state.planPreviewTicks).toBe(0);
    s.start();
    s.tick([press, IDLE]);
    for (let i = 1; i < PLAN_PREVIEW_TICKS; i++) s.tick();
    expect(s.state.planPreviewTicks).toBe(1);
    s.tick([press, IDLE]);
    s.pause();
    s.advance(1e4, NEUTRAL);
    s.tick();
    expect(s.state.planPreviewTicks).toBe(360);
    s.resume();
    s.tick();
    expect(s.state.planPreviewTicks).toBe(359);
    for (let i = 0; i < 360; i++) s.tick();
    expect(s.state.planPreviewTicks).toBe(0);
    s.tick([press, IDLE]);
    s.menu();
    s.start();
    expect(s.state.planPreviewTicks).toBe(0);
  });
});

describe("GameSession", () => {
  it("guards transitions and restores the initial player and wall state on restart", () => {
    expect(() => new GameSession([])).toThrow();
    const s = new GameSession([level]);
    s.resume();
    s.pause();
    s.tick();
    s.advance(100, NEUTRAL);
    expect(s.state.phase).toBe("menu");
    s.start();
    s.tick([press, IDLE]);
    s.start();
    s.resume();
    expect(s.state.players[0].carrying).toBe(true);
    s.pause();
    const paused = s.state;
    s.tick([right, left]);
    s.advance(1000, [right, left]);
    s.pause();
    expect(s.state).toBe(paused);
    s.resume();
    s.tick();
    s.pause();
    s.menu();
    s.start();
    expect(s.state).toMatchObject({
      phase: "playing",
      ticks: 0,
      filled: [],
      players: [{ carrying: false }, { carrying: false }],
    });
    s.menu();
    expect(s.state.phase).toBe("menu");
  });
  it("accepts a mission choice only in the menu and starts each visit with fresh players", () => {
    const second = { ...level, id: "second" };
    const s = new GameSession([level, second]);
    expect(s.levels).toEqual([level, second]);
    const menu = s.state;
    for (const invalid of [-1, 0.5, 2, NaN, Infinity]) {
      expect(() => s.start(invalid)).toThrow(RangeError);
      expect(s.state).toBe(menu);
    }
    s.start(1);
    expect(s.level).toBe(second);
    s.tick([press, IDLE]);
    s.pause();
    s.start(0);
    expect(s.state.phase).toBe("paused");
    expect(s.level).toBe(second);
    s.menu();
    expect(s.state).toEqual(menu);
    s.start(1);
    expect(s.level).toBe(second);
    expect(s.state.players[0].carrying).toBe(false);
    s.menu();
    s.start();
    expect(s.level).toBe(level);
    expect(s.state.phase).toBe("playing");
  });
  it("buffers edges at sub-tick frame rates, applies an edge once and caps catch-up at five ticks", () => {
    const s = session();
    s.advance(-1, NEUTRAL);
    s.advance(8, [press, IDLE]);
    expect(s.state.ticks).toBe(0);
    expect(s.advance(9, NEUTRAL)).toEqual([{ type: "pickup", player: 1 }]);
    expect(s.advance(500, [press, press]).map((e) => e.type)).toEqual([
      "return",
      "pickup",
    ]);
    expect(s.state.ticks).toBe(6);
    s.advance(12, [press, IDLE]);
    s.pause();
    s.resume();
    s.advance(8, NEUTRAL);
    expect(s.state.ticks).toBe(6);
    expect(s.advance(9, NEUTRAL)).toEqual([]);
  });
  it("zmienia skład na pauzie, zwalnia uchwyt drugiego gracza i zachowuje stan budowy", () => {
    const map = {
      ...level,
      spawns: [level.spawns[0], { x: 112, y: 208 }],
    } as const;
    const s = new GameSession([map]);
    s.start();
    const started = s.state;
    s.setCrew(1);
    expect(s.state).toBe(started);
    s.tick([press, { ...right, actionHeld: true }]);
    s.pause();
    const paused = s.state;
    expect(paused.ladder).toEqual({ x: 114, heldBy: 2 });
    expect(paused.players[0].carrying).toBe(true);
    s.setCrew(1);
    expect(s.state).toEqual({
      ...paused,
      ladder: { x: 112, heldBy: null },
      players: [paused.players[0], spawnPlayer(2, map.spawns[1], false)],
    });
    const solo = s.state;
    s.setCrew(1);
    expect(s.state).toBe(solo);
    s.setCrew(2);
    expect(s.state.players[1]).toEqual(spawnPlayer(2, map.spawns[1]));
    s.resume();
    expect(s.state.players[0]).toBe(paused.players[0]);
    expect(s.state.ticks).toBe(paused.ticks);
  });
  it("wpuszcza do załogi rozpoczętego odlotu bez cofania animacji", () => {
    const nearLanding = { x: 150, y: level.evacuation.y };
    const s = new GameSession([
      { ...level, blueprint: [], spawns: [nearLanding, level.spawns[1]] },
    ]);
    s.start(0, 1);
    expect(s.tick()).toEqual([{ type: "evacuating" }]);
    s.pause();
    s.setCrew(2);
    expect(s.state.players[1]).toMatchObject({ ...nearLanding, active: true });
    s.resume();
    s.tick();
    expect(s.state.evacuationTicks).toBe(2);
    expect(s.timedCrew).toBe(2);
  });
  it("zalicza grę w parze, jeśli drugi gracz choć raz pojawił się w misji", () => {
    const s = new GameSession([level]);
    s.start(0, 2);
    s.pause();
    s.setCrew(1);
    s.resume();
    s.tick();
    expect(s.timedCrew).toBe(2);
    s.menu();
    s.start(0, 1);
    s.tick();
    expect(s.timedCrew).toBe(1);
    s.pause();
    s.setCrew(2);
    s.setCrew(1);
    s.resume();
    s.tick();
    expect(s.timedCrew).toBe(2);
    s.menu();
    expect(s.timedCrew).toBe(1);
    s.start(0, 1);
    s.tick();
    expect(s.timedCrew).toBe(1);
  });
  it("replays the same commands deterministically", () => {
    const replay = () => {
      const s = session();
      for (let i = 0; i < 500; i++)
        s.tick([i % 11 === 0 ? press : right, i % 13 === 0 ? press : left]);
      return s.state;
    };
    expect(replay()).toEqual(replay());
  });
});
