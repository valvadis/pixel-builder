import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/application";
import {
  BRICK_WIDTH,
  GRIP_HOLD_TICKS,
  IDLE,
  INVULNERABLE_TICKS,
  LIGHTNING_FLASH,
  NEUTRAL,
  STORM_WARNING,
  STUN_TICKS,
  TICKS_PER_SECOND,
  playTick,
  spawnPlayer,
  type Commands,
  type GameEvent,
  type GameState,
  type PalletState,
} from "../../src/domain";
import { levels } from "../../src/levels";

const level = levels[0];
const rail = level.ladder;
const ground = level.ground.y;
const press = { ...IDLE, action: true };
const hold = { ...IDLE, actionHeld: true };
const up = { ...IDLE, y: -1 as const };
const right = { ...IDLE, x: 1 as const };
const turn = (state: GameState, commands: Commands = NEUTRAL) =>
  playTick(state, commands, level);
const worker = (id: 1 | 2, x: number, y = ground, carrying = false) => ({
  ...spawnPlayer(id, { x, y }),
  carrying,
});
function start(
  first = worker(1, rail.x),
  second = worker(2, rail.maxX),
): GameState {
  const session = new GameSession(levels);
  session.start();
  return { ...session.state, players: [first, second] };
}
function fallingPallet(state: GameState, floorY = ground - 16): GameState {
  const [a, b] = level.slots.filter(
    (slot) => slot.floorY === floorY && slot.supportId === null,
  );
  const pallet: PalletState = {
    phase: "warning",
    remaining: 1,
    visit: 0,
    floorY,
    leftX: a.x - BRICK_WIDTH / 2,
    slotIds: [a.id, b.id],
  };
  return { ...state, hazards: { ...state.hazards, pallet } };
}

