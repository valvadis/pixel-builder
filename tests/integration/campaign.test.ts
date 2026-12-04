import { describe, it, expect } from "vitest";
import { GameSession } from "../../src/application";
import {
  dogPose,
  FLIGHT_TICKS,
  INITIAL_DOG,
  NEUTRAL,
  PLAN_PREVIEW_TICKS,
} from "../../src/domain";
import type { Commands, GameEvent } from "../../src/domain";
import { levels } from "../../src/levels";
import { drive, planLevel } from "../helpers/campaign";

describe("wspólna budowa i ewakuacja", () => {
  it.each(levels.map((level, index) => ({ level, index, name: level.name })))(
    "completes $name at the end of the flight and waits for acknowledgement",
    ({ level, index }) => {
      const session = new GameSession(levels);
      const menu = session.state;
      session.start(index);
      expect(session.level).toBe(level);
      expect(session.state.planPreviewTicks).toBe(0);
      const log: GameEvent[] = [];
      let previous: Commands = NEUTRAL;
      let sawBlueprint = false;
      let rolledByCrew = false;
      while (!session.state.evacuationTicks) {
        const input = drive(session.state, level, previous);
        const oldX = session.state.ladder.x;
        log.push(...session.tick(input));
        previous = input;
        rolledByCrew ||=
          session.state.ladder.heldBy !== null &&
          oldX !== session.state.ladder.x;
        sawBlueprint ||= session.state.planPreviewTicks === PLAN_PREVIEW_TICKS;
        if (session.state.phase !== "playing" || session.state.ticks > 60000)
          throw new Error("Missing evacuation on " + level.name);
      }
      expect(session.state.players.map((p) => p.active)).toEqual([true, true]);
      expect(sawBlueprint).toBe(true);
      expect(rolledByCrew).toBe(true);
      expect(log.some((e) => e.type === "pallet-warning")).toBe(true);
      expect(log.some((e) => e.type === "pallet-down")).toBe(true);
      expect(log.some((e) => e.type === "ladder-shove")).toBe(true);
      expect(dogPose(level, session.state.dog)).toBeNull();
      const builds = log.filter((e) => e.type === "build");
      const recoveries = log.filter((e) => e.type === "recover");
      const thefts = log.filter((e) => e.type === "brick-theft");
      expect(recoveries.length).toBeGreaterThan(0);
      expect(recoveries.every((e) => !level.blueprint.includes(e.slot))).toBe(
        true,
      );
      expect(new Set(session.state.filled)).toEqual(new Set(level.blueprint));
      expect(builds.length - recoveries.length - thefts.length).toBe(
        level.blueprint.length,
      );
      expect(new Set(builds.map((e) => e.player)).size).toBe(2);
      expect(
        log.filter((e) => e.type === "pickup").length,
      ).toBeGreaterThanOrEqual(builds.length - recoveries.length);
      expect(log.filter((e) => e.type === "ready")).toHaveLength(1);
      expect(log.filter((e) => e.type === "evacuating")).toHaveLength(1);
      expect(log.filter((e) => e.type === "complete")).toHaveLength(0);
      expect(session.state.evacuationTicks).toBe(1);
      const buildTicks = session.state.ticks;
      const wall = session.state.filled;
      const crew = session.state.players;
      for (let t = 2; t < FLIGHT_TICKS; t++) {
        expect(session.tick()).toEqual([]);
        expect(session.state.evacuationTicks).toBe(t);
        expect(session.state.phase).toBe("playing");
      }
      expect(session.state.filled).toBe(wall);
      expect(session.state.players).toBe(crew);
      expect(session.advance(100, NEUTRAL)).toEqual([{ type: "complete" }]);
      const completed = session.state;
      expect(completed).toMatchObject({
        phase: "levelComplete",
        levelIndex: index,
        evacuationTicks: FLIGHT_TICKS,
        ticks: buildTicks,
      });
      expect(completed.dog).toEqual(INITIAL_DOG);
      expect(completed.filled).toBe(wall);
      expect(completed.players).toBe(crew);
      expect(session.level).toBe(level);
      expect(session.advance(500, NEUTRAL)).toEqual([]);
      expect(session.tick()).toEqual([]);
      session.pause();
      session.resume();
      session.start((index + 1) % levels.length);
      expect(session.state).toBe(completed);
      session.menu();
      expect(session.state).toEqual(menu);
      session.start(index);
      expect(session.level).toBe(level);
      expect(session.state).toMatchObject({
        phase: "playing",
        ticks: 0,
        dog: INITIAL_DOG,
        evacuationTicks: 0,
        planPreviewTicks: 0,
        filled: [],
        players: [
          { ...level.spawns[0], carrying: false },
          { ...level.spawns[1], carrying: false },
        ],
      });
    },
  );

  it("replays recorded inputs from independently selected missions through the render accumulator", () => {
    const session = new GameSession(levels);
    for (const index of [4, 1]) {
      const level = levels[index];
      session.start(index);
      const events: GameEvent[] = [];
      let held = [false, false];
      for (const { commands, ticks } of planLevel(level)) {
        for (let frame = 0; frame < ticks; frame++) {
          const down = commands.map((c) => Boolean(c.actionHeld));
          for (const i of [0, 1] as const) {
            if (commands[i].action !== (down[i] && !held[i]))
              throw Error(
                "Input edge does not match the physical action button.",
              );
          }
          held = down;
          events.push(...session.advance(1000 / 60, commands));
        }
      }
      expect(events.filter((e) => e.type === "complete")).toEqual([
        { type: "complete" },
      ]);
      expect(events.at(-1)).toEqual({ type: "complete" });
      expect(session.state.phase).toBe("levelComplete");
      expect(session.level).toBe(level);
      expect(new Set(session.state.filled)).toEqual(new Set(level.blueprint));
      session.menu();
      expect(session.state.phase).toBe("menu");
    }
  });

  it.each(levels)("samodzielnie kończy $name", (level) => {
    const session = new GameSession([level]);
    session.start(0, 1);
    const replay = planLevel(level, 0, 1);
    const initialPartner = session.state.players[1];
    const events: GameEvent[] = [];
    for (const { commands, ticks } of replay) {
      for (let n = 0; n < ticks; n++) events.push(...session.tick(commands));
    }
    expect(new Set(session.state.filled)).toEqual(new Set(level.blueprint));
    expect(
      events
        .filter((event) => event.type === "build")
        .every((event) => event.player === 1),
    ).toBe(true);
    expect(events.filter((event) => event.type === "evacuating")).toHaveLength(
      1,
    );
    expect(events.at(-1)).toEqual({ type: "complete" });
    expect(session.state.phase).toBe("levelComplete");
    expect(session.state.players[0].y).toBe(level.evacuation.y);
    expect(session.state.players[1]).toBe(initialPartner);
    expect(initialPartner.active).toBe(false);
  });
});
