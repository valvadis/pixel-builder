import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/application";
import {
  BRICK_WIDTH,
  dogPose,
  IDLE,
  INITIAL_DOG,
  NEUTRAL,
  playTick,
  type Commands,
  type DogState,
  type GameEvent,
  spawnPlayer,
  type PlayerState,
} from "../../src/domain";
import { levels } from "../../src/levels";

const level = levels[0];
const ground = level.ground.y;
const left = level.ladder;
const right = { x: level.ladder.maxX };
const worker = (x: number, y = ground, carrying = false): PlayerState => ({
  ...spawnPlayer(1, { x, y }),
  carrying,
});
const atWheels: DogState = {
  phase: "ladder-push",
  side: "left",
  targetX: left.x,
  remaining: 48,
};
const up = { ...IDLE, y: -1 as const };
const press = { ...IDLE, action: true };
const base = new GameSession([level]).state;
function turn(
  p: PlayerState,
  mate: PlayerState,
  commands: Commands,
  dog = atWheels,
) {
  return playTick(
    { ...base, phase: "playing", dog, players: [p, { ...mate, id: 2 }] },
    commands,
    level,
  );
}

describe("pies przy drabinie", () => {
  it("pojawia się dopiero po drabinę, wraca za krawędź i zmienia stronę", () => {
    const session = new GameSession(levels);
    session.start();
    const log: [number, GameEvent][] = [];
    const until = (tick: number) => {
      while (session.state.ticks < tick) {
        for (const event of session.tick())
          log.push([session.state.ticks, event]);
      }
      return dogPose(level, session.state.dog);
    };
    for (const [i, start] of [840, 2334].entries()) {
      const facing = i === 0 ? 1 : -1;
      const outside =
        i === 0 ? level.ground.left - 20 : level.ground.right + 20;
      const near = session.state.ladder.x - 12 * facing;
      expect(until(start - 1)).toBeNull();
      expect(until(start)).toEqual({
        x: outside,
        phase: "ladder-approach",
        facing,
        y: ground,
      });
      expect(until(start + 30)?.x).toBe(Math.round((outside + near) / 2));
      expect(until(start + 60)).toEqual({
        x: near,
        phase: "ladder-push",
        facing,
        y: ground,
      });
      expect(until(start + 156)).toMatchObject({
        x: near,
        phase: "ladder-return",
        facing: -facing,
      });
      expect(until(start + 216)).toBeNull();
    }
    expect(session.state.ladder.x).toBe(left.x);
    expect(log.filter(([tick]) => tick >= 840 && tick <= 1056)).toEqual([
      [996, { type: "ladder-shove" }],
    ]);
  });
  it("przesuwa drabinę o jedną kolumnę mimo obecności budowniczych na ziemi", () => {
    for (const [side, from, to] of [
      ["left", left.x, left.x + BRICK_WIDTH],
      ["right", right.x, right.x - BRICK_WIDTH],
      ["left", right.x, right.x],
      ["right", left.x, left.x],
      ["left", left.x, right.x],
    ] as const) {
      const moved = from === left.x && to === right.x;
      const dog = {
        phase: "ladder-push",
        side,
        targetX: from,
        remaining: 1,
      } as const;
      expect(dogPose(level, dog)?.x).toBe(from + (side === "left" ? -9 : 9));
      const { state, events } = playTick(
        {
          ...base,
          dog,
          phase: "playing",
          ladder: { x: moved ? to : from, heldBy: null },
        },
        NEUTRAL,
        level,
      );
      expect(state.players.every((player) => player.y === ground)).toBe(true);
      expect(state.ladder.x).toBe(to);
      expect(state.dog.phase).toBe("ladder-return");
      expect(dogPose(level, state.dog)?.facing).toBe(side === "left" ? -1 : 1);
      expect(events).toEqual(
        from === to || moved ? [] : [{ type: "ladder-shove" }],
      );
    }
  });
  it("w każdej fazie pozostawia otwarte magazyny i nie odpycha ludzi", () => {
    for (const phase of [
      "ladder-approach",
      "ladder-push",
      "ladder-return",
    ] as const) {
      const dog = { ...atWheels, phase };
      const [a, b] = level.stores.map((store) => store.x);
      const picked = turn(worker(a), worker(b), [press, press], dog);
      expect(
        picked.state.players.map(({ x, carrying }) => [x, carrying]),
      ).toEqual([
        [a, true],
        [b, true],
      ]);
      const returned = turn(
        worker(a, ground, true),
        worker(b, ground, true),
        [press, press],
        dog,
      );
      expect(
        returned.state.players.map(({ x, carrying }) => [x, carrying]),
      ).toEqual([
        [a, false],
        [b, false],
      ]);
    }
  });

  it("freezes the visit during pause and restarts the delay when re-selecting any mission", () => {
    const indexed = new GameSession(levels);
    const standalone = new GameSession([levels[4]]);
    indexed.start(4);
    standalone.start();
    for (let i = 0; i < 900; i++) {
      expect(indexed.tick()).toEqual(standalone.tick());
      expect(indexed.state.dog).toEqual(standalone.state.dog);
    }
    indexed.pause();
    const paused = indexed.state;
    expect(indexed.advance(1000, [up, press])).toEqual([]);
    expect(indexed.state).toBe(paused);
    indexed.resume();
    indexed.tick();
    standalone.tick();
    expect(indexed.state.dog).toEqual(standalone.state.dog);
    indexed.menu();
    indexed.start(4);
    expect(indexed.state.dog).toEqual(INITIAL_DOG);
  });
  it("przerywa próbę psa po ukończeniu muru i zaczyna nowy cykl po demontażu", () => {
    const slot = level.slots.find(
      (s) => level.blueprint.includes(s.id) && s.supportId === null,
    )!;
    const specimen = { ...level, blueprint: [slot.id] };
    const next = playTick(
      {
        ...base,
        dog: {
          ...INITIAL_DOG,
          remaining: 1,
        },
        players: [
          worker(slot.x, slot.floorY, true),
          { ...worker(left.x), id: 2 },
        ],
      },
      [press, IDLE],
      specimen,
    );
    expect(next.events.map((e) => e.type)).toEqual(["build", "ready"]);
    expect(dogPose(specimen, next.state.dog)).toBeNull();
    let state = next.state;
    const events: GameEvent[] = [];
    for (let i = 0; i < 500; i++) {
      const r = playTick(state, NEUTRAL, specimen);
      events.push(...r.events);
      state = r.state;
    }
    expect(events).toEqual([]);
    expect(state.dog).toEqual(INITIAL_DOG);
    const removed = playTick(state, [press, up], specimen);
    expect(removed.events.map((e) => e.type)).toEqual(["recover"]);
    expect(removed.state.players[1].y).toBe(ground - 2);
    expect(removed.state.dog).toEqual(INITIAL_DOG);
    expect(playTick(removed.state, NEUTRAL, specimen).state.dog.remaining).toBe(
      INITIAL_DOG.remaining - 1,
    );
  });
});
