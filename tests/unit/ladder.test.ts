import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/application";
import {
  BRICK_WIDTH,
  GRIP_REACH,
  IDLE,
  NEUTRAL,
  parkedX,
  playTick,
  type Commands,
  type GameState,
  type InputCommand,
  spawnPlayer,
  type PlayerState,
} from "../../src/domain";
import { levels, reachablePoints } from "../../src/levels";

const level = levels[0];
const rail = level.ladder,
  x = rail.x,
  y = rail.bottom;
const grip: InputCommand = { ...IDLE, actionHeld: true };
const push: InputCommand = { ...grip, x: 1 };
const up: InputCommand = { ...IDLE, y: -1 };
const down: InputCommand = { ...IDLE, y: 1 };
const step = (s: GameState, commands: Commands) =>
  playTick(s, commands, level).state;
const p = (x: number, y = rail.bottom, carrying = false): PlayerState => ({
  ...spawnPlayer(1, { x, y }),
  carrying,
});
const start = (
  a: PlayerState = p(x),
  b: PlayerState = p(rail.maxX),
): GameState => {
  const session = new GameSession([level]);
  session.start();
  return { ...session.state, players: [a, { ...b, id: 2 }] };
};

describe("wspólna drabina na kółkach", () => {
  it("uses a directional held action at the grounded handle; a worker with a brick or on a deck cannot take it", () => {
    for (const builder of [
      p(x + GRIP_REACH + 1),
      p(x, y - 16),
      p(x, y, true),
    ]) {
      const s = step(start(builder), [push, IDLE]);
      expect(s.ladder).toEqual({ x, heldBy: null });
    }
    const session = step(start(p(x + GRIP_REACH)), [
      { ...push, action: true },
      IDLE,
    ]);
    expect(session.ladder).toEqual({ x: x + 2, heldBy: 1 });
    expect(session.players[0]).toMatchObject({
      x: x + GRIP_REACH + 2,
      carrying: false,
    });
    expect(session.filled).toEqual([]);
  });
  it("holds one handle at once, keeps its owner at the rail limit, then releases to the closest column", () => {
    let s = start(p(x), p(x));
    s = step(s, [push, { ...grip, x: -1 }]);
    expect(s.ladder).toEqual({ x: x + 2, heldBy: 1 });
    for (let i = 0; i < 5; i++) s = step(s, [push, IDLE]);
    expect(s.ladder.x).toBe(x + 12);
    s = step(s, NEUTRAL);
    expect(s.ladder).toEqual({ x: x + BRICK_WIDTH, heldBy: null });
    for (let i = 0; i < 150; i++) s = step(s, [push, IDLE]);
    expect(s.ladder).toEqual({ x: rail.maxX, heldBy: 1 });
    expect(s.players[0].x).toBeLessThanOrEqual(rail.maxX + GRIP_REACH);
    for (let i = 0; i < 150; i++) s = step(s, [{ ...grip, x: -1 }, IDLE]);
    expect(s.ladder.x).toBe(rail.minX);
    expect(parkedX(x + 4, rail)).toBe(x);
    expect(parkedX(x + 8, rail)).toBe(x + BRICK_WIDTH);
  });
  it("lets P2 roll, prioritises a climb from a landing, and keeps the brakes on while the other worker rests on a rung", () => {
    let s = start(p(x, y, true), p(x));
    s = step(s, [up, push]);
    expect(s.ladder).toEqual({ x, heldBy: 2 });
    expect(s.players[0].y).toBe(y - 2);
    s = step(s, [IDLE, push]);
    expect(s.ladder.x).toBe(x);
    expect(s.players[0].y).toBe(y - 2);
    for (let i = 0; i < 7; i++) s = step(s, [up, push]);
    expect(s.players[0].y).toBe(y - 16);
    s = step(s, [IDLE, push]);
    expect(s.ladder.x).toBe(x + 2);
    expect(s.players[0]).toMatchObject({ x, y: y - 16, carrying: true });
  });
  it("allows climbing only on a parked column; releasing the rolling ladder cannot strand a climber", () => {
    let s = start(p(x), p(x));
    s = step(s, [push, IDLE]);
    s = step(s, [push, up]);
    expect(s.ladder.x).toBe(x + 4);
    expect(s.players[1].y).toBe(y);
    s = step(s, [IDLE, up]);
    expect(s.ladder).toEqual({ x, heldBy: null });
    expect(s.players[1]).toMatchObject({ x, y: y - 2 });
    s = step(s, [push, IDLE]);
    expect(s.ladder.x).toBe(x);
    s = step(s, [IDLE, down]);
    expect(s.players[1].y).toBe(y);
  });
  it("lets both builders climb the installed ladder together and prevents a handoff to occupied hands at the handle", () => {
    let s = step(start(p(x), p(x)), [up, up]);
    expect(s.players.map((p) => p.y)).toEqual([y - 2, y - 2]);
    s = step(s, [up, down]);
    expect(s.players.map((p) => p.y)).toEqual([y - 4, y]);
    const loaded = p(x - 2, y, true);
    s = step(start(loaded, p(x)), [{ ...IDLE, action: true }, push]);
    expect(s.ladder.heldBy).toBe(2);
    expect(s.players[1].carrying).toBe(false);
  });
  it("holding the wheels prevents a shove, while the dog can roll an occupied ladder", () => {
    const warning = (state: GameState): GameState => ({
      ...state,
      dog: { phase: "ladder-push", remaining: 1, side: "left", targetX: x },
    });
    const defended = playTick(warning(start()), [push, IDLE], level);
    expect(defended.state.ladder.heldBy).toBe(1);
    expect(defended.events).not.toContainEqual({ type: "ladder-shove" });
    for (const first of [p(x, y - 8), p(x, rail.top)]) {
      const state = start(first, p(x, y - 16));
      const r = playTick(warning(state), NEUTRAL, level);
      expect(r.state.ladder.x).toBe(x + BRICK_WIDTH);
      expect(r.events).toContainEqual({ type: "ladder-shove" });
      expect(r.state.players[0].forcedFall).toBe(state.players[0].y === y - 8);
    }
  });
  it("completing the design cancels a simultaneous shove and clears the pallet for the climb home", () => {
    const slot = level.slots.find((s) => s.id === level.blueprint[0])!;
    const lastBrick = { ...level, blueprint: [slot.id] };
    const state = start(p(slot.x, slot.floorY, true));
    const r = playTick(
      {
        ...state,
        dog: { phase: "ladder-push", remaining: 1, side: "left", targetX: x },
      },
      [{ ...IDLE, action: true }, IDLE],
      lastBrick,
    );
    expect(r.events).toEqual([
      { type: "build", player: 1, slot: slot.id },
      { type: "ready" },
    ]);
    expect(r.state.ladder.x).toBe(x);
    expect(r.state.hazards.prankster.phase).toBe("away");
    expect(r.state.hazards.pallet.phase).toBe("away");
  });
  it("allows the partner on the roof to walk to a relocated ladder, descend, and return on every mission", () => {
    for (const map of levels) {
      const { top, minX, maxX } = map.ladder;
      // The graph uses the same directional physics as the game, including gravity.
      const graph = reachablePoints(map, { x: minX, y: top }, maxX);
      expect(graph.some((p) => p.y === map.ground.y && p.x === maxX)).toBe(
        true,
      );
      expect(graph.some((p) => p.y === top + 2 && p.x === maxX)).toBe(true);
      for (const floor of map.platforms)
        expect(graph.some((p) => p.x === maxX && p.y === floor.y)).toBe(true);
    }
  });
  it("a press that places a brick at the handle is spent: holding or releasing it neither recovers the brick nor grips", () => {
    const slot = level.slots.find((s) => s.floorY === level.ground.y)!;
    const place: InputCommand = { ...grip, action: true };
    for (const holdFor of [1, 30]) {
      let s: GameState = {
        ...start(p(slot.x, slot.floorY, true)),
        ladder: { x: slot.x, heldBy: null },
      };
      s = step(s, [place, IDLE]);
      expect(s.filled).toEqual([slot.id]);
      expect(s.players[0].carrying).toBe(false);
      for (let i = 0; i < holdFor; i++) s = step(s, [grip, IDLE]);
      s = step(s, NEUTRAL);
      expect(s.filled).toEqual([slot.id]);
      expect(s.players[0].carrying).toBe(false);
      expect(s.ladder.heldBy).toBeNull();
    }
  });
  it("reads a held grip in every fixed step and parks on the frame that releases it", () => {
    const s = new GameSession(levels);
    s.start();
    s.advance((1000 / 60) * 4, [push, IDLE]);
    expect(s.state.ladder).toEqual({ x: x + 8, heldBy: 1 });
    s.advance(1000 / 60, NEUTRAL);
    expect(s.state.ladder).toEqual({ x: x + BRICK_WIDTH, heldBy: null });
  });
  it("freezes an ongoing grip on pause and resets its position and owner on a new mission", () => {
    const s = new GameSession(levels);
    s.start();
    s.tick([push, IDLE]);
    expect(s.state.ladder.heldBy).toBe(1);
    s.pause();
    const parked = s.state;
    s.advance(100, [push, IDLE]);
    expect(s.state).toBe(parked);
    s.resume();
    s.tick();
    expect(s.state.ladder).toEqual({ x, heldBy: null });
    s.tick([push, IDLE]);
    s.menu();
    s.start(4);
    expect(s.state.ladder).toEqual({ x: levels[4].ladder.x, heldBy: null });
  });
});
