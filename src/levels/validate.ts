import {
  atPlanStation,
  spawnPlayer,
  chest,
  distanceSquared,
  move,
  REACH,
  BRICK_WIDTH,
  BRICK_HEIGHT,
} from "../domain";
import type {
  BuildSlot,
  Platform,
  InputCommand,
  LevelDefinition,
  PlayerState,
  Point,
} from "../domain";

function fail(message: string): never {
  throw new Error("Niepoprawna plansza: " + message);
}
function object(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    fail("oczekiwano obiektu");
  return value as Record<string, unknown>;
}
function list(value: unknown, key: string): unknown[] {
  if (!Array.isArray(value)) fail("brak listy " + key);
  return value;
}
function integer(
  value: unknown,
  min: number,
  max: number,
  key: string,
): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  )
    fail("współrzędna " + key);
  return value;
}
function name(value: unknown, key: string): string {
  if (typeof value !== "string" || value.trim().length === 0)
    fail("brak " + key);
  return value;
}
function point(value: unknown): Point {
  const p = object(value);
  return { x: integer(p.x, 4, 316, "x"), y: integer(p.y, 8, 236, "y") };
}
function pair(value: unknown, key: string): [Point, Point] {
  const items = list(value, key);
  if (items.length !== 2) fail("wymagane dwa punkty " + key);
  return [point(items[0]), point(items[1])];
}
function platform(value: unknown) {
  const p = object(value);
  const left = integer(p.left, 0, 319, "left");
  return {
    left,
    right: integer(p.right, left + 1, 320, "right"),
    y: integer(p.y, 16, 239, "y"),
  };
}
function ladder(value: unknown) {
  const p = object(value);
  const top = integer(p.top, 16, 238, "top");
  const minX = integer(p.minX, 8, 312 - BRICK_WIDTH, "minX");
  const maxX = integer(p.maxX, minX + BRICK_WIDTH, 312, "maxX");
  return {
    minX,
    maxX,
    x: integer(p.x, minX, maxX, "x"),
    top,
    bottom: integer(p.bottom, top + 1, 239, "bottom"),
  };
}

const directions: readonly InputCommand[] = [
  { x: 1, y: 0, action: false },
  { x: -1, y: 0, action: false },
  { x: 0, y: -1, action: false },
  { x: 0, y: 1, action: false },
];

