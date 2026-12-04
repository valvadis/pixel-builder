import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/application";
import {
  blockedWarehouse,
  BRICK_WIDTH,
  dogPose,
  dogSpot,
  DOG_SIT_TICKS,
  DOG_WARNING_TICKS,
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
const sitting: DogState = {
  phase: "sitting",
  side: "left",
  targetX: left.x,
  remaining: 180,
};
const up = { ...IDLE, y: -1 as const };
const press = { ...IDLE, action: true };
const base = new GameSession([level]).state;
function turn(
  p: PlayerState,
  mate: PlayerState,
  commands: Commands,
  dog = sitting,
) {
  return playTick(
    { ...base, phase: "playing", dog, players: [p, { ...mate, id: 2 }] },
    commands,
    level,
  );
}

describe("wizyty psa przy magazynach", () => {
  it("barks before emerging from either warehouse and retraces the same short path", () => {
    const s = new GameSession(levels);
    s.start();
    const sounds: number[] = [];
    const until = (tick: number) => {
      while (s.state.ticks < tick) {
        if (s.tick().some((e) => e.type === "bark")) sounds.push(s.state.ticks);
      }
      return dogPose(level, s.state.dog);
    };
    expect(until(299)).toBeNull();
    for (const [i, start] of [360, 1854].entries()) {
      const door = level.stores[i].x;
      const side = i === 0 ? "left" : "right";
      const facing = i === 0 ? 1 : -1;
      const spot = dogSpot(level, side);
      expect(until(start - DOG_WARNING_TICKS - 1)).toBeNull();
      expect(until(start - DOG_WARNING_TICKS)).toEqual({
        x: door,
        phase: "warning",
        facing,
        y: ground,
      });
      expect(until(start - 1)?.phase).toBe("warning");
      expect(until(start)).toEqual({
        x: door,
        phase: "approaching",
        facing,
        y: ground,
      });
      expect(until(start + 12)?.x).toBe((door + spot) / 2);
      expect(until(start + 24)).toEqual({
        x: spot,
        y: ground,
        phase: "sitting",
        facing,
      });
      expect(s.state.dog.remaining).toBe(DOG_SIT_TICKS);
      const leaving = start + 24 + DOG_SIT_TICKS;
      expect(until(leaving - 1)?.x).toBe(spot);
      expect(until(leaving)).toMatchObject({
        x: spot,
        phase: "leaving",
        facing: -facing,
      });
      expect(until(leaving + 12)?.x).toBe((door + spot) / 2);
      expect(until(leaving + 24)).toBeNull();
    }
    expect(s.state.dog.side).toBe("right");
    expect(sounds).toEqual([300, 384, 900, 1794, 1878]);
  });
  it("ignores a moving ladder on arrival and does not block the rungs", () => {
    const dog = { ...sitting, phase: "approaching" as const, remaining: 1 };
    const arrival = turn(
      worker(left.x),
      worker(right.x),
      [{ ...IDLE, actionHeld: true, x: 1 }, IDLE],
      dog,
    );
    expect(arrival.state.ladder.x).toBe(left.x + 2);
    expect(arrival.state.dog).toMatchObject({
      targetX: dog.targetX,
      phase: "sitting",
    });
    expect(arrival.events).toEqual([{ type: "bark" }]);
    // The dog's interaction range may overlap the wheels by a warehouse.
    const climbing = turn(worker(left.x, ground, true), worker(right.x), [
      up,
      IDLE,
    ]);
    expect(climbing.state.players[0]).toMatchObject({
      y: ground - 2,
      carrying: true,
    });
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
      expect(blockedWarehouse(state.dog)).toBeUndefined();
      expect(events).toEqual(
        from === to || moved ? [] : [{ type: "ladder-shove" }],
      );
    }
  });
  it("blokuje pobranie i zwrot tylko w magazynie, który odwiedza", () => {
    for (const [i, side] of (["left", "right"] as const).entries()) {
      const dog = { ...sitting, side, targetX: dogSpot(level, side) };
      const a = level.stores[i].x;
      const b = level.stores[1 - i].x;
      for (const phase of [
        "warning",
        "approaching",
        "sitting",
        "leaving",
      ] as const) {
        const visit = { ...dog, phase };
        const closed = phase !== "warning";
        expect(blockedWarehouse(visit)).toBe(closed ? i : undefined);
        const turnResult = turn(worker(a), worker(b), [press, press], visit);
        expect(turnResult.state.players.map((p) => p.carrying)).toEqual([
          !closed,
          true,
        ]);
        const returning = turn(
          worker(a, ground, true),
          worker(b),
          [press, IDLE],
          visit,
        );
        expect(returning.state.players[0].carrying).toBe(closed);
      }
    }
    expect(blockedWarehouse(INITIAL_DOG)).toBeUndefined();
  });

  it("odpycha budowniczego od odwiedzanego magazynu", () => {
    const start = dogSpot(level, "left") - 2;
    const result = turn(
      worker(start, ground, true),
      worker(right.x),
      [{ ...IDLE, x: 1 }, IDLE],
      { ...sitting, targetX: start + 2 },
    );
    expect(result.events).toEqual([]);
    expect(result.state.players[0]).toMatchObject({
      x: start + 8,
      carrying: true,
    });
  });
  it("odpycha budowniczego od uchwytu i blokuje jego ponowne złapanie w tym kroku", () => {
    const p = worker(left.x);
    const r = playTick(
      {
        ...base,
        ladder: { x: left.x, heldBy: 1 },
        dog: sitting,
        players: [p, { ...worker(right.x), id: 2 }],
      },
      [{ ...IDLE, actionHeld: true }, IDLE],
      level,
    );
    expect(r.state.players[0].x).toBe(left.x + 6);
    expect(r.state.ladder.heldBy).toBeNull();
    expect(r.state.holdTicks[0]).toBe(0);
  });

  it("freezes the visit during pause and restarts the delay when re-selecting any mission", () => {
    const indexed = new GameSession(levels);
    const standalone = new GameSession([levels[4]]);
    indexed.start(4);
    standalone.start();
    for (let i = 0; i < 450; i++) {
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
  it("cancels the barking cue on completion, stops the schedule during pickup, and starts a fresh delay if a brick is recovered", () => {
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
