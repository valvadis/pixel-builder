import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/application";
import {
  BIRD_ARRIVAL_TICKS,
  BIRD_DEPARTURE_TICKS,
  birdPerch,
  DAY_NIGHT_TICKS,
  IDLE,
  INITIAL_BIRDS,
  NEUTRAL,
  nightBlend,
  playTick,
  TICKS_PER_SECOND,
  type GameState,
} from "../../src/domain";
import { levels } from "../../src/levels";

const level = levels[0];
const seconds = (value: number) => value * TICKS_PER_SECOND;

describe("cykl dnia i nocy", () => {
  it("powtarza jasność po dwóch minutach i płynnie przechodzi przez zmierzch i świt", () => {
    const samples = [
      [0, 0],
      [45, 0],
      [52.5, 0.5],
      [60, 1],
      [105, 1],
      [112.5, 0.5],
      [120, 0],
    ];
    for (const [time, opacity] of samples) {
      expect(nightBlend(seconds(time))).toBe(opacity);
      expect(nightBlend(DAY_NIGHT_TICKS + seconds(time))).toBe(opacity);
    }
    expect(nightBlend(seconds(48))).toBeLessThan(nightBlend(seconds(50)));
    expect(nightBlend(seconds(110))).toBeGreaterThan(nightBlend(seconds(115)));
  });
});

describe("ptaki na placu", () => {
  it("przylatują, siadają, odlatują, zmieniają stronę i zaczynają od nowa przy ponownym starcie", () => {
    const game = new GameSession(levels);
    game.start();
    const advance = (ticks: number) => {
      for (let i = 0; i < ticks; i++) game.tick();
      return game.state.birds;
    };
    expect(advance(INITIAL_BIRDS.remaining - 1).phase).toBe("away");
    expect(advance(1)).toEqual({
      phase: "arriving",
      side: -1,
      floorIndex: 0,
      remaining: BIRD_ARRIVAL_TICKS,
    });
    expect(advance(BIRD_ARRIVAL_TICKS).phase).toBe("perched");
    const perched = game.state.birds;
    expect(birdPerch(level, perched)).toEqual({
      x: level.platforms[0].left + 5,
      y: level.platforms[0].y,
    });
    game.pause();
    game.advance(10000, NEUTRAL);
    expect(game.state.birds).toBe(perched);
    game.resume();
    expect(advance(perched.remaining).phase).toBe("leaving");
    expect(advance(BIRD_DEPARTURE_TICKS)).toMatchObject({
      phase: "away",
      side: 1,
      floorIndex: 1,
    });
    expect(advance(game.state.birds.remaining)).toMatchObject({
      phase: "arriving",
      side: 1,
    });
    expect(advance(BIRD_ARRIVAL_TICKS).phase).toBe("perched");
    expect(birdPerch(level, game.state.birds)).toEqual({
      x: level.platforms[1].right - 5,
      y: level.platforms[1].y,
    });
    game.menu();
    game.start();
    expect(game.state.birds).toEqual(INITIAL_BIRDS);
  });

  it("uciekają po podejściu dowolnego aktywnego budowniczego na tym samym piętrze", () => {
    const game = new GameSession(levels);
    game.start();
    for (const side of [-1, 1] as const) {
      const perch = birdPerch(level, { ...INITIAL_BIRDS, side })!;
      const [first, second] = game.state.players;
      const start = { x: perch.x - side * 18, y: perch.y };
      const i = side === -1 ? 0 : 1;
      const state: GameState = {
        ...game.state,
        birds: { ...INITIAL_BIRDS, side, phase: "perched" },
        players:
          i === 0
            ? [{ ...first, ...start }, second]
            : [first, { ...second, ...start }],
      };
      const toward = { ...IDLE, x: state.birds.side };
      const result = playTick(
        state,
        i === 0 ? [toward, IDLE] : [IDLE, toward],
        level,
      );
      expect(result.state.birds.phase).toBe("leaving");
      expect(result.state.players[i].x).toBe(perch.x - side * 16);
      expect(result.events).toEqual([]);
    }
  });

  it("rezygnują z lądowania przy zajętym podeście i zostają przy graczu na innej wysokości", () => {
    const game = new GameSession(levels);
    game.start();
    const [first, second] = game.state.players;
    const perch = birdPerch(level, INITIAL_BIRDS)!;
    const awaiting = {
      ...game.state,
      birds: { ...INITIAL_BIRDS, phase: "arriving" as const, remaining: 1 },
    };
    for (const [player, phase] of [
      [{ ...first, ...perch }, "leaving"],
      [{ ...first, ...perch, active: false }, "perched"],
      [{ ...first, ...perch, y: level.ground.y }, "perched"],
      [{ ...first, ...perch, y: perch.y - 20 }, "perched"],
    ] as const) {
      const result = playTick(
        { ...awaiting, players: [player, second] },
        NEUTRAL,
        level,
      );
      expect(result.state.birds.phase).toBe(phase);
    }
  });

  it("pomija przylot, jeśli plansza nie ma podestów", () => {
    const groundOnly = { ...level, platforms: [] };
    const game = new GameSession([groundOnly]);
    game.start();
    expect(birdPerch(groundOnly, game.state.birds)).toBeUndefined();
    for (let i = 0; i < INITIAL_BIRDS.remaining + 1; i++) game.tick();
    expect(game.state.birds).toBe(INITIAL_BIRDS);
  });
});