// Each graph edge is an actual physics tick. Falling is directional, and
// turning into a ladder uses precisely the same snap distance as gameplay.
export function reachablePoints(
  level: LevelDefinition,
  start: Point,
  ladderX = level.ladder.x,
): Point[] {
  const seed: PlayerState = spawnPlayer(1, start);
  const queue = [seed];
  const visited = new Set([start.y * 320 + start.x]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    for (const command of directions) {
      const next = move(queue[cursor], command, level, ladderX);
      const key = next.y * 320 + next.x;
      if (next.y > 239 || visited.has(key)) continue;
      visited.add(key);
      queue.push(next);
    }
  }
  return queue;
}
/** The matrix is authored in reading order. IDs retain the bottom-up brick coordinates. */
function construction(
  data: Record<string, unknown>,
  ground: Platform,
  platforms: Platform[],
) {
  const bounds = object(data.buildArea);
  const left = integer(bounds.left, 0, 320 - BRICK_WIDTH, "lewy brzeg strefy");
  const right = integer(
    bounds.right,
    left + BRICK_WIDTH,
    320,
    "prawy brzeg strefy",
  );
  const top = integer(
    bounds.top,
    0,
    ground.y - 2 * BRICK_HEIGHT,
    "górny brzeg strefy",
  );
  const bottom = integer(
    bounds.bottom,
    top + 2 * BRICK_HEIGHT,
    240,
    "dolny brzeg strefy",
  );
  const cols = (right - left) / BRICK_WIDTH;
  const rows = (bottom - top) / BRICK_HEIGHT;
  const decks = [ground, ...platforms];
  if (
    !Number.isInteger(cols) ||
    bottom !== ground.y ||
    rows !== decks.length * 2
  )
    fail(
      "obszar budowy wymaga pełnych kolumn i dwóch rzędów na każdej kondygnacji",
    );

  const pattern = list(data.blueprint, "obrys projektu");
  if (pattern.length !== rows)
    fail("wysokość obrysu nie odpowiada strefie budowy");
  const slots: BuildSlot[] = [];
  const blueprint: string[] = [];
  const holes: Point[] = [];
  for (let row = 0; row < rows; row++) {
    const floorY = bottom - Math.floor(row / 2) * 2 * BRICK_HEIGHT;
    if (
      row % 2 === 0 &&
      !decks.some((d) => d.y === floorY && d.left <= left && d.right >= right)
    )
      fail("brak podestu pod całą szerokością piętra na wysokości " + floorY);
    const line = pattern[rows - 1 - row];
    if (typeof line !== "string" || line.length !== cols || /[^#.o]/.test(line))
      fail("wiersz obrysu wymaga jednej pozycji #, o lub . na kolumnę");
    for (let col = 0; col < cols; col++) {
      const x = left + (col + 0.5) * BRICK_WIDTH;
      const y = bottom - (row + 0.5) * BRICK_HEIGHT;
      const id =
        "b" + String(row).padStart(2, "0") + String(col).padStart(2, "0");
      const supportId = row % 2 === 0 ? null : slots[slots.length - cols].id;
      slots.push({ id, x, y, floorY, supportId });
      if (line[col] === "#") {
        if (supportId !== null && !blueprint.includes(supportId))
          fail("drugi rząd obrysu nie ma cegły podparcia w tym samym piętrze");
        blueprint.push(id);
      }
      if (line[col] === "o") holes.push({ x, y });
    }
  }
  if (blueprint.length === 0) fail("pusty obrys budynku");
  return { slots, blueprint, holes };
}

/** Structural checks: cheap enough to run on every start of the game. */
export function parseLevel(value: unknown): LevelDefinition {
  const data = object(value);
  const ground = platform(data.ground);
  const platforms = list(data.platforms, "platformy").map(platform);
  const level: LevelDefinition = {
    id: name(data.id, "ID planszy"),
    name: name(data.name, "nazwy"),
    ground,
    platforms,
    ladder: ladder(data.ladder),
    stores: pair(data.stores, "magazyny"),
    spawns: pair(data.spawns, "spawny"),
    ...construction(data, ground, platforms),
    evacuation: platform(data.evacuation),
  };
  const surfaces = [level.ground, ...level.platforms];
  for (const [i, p] of surfaces.entries()) {
    if (
      surfaces
        .slice(i + 1)
        .some((q) => q.y === p.y && q.left <= p.right && q.right >= p.left)
    )
      fail("nakładające się platformy");
  }
  const stands = (p: Point) =>
    surfaces.some((s) => s.left <= p.x && p.x <= s.right && p.y === s.y);
  if (
    level.ground.left > 8 ||
    level.ground.right < 312 ||
    level.platforms.some((p) => p.y >= level.ground.y)
  )
    fail("nieciągłe podłoże lub platforma pod ziemią");
  if (level.spawns.some((p) => p.x < 8 || p.x > 312 || !stands(p)))
    fail("spawn poza platformą");
  if (
    level.stores.some((s) => s.y !== level.ground.y - 8) ||
    level.stores[0].x >= 160 ||
    level.stores[1].x <= 160
  )
    fail("magazyny powinny stać na dole po dwóch stronach");
  const rail = level.ladder;
  if (
    rail.bottom !== ground.y ||
    rail.top !== Math.min(...platforms.map((f) => f.y)) ||
    (rail.maxX - rail.minX) % BRICK_WIDTH !== 0 ||
    (rail.x - rail.minX) % BRICK_WIDTH !== 0 ||
    level.slots.some(
      (s) =>
        s.x < rail.minX ||
        s.x > rail.maxX ||
        (s.x - rail.minX) % BRICK_WIDTH !== 0,
    ) ||
    surfaces.some((f) => f.left > rail.minX || f.right < rail.maxX)
  ) {
    fail(
      "tor wspólnej drabiny musi łączyć wszystkie platformy i kolumny budowy",
    );
  }
  const zone = level.evacuation;
  if (
    !level.platforms.some(
      (p) => p.y === zone.y && p.left <= zone.left && p.right >= zone.right,
    )
  )
    fail("brak platformy ewakuacji");
  return level;
}

/** Proof by searching the movement graph; it runs at build time and in tests. */
export function proveReachable(level: LevelDefinition): LevelDefinition {
  const surfaces = [level.ground, ...level.platforms];
  const stands = (p: Point) =>
    surfaces.some((s) => s.left <= p.x && p.x <= s.right && p.y === s.y);
  const zone = level.evacuation;
  for (const spawn of level.spawns) {
    const reachable = reachablePoints(level, spawn);
    if (!reachable.some((p) => atPlanStation(p, level)))
      fail("nieosiągalna tablica projektu");
    if (
      !reachable.some(
        (p) => p.y === zone.y && p.x >= zone.left && p.x <= zone.right,
      )
    )
      fail("nieosiągalna ewakuacja");
    for (const slot of level.slots) {
      if (
        !reachable.some(
          (p) =>
            p.y === slot.floorY &&
            stands(p) &&
            distanceSquared(chest(p), slot) <= REACH ** 2,
        )
      )
        fail("nieosiągalne miejsce budowy na piętrze " + slot.floorY);
    }
    for (const store of level.stores) {
      if (
        !reachable.some((p) => distanceSquared(chest(p), store) <= REACH ** 2)
      )
        fail("nieosiągalny magazyn");
    }
  }
  return level;
}

export function validateLevel(value: unknown): LevelDefinition {
  return proveReachable(parseLevel(value));
}
