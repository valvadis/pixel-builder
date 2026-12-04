import { describe, it, expect } from "vitest";
import {
  BRICK_HEIGHT,
  BRICK_WIDTH,
  REACH,
  atPlanStation,
  chest,
  closestSlot,
  distanceSquared,
  type LevelDefinition,
  spawnPlayer,
  type PlayerState,
} from "../../src/domain";
import {
  levels,
  parseLevel,
  proveReachable,
  reachablePoints,
  validateLevel,
} from "../../src/levels";
import cityHall from "../../src/levels/city-hall.json" with { type: "json" };

const first = cityHall;

/** Occupied brick centres, read from the roof down to the foundation. */
function courses(level: LevelDefinition): number[][] {
  const built = new Set(level.blueprint);
  const rows = new Map<number, number[]>();
  for (const cell of level.slots) {
    if (!built.has(cell.id)) continue;
    const row = rows.get(cell.y) ?? [];
    row.push(cell.x);
    rows.set(cell.y, row);
  }
  return [...rows.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, row]) => row.sort((a, b) => a - b));
}
function gaps(row: number[]): number[][] {
  const result: number[][] = [];
  for (let i = 1; i < row.length; i++) {
    const gap: number[] = [];
    for (let x = row[i - 1] + BRICK_WIDTH; x < row[i]; x += BRICK_WIDTH)
      gap.push(x);
    if (gap.length) result.push(gap);
  }
  return result;
}

describe("sylwetki budowli", () => {
  it.each(levels)(
    "keeps a twenty-course elevation with ten accessible building decks on $name",
    (level) => {
      const rows = courses(level);
      expect(rows).toHaveLength(20);
      expect(level.platforms).toHaveLength(9);
      const xs = rows.flat();
      const width = Math.max(...xs) - Math.min(...xs) + BRICK_WIDTH;
      const height = rows.length * BRICK_HEIGHT;
      expect(width / height).toBeGreaterThanOrEqual(1);
      expect(width / height).toBeLessThanOrEqual(1.35);
      expect(level.evacuation.y).toBe(
        Math.min(...level.platforms.map((p) => p.y)),
      );
      const landingX = (level.evacuation.left + level.evacuation.right) / 2;
      expect(
        rows[0].some((x) => Math.abs(x - landingX) <= BRICK_WIDTH / 2),
      ).toBe(true);
      expect(level.ladder.top).toBe(level.evacuation.y);
      expect(level.ladder.bottom).toBe(level.ground.y);
      expect(level.ladder.maxX - level.ladder.minX).toBeGreaterThan(
        BRICK_WIDTH,
      );
    },
  );
  it("forms symmetrical solid terraces narrowing toward the City Hall finial", () => {
    const rows = courses(levels[0]);
    const centre = (rows[0][0] + rows[0].at(-1)!) / 2;
    for (const [i, row] of rows.entries()) {
      expect(gaps(row)).toEqual([]);
      expect(row[0] + row.at(-1)!).toBe(centre * 2);
      if (i) expect(row.length).toBeGreaterThanOrEqual(rows[i - 1].length);
    }
    expect(rows[0].length).toBeLessThanOrEqual(3);
    expect(new Set(rows.map((r) => r.length)).size).toBeGreaterThanOrEqual(5);
  });
  it("places a tall central church tower above three open doorways", () => {
    const rows = courses(levels[1]);
    const base = rows.at(-1)!;
    const centre = (base[0] + base.at(-1)!) / 2;
    expect(gaps(base)).toHaveLength(3);
    expect(gaps(base)[1]).toContain(centre);
    const shaft = rows.filter(
      (r) =>
        r.length >= 3 &&
        r.length <= base.length / 2 + 1 &&
        gaps(r).length === 0,
    );
    expect(shaft.length).toBeGreaterThanOrEqual(rows.length / 2);
    expect(shaft.every((r) => r[0] + r.at(-1)! === 2 * centre)).toBe(true);
  });
  it("pierces the right-hand office tower with two window columns and steps a diagonal crack through its low left wing", () => {
    const rows = courses(levels[2]);
    const tower = rows.slice(0, rows.length / 2);
    expect(
      tower.every((r) => r[0] === tower[0][0] && r.at(-1) === tower[0].at(-1)),
    ).toBe(true);
    expect(tower[0][0]).toBeGreaterThan(160);
    expect(new Set(tower.flatMap((r) => gaps(r).flat())).size).toBe(2);
    expect(tower.some((r) => gaps(r).length === 2)).toBe(true);
    const crack = rows.slice(rows.length / 2 + 1).map((row) => gaps(row)[0]);
    expect(crack[0][0]).toBeLessThan(tower[0][0]);
    expect(crack.at(-1)![0]).toBeGreaterThan(tower[0][0]);
    for (const [i, gap] of crack.entries()) {
      expect(gap.length).toBeLessThanOrEqual(2);
      if (i) {
        expect(gap[0]).toBeGreaterThanOrEqual(crack[i - 1][0]);
        expect(gap[0] - crack[i - 1].at(-1)!).toBeLessThanOrEqual(BRICK_WIDTH);
      }
    }
    expect(rows.at(-1)![0]).toBeLessThan(tower[0][0] - 4 * BRICK_WIDTH);
  });
  it("steps both edges of the museum toward a flat roof on the right, with staggered slits above its long footing", () => {
    const rows = courses(levels[3]);
    const wings = rows.slice(0, -1);
    for (const edge of [wings.map((r) => r[0]), wings.map((r) => r.at(-1)!)]) {
      expect(edge).toEqual([...edge].sort((a, b) => b - a));
      expect(new Set(edge).size).toBeGreaterThanOrEqual(6);
    }
    expect(rows[0][0]).toBeGreaterThan(160);
    expect(rows[0].length).toBeGreaterThanOrEqual(4);
    expect(gaps(rows[0])).toEqual([]);
    expect(
      new Set(wings.flatMap((r) => gaps(r).flat())).size,
    ).toBeGreaterThanOrEqual(3);
    expect(rows.at(-1)!.length).toBeGreaterThan(2 * rows[0].length);
  });
  it("frames the memorial arch with two wide feet, slender piers and a broad continuous crown", () => {
    const rows = courses(levels[4]);
    const base = rows.at(-1)!,
      middle = rows[Math.floor(rows.length / 2)];
    expect(gaps(rows[0])).toEqual([]);
    expect(rows[0].length).toBeGreaterThanOrEqual(10);
    expect(gaps(middle)).toHaveLength(1);
    expect(gaps(base)).toHaveLength(1);
    expect(gaps(middle)[0].length).toBeGreaterThan(gaps(base)[0].length);
    expect(base.length).toBeGreaterThan(middle.length);
    const openings = rows.map((r) => gaps(r)[0]?.length ?? 0);
    expect(openings.slice(0, rows.length / 2 + 1)).toEqual(
      [...openings.slice(0, rows.length / 2 + 1)].sort((a, b) => a - b),
    );
    const centre = (rows[0][0] + rows[0].at(-1)!) / 2;
    expect(rows.every((r) => r.every((x) => r.includes(2 * centre - x)))).toBe(
      true,
    );
  });
});