describe("powrót na dół i przeszkody", () => {
  it("ogłusza budowniczego pod paletą na 3 sekundy bez strącania i uruchamia ochronę", () => {
    const y = ground - 16;
    const left = level.slots[0].x - BRICK_WIDTH / 2;
    const first = worker(1, left, y, true);
    const second = worker(2, left + 2 * BRICK_WIDTH, y);
    const wall = [level.blueprint[0]];
    const s = fallingPallet({ ...start(first, second), filled: wall });
    const struck = turn(s, [press, IDLE]);
    expect(struck.events).toEqual([
      { type: "hurt", player: 1, cause: "pallet" },
      { type: "pallet-down" },
    ]);
    expect(struck.state.filled).toBe(wall);
    expect(struck.state.players[0]).toMatchObject({
      x: left,
      y,
      carrying: false,
      forcedFall: false,
      stunTicks: STUN_TICKS,
      invulnerableTicks: INVULNERABLE_TICKS,
    });
    expect(TICKS_PER_SECOND * 3).toBe(STUN_TICKS);
    expect(struck.state.players[1]).toEqual(second);
    let dazed = struck.state;
    for (let n = 0; n < STUN_TICKS; n++) {
      const step = turn(dazed, [{ ...press, x: 1 }, IDLE]);
      expect(step.events.filter((e) => "player" in e)).toEqual([]);
      expect(step.state.players[0]).toMatchObject({ x: left, y });
      dazed = step.state;
    }
    expect(dazed.players[0].stunTicks).toBe(0);
    expect(
      turn(dazed, [{ ...IDLE, x: 1 }, IDLE]).state.players[0],
    ).toMatchObject({ x: left + 2, y });
    expect(
      turn(fallingPallet(start(worker(1, left, y - 16), second))).events,
    ).toEqual([{ type: "pallet-down" }]);

    const protectedAtImpact = fallingPallet(
      start({ ...first, invulnerableTicks: 1 }, second),
    );
    expect(turn(protectedAtImpact).events).toEqual([{ type: "pallet-down" }]);
    expect(turn(protectedAtImpact).state.players[0].invulnerableTicks).toBe(0);
  });

  it("ostrzega przed burzą, trafia na dachu podczas błysku i omija niższe piętra", () => {
    const s = start(
      worker(1, rail.x, rail.top, true),
      worker(2, rail.x, rail.top + 16),
    );
    let state: GameState = {
      ...s,
      hazards: { ...s.hazards, storm: { phase: "away", remaining: 1 } },
    };
    const warning = turn(state);
    expect(warning.events).toEqual([{ type: "storm-warning" }]);
    expect(warning.state.hazards.storm.remaining).toBe(STORM_WARNING);
    state = warning.state;
    for (let i = 1; i < STORM_WARNING; i++) state = turn(state).state;
    const flash = turn(state);
    expect(flash.state.hazards.storm).toEqual({
      phase: "flash",
      remaining: LIGHTNING_FLASH,
    });
    expect(flash.events).toEqual([
      { type: "hurt", player: 1, cause: "lightning" },
      { type: "lightning" },
    ]);
    expect(flash.state.players[0]).toMatchObject({
      x: rail.x,
      y: rail.top,
      forcedFall: true,
      carrying: false,
      invulnerableTicks: INVULNERABLE_TICKS,
    });
    expect(flash.state.players[1]).toEqual(s.players[1]);
    state = flash.state;
    const events: GameEvent[] = [];
    for (let i = 0; i < LIGHTNING_FLASH; i++) {
      const result = turn(state, [IDLE, up]);
      events.push(...result.events);
      state = result.state;
    }
    expect(events).toEqual([{ type: "hurt", player: 2, cause: "lightning" }]);
    expect(state.players[1]).toMatchObject({ x: rail.x, forcedFall: true });
    expect(state.hazards.storm).toEqual({ phase: "away", remaining: 3300 });
    for (let i = 0; i < (ground - rail.top) / 3; i++) state = turn(state).state;
    expect(state.players[1]).toMatchObject({
      x: rail.x,
      y: ground,
      forcedFall: false,
    });
    expect(state.players[1].stunTicks).toBeGreaterThan(0);
  });

  it("zrzuca wspinacza po przesunięciu drabiny, ogłusza go po upadku i pozwala zachować cegłę", () => {
    const s = start(
      worker(1, rail.x, rail.top + 2, true),
      worker(2, rail.x, rail.top),
    );
    const stolen = turn({
      ...s,
      dog: {
        phase: "ladder-push",
        remaining: 1,
        side: "left",
        targetX: rail.x,
      },
    });
    expect(stolen.events).toEqual([{ type: "ladder-shove" }]);
    let state = stolen.state;
    expect(state.players[0].forcedFall).toBe(true);
    expect(state.players[1].forcedFall).toBe(false);
    while (state.players[0].forcedFall) {
      expect(state.players[0].x).toBe(rail.x);
      const falling = turn(state, [up, IDLE]);
      expect(falling.events).toEqual([]);
      state = falling.state;
    }
    expect(state.players[0]).toMatchObject({
      x: rail.x,
      y: ground,
      carrying: true,
      invulnerableTicks: 0,
      stunTicks: STUN_TICKS,
    });
    expect(state.players[1].y).toBe(rail.top);
    for (let n = 0; n < STUN_TICKS; n++) {
      const dazed = turn(state, [{ ...right, action: true }, IDLE]);
      expect(dazed.events.filter((e) => "player" in e)).toEqual([]);
      expect(dazed.state.players[0]).toMatchObject({
        x: rail.x,
        y: ground,
        carrying: true,
      });
      state = dazed.state;
    }
    expect(turn(state, [right, IDLE]).state.players[0].x).toBe(rail.x + 2);
  });

  it("wyłączone miejsce nie porusza się, nie przyjmuje cegły ani nie wstrzymuje odlotu", () => {
    const inactive = { ...worker(2, rail.x, ground - 2), active: false };
    const intact = start(worker(1, rail.x), inactive);
    const rolled = turn(intact, [
      { ...hold, x: 1 },
      { ...press, y: 1 },
    ]);
    expect(rolled.state.players[1]).toBe(inactive);
    expect(rolled.state.ladder.x).toBe(rail.x + 2);
    const empty = turn(
      start(worker(1, level.stores[0].x, ground, true), {
        ...inactive,
        x: level.stores[0].x,
        y: ground,
      }),
      [press, press],
    );
    expect(empty.events).toEqual([{ type: "return", player: 1 }]);
    expect(empty.state.players[1].carrying).toBe(false);
    const ready = {
      ...start(worker(1, level.evacuation.right, level.evacuation.y), inactive),
      filled: level.blueprint,
    };
    expect(turn(ready).events).toEqual([{ type: "evacuating" }]);
  });
});

describe("krótkie i przytrzymane naciśnięcie tej samej akcji", () => {
  it("pobiera po puszczeniu albo po naciśnięciu krótszym od kroku symulacji", () => {
    const s = new GameSession(levels);
    s.start();
    s.tick([{ ...hold, action: true }, IDLE]);
    expect(s.state.players[0].carrying).toBe(false);
    expect(s.tick()).toEqual([{ type: "pickup", player: 1 }]);
    s.menu();
    s.start();
    s.advance(4, [{ ...hold, action: true }, IDLE]);
    expect(s.advance(13, NEUTRAL)).toEqual([{ type: "pickup", player: 1 }]);
  });

  it("dłuższe naciśnięcie zajmuje uchwyt, a przytrzymanie z kierunkiem przesuwa drabinę", () => {
    const s = new GameSession(levels);
    s.start();
    for (let i = 1; i < GRIP_HOLD_TICKS; i++)
      s.tick([{ ...hold, action: i === 1 }, IDLE]);
    expect(s.state.ladder.heldBy).toBeNull();
    s.tick([hold, IDLE]);
    expect(s.state.ladder.heldBy).toBe(1);
    expect(s.tick()).toEqual([]);
    expect(s.state.players[0].carrying).toBe(false);
    s.tick([{ ...right, action: true, actionHeld: true }, IDLE]);
    expect(s.state.ladder).toEqual({ x: rail.x + 2, heldBy: 1 });
  });
});