describe("walidacja schematu i topologii poziomów", () => {
  it("accepts five independently authored blueprints in campaign order", () => {
    expect(levels.map((l) => l.name)).toEqual([
      "City Hall",
      "Catholic Church",
      "Commercial Centre",
      "History Museum",
      "Memorial Building",
    ]);
    expect(new Set(levels.map((l) => l.id)).size).toBe(5);
    expect(validateLevel(first)).toEqual(levels[0]);
  });
  it.each([
    null,
    { ...first, id: "" },
    { ...first, blueprint: [] },
    {
      ...first,
      blueprint: first.blueprint.map((row) => row.replaceAll("#", ".")),
    },
    { ...first, stores: [first.stores[0]] },
    { ...first, platforms: "bad" },
    { ...first, ground: { ...first.ground, left: 10 } },
    { ...first, ground: { ...first.ground, right: 5 } },
    { ...first, buildArea: { ...first.buildArea, left: -1 } },
    { ...first, buildArea: { ...first.buildArea, right: 321 } },
    { ...first, buildArea: { ...first.buildArea, top: -1 } },
    { ...first, buildArea: { ...first.buildArea, bottom: 241 } },
    { ...first, buildArea: { ...first.buildArea, bottom: first.ground.y - 1 } },
    {
      ...first,
      buildArea: { ...first.buildArea, right: first.buildArea.right + 8 },
    },
    {
      ...first,
      buildArea: {
        ...first.buildArea,
        top: first.buildArea.top + BRICK_HEIGHT,
      },
    },
    {
      ...first,
      buildArea: { ...first.buildArea, right: first.buildArea.right - 0.5 },
    },
    {
      ...first,
      blueprint: [first.blueprint[0].slice(1), ...first.blueprint.slice(1)],
    },
    {
      ...first,
      blueprint: [
        "?" + first.blueprint[0].slice(1),
        ...first.blueprint.slice(1),
      ],
    },
    {
      ...first,
      blueprint: [
        "#" + ".".repeat(first.blueprint[0].length - 1),
        ".".repeat(first.blueprint[0].length),
        ...first.blueprint.slice(2),
      ],
    },
    { ...first, spawns: [{ x: 8, y: 100 }, first.spawns[1]] },
    { ...first, evacuation: first.ground },
    { ...first, stores: [first.stores[1], first.stores[0]] },
    { ...first, stores: [{ x: 32, y: 100 }, first.stores[1]] },
    {
      ...first,
      ground: { ...first.ground, left: 0 },
      stores: [{ ...first.stores[0], x: 8 }, first.stores[1]],
    },
    { ...first, platforms: [...first.platforms, first.platforms[0]] },
    { ...first, platforms: first.platforms.map((p) => ({ ...p, y: p.y - 8 })) },
    {
      ...first,
      platforms: first.platforms.map((p) => ({
        ...p,
        right: first.buildArea.right - 1,
      })),
    },
    { ...first, ladder: undefined },
    { ...first, ladder: { ...first.ladder, x: first.ladder.minX + 2 } },
    { ...first, ladder: { ...first.ladder, maxX: first.ladder.maxX - 2 } },
    { ...first, ladder: { ...first.ladder, minX: 32, x: 32 } },
    { ...first, ladder: { ...first.ladder, maxX: first.ladder.minX + 16 } },
    { ...first, ladder: { ...first.ladder, top: first.ladder.top + 16 } },
    { ...first, ladder: { ...first.ladder, bottom: first.ladder.bottom - 16 } },
  ])("rejects invalid level %# with a readable error", (value) => {
    expect(() => validateLevel(value)).toThrow(/Niepoprawna plansza/);
  });
  it("splits the cheap structural parse from the graph proof", () => {
    expect(parseLevel(first)).toEqual(levels[0]);
    for (const level of levels) expect(proveReachable(level)).toBe(level);
    const cutOff = {
      ...levels[0],
      ladder: { ...levels[0].ladder, bottom: levels[0].ladder.bottom - 16 },
    };
    expect(() => proveReachable(cutOff)).toThrow(/nieosiągaln/);
  });
  it("provides a full rectangular grid exactly two bricks high across every floor", () => {
    for (const level of levels) {
      expect(new Set(level.slots.map((s) => s.id)).size).toBe(
        level.slots.length,
      );
      expect(level.slots.length).toBeGreaterThan(level.blueprint.length);
      const columns = [...new Set(level.slots.map((s) => s.x))].sort(
        (a, b) => a - b,
      );
      for (const [i, x] of columns.entries()) {
        if (i > 0) expect(x - columns[i - 1]).toBe(BRICK_WIDTH);
        expect(x - BRICK_WIDTH / 2).toBeGreaterThanOrEqual(0);
        expect(x + BRICK_WIDTH / 2).toBeLessThanOrEqual(320);
      }
      for (const store of level.stores) {
        expect(
          level.slots.every(
            (slot) => distanceSquared(slot, store) > (2 * REACH) ** 2,
          ),
        ).toBe(true);
      }
      for (const deck of [level.ground, ...level.platforms]) {
        const cells = level.slots.filter((s) => s.floorY === deck.y);
        expect(cells.length).toBe(columns.length * 2);
        for (const x of columns) {
          const bottom = cells.find(
            (s) => s.x === x && s.y === deck.y - BRICK_HEIGHT / 2,
          )!;
          const top = cells.find(
            (s) => s.x === x && s.y === deck.y - (3 * BRICK_HEIGHT) / 2,
          )!;
          expect(bottom.supportId).toBeNull();
          expect(top.supportId).toBe(bottom.id);
          expect(top.y - BRICK_HEIGHT / 2).toBeGreaterThanOrEqual(0);
          expect(bottom.y + BRICK_HEIGHT / 2).toBeLessThanOrEqual(240);
          expect(deck.left).toBeLessThanOrEqual(x - BRICK_WIDTH / 2);
          expect(deck.right).toBeGreaterThanOrEqual(x + BRICK_WIDTH / 2);
        }
      }
      for (const hole of level.holes) {
        const open = level.slots.find((s) => s.x === hole.x && s.y === hole.y)!;
        expect(open).toBeDefined();
        expect(level.blueprint).not.toContain(open.id);
      }
    }
  });
  it("targets every slot using the real placement rule from its own deck, including off-outline cells", () => {
    for (const level of levels) {
      for (const slot of level.slots) {
        const player: PlayerState = {
          ...spawnPlayer(1, { x: slot.x, y: slot.floorY }),
          carrying: true,
        };
        const support = slot.supportId === null ? [] : [slot.supportId];
        expect(closestSlot(player, level, support)?.id).toBe(slot.id);
        if (level.blueprint.includes(slot.id) && slot.supportId !== null)
          expect(level.blueprint).toContain(slot.supportId);
      }
    }
  });
  it("reaches the plan and depots in separate action ranges, the ladders, all scaffolds and extraction", () => {
    for (const level of levels)
      for (const spawn of level.spawns) {
        const graph = reachablePoints(level, spawn);
        const readers = graph.filter((p) => atPlanStation(p, level));
        expect(readers.length).toBeGreaterThan(0);
        for (const store of level.stores) {
          expect(
            graph.some(
              (p) =>
                p.y === level.ground.y &&
                distanceSquared(chest(p), store) === 0,
            ),
          ).toBe(true);
          expect(
            readers.every((p) => distanceSquared(chest(p), store) > REACH ** 2),
          ).toBe(true);
        }
        expect(
          level.slots.every((s) =>
            graph.some((p) => p.x === s.x && p.y === s.floorY),
          ),
        ).toBe(true);
        expect(
          graph.some(
            (p) => p.x === level.ladder.x && p.y === level.ladder.top + 2,
          ),
        ).toBe(true);
        expect(
          graph.some(
            (p) =>
              p.y === level.evacuation.y &&
              p.x === (level.evacuation.left + level.evacuation.right) / 2,
          ),
        ).toBe(true);
      }
  });
});
