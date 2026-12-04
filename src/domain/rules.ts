import { hitAt, knockDown, stun, stunned } from "./health";
import { BRICK_WIDTH } from "./dimensions";
import { move, onFloor, worldX } from "./movement";
import { handlePress, handleLadder, ladderOccupied, parkedX } from "./ladder";
import {
  advanceHazards,
  advanceRetreat,
  blockedByPallet,
  initialHazards,
} from "./hazards";
import type { PalletState } from "./hazard-types";
import { advanceDog, dogShove, INITIAL_DOG } from "./dog";
import { advanceBirds } from "./birds";
import type {
  BuildSlot,
  Commands,
  GameEvent,
  GameState,
  LevelDefinition,
  PlayerState,
  Point,
} from "./types";

export const REACH = 16;
export const FLIGHT_TICKS = 60;
export const PLAN_PREVIEW_TICKS = 360;
/** Builders standing right beside the helipad still board the helicopter. */
export const BOARDING_MARGIN = BRICK_WIDTH;

export function atHelipad(
  player: PlayerState,
  level: LevelDefinition,
): boolean {
  const zone = level.evacuation;
  return (
    player.y === zone.y &&
    player.x >= zone.left - BOARDING_MARGIN &&
    player.x <= zone.right + BOARDING_MARGIN
  );
}

export function planStation(level: LevelDefinition): Point {
  return {
    x: Math.max(level.ground.left, level.stores[0].x - 24),
    y: level.ground.y,
  };
}

export function atPlanStation(player: Point, level: LevelDefinition): boolean {
  const station = planStation(level);
  return player.y === station.y && Math.abs(player.x - station.x) <= 6;
}

export function distanceSquared(a: Point, b: Point): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

export function chest(feet: Point): Point {
  return { x: feet.x, y: feet.y - 8 };
}

export function isAvailable(
  slot: BuildSlot,
  installed: ReadonlySet<string>,
): boolean {
  return (
    !installed.has(slot.id) &&
    (slot.supportId === null || installed.has(slot.supportId))
  );
}

export function buildProgress(
  level: LevelDefinition,
  filled: readonly string[],
): number {
  const installed = new Set(filled);
  return level.blueprint.reduce(
    (count, id) => count + Number(installed.has(id)),
    0,
  );
}

export function isBuildComplete(
  level: LevelDefinition,
  filled: readonly string[],
): boolean {
  return (
    filled.length === level.blueprint.length &&
    buildProgress(level, filled) === level.blueprint.length
  );
}

function nearestOnDeck(
  player: PlayerState,
  level: LevelDefinition,
  eligible: (slot: BuildSlot) => boolean,
): BuildSlot | undefined {
  if (!player.active || stunned(player) || !onFloor(player, level))
    return undefined;
  const point = chest(player);
  let nearest: BuildSlot | undefined;
  let best = REACH ** 2;
  for (const slot of level.slots) {
    if (slot.floorY !== player.y) continue;
    const d = distanceSquared(slot, point);
    if (d > best || !eligible(slot)) continue;
    if (!nearest || d < best || slot.id < nearest.id) {
      nearest = slot;
      best = d;
    }
  }
  return nearest;
}

export function closestSlot(
  player: PlayerState,
  level: LevelDefinition,
  filled: readonly string[],
  pallet?: PalletState,
): BuildSlot | undefined {
  if (isBuildComplete(level, filled)) return undefined;
  const installed = new Set(filled);
  return nearestOnDeck(
    player,
    level,
    (slot) =>
      isAvailable(slot, installed) &&
      (!pallet || !blockedByPallet(slot, pallet)),
  );
}

export function nearestRecoverable(
  player: PlayerState,
  level: LevelDefinition,
  filled: readonly string[],
): BuildSlot | undefined {
  if (!filled.length) return undefined;
  const installed = new Set(filled);
  const supporting = new Set(
    level.slots.filter((s) => installed.has(s.id)).map((s) => s.supportId),
  );
  return nearestOnDeck(
    player,
    level,
    (slot) => installed.has(slot.id) && !supporting.has(slot.id),
  );
}

/** Builders walking along the ground, with the direction of their step. */
function chasers(
  before: readonly PlayerState[],
  after: readonly PlayerState[],
  level: LevelDefinition,
) {
  return after.flatMap((p, i) =>
    p.active &&
    !stunned(p) &&
    p.y === level.ground.y &&
    before[i].y === level.ground.y &&
    p.x !== before[i].x
      ? [{ x: p.x, direction: Math.sign(p.x - before[i].x) as -1 | 1 }]
      : [],
  );
}

export function playTick(
  state: GameState,
  commands: Commands,
  level: LevelDefinition,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const ticks = state.ticks + 1;
  const wasReady = isBuildComplete(level, state.filled);
  const presses = [
    handlePress(state, commands, level, 0),
    handlePress(state, commands, level, 1),
  ];
  const holdTicks: [number, number] = [presses[0].held, presses[1].held];
  // An off-column ladder is rolling. It cannot admit a new climber before parking.
  const occupied =
    parkedX(state.ladder.x, level.ladder) === state.ladder.x &&
    ladderOccupied(state, commands, level);
  let ladder = handleLadder(state, commands, level, occupied, holdTicks);
  let dog = wasReady ? INITIAL_DOG : advanceDog(state.dog, ladder.x);
  const climbX = parkedX(ladder.x, level.ladder) === ladder.x ? ladder.x : null;
  const moveOne = (i: 0 | 1): PlayerState => {
    const p = state.players[i],
      input = commands[i];
    if (ladder.heldBy === p.id)
      return {
        ...p,
        x: worldX(p.x + ladder.x - state.ladder.x),
        facing: input.x || p.facing,
      };
    return move(p, input, level, climbX);
  };
  const players: [PlayerState, PlayerState] = [moveOne(0), moveOne(1)];
  const shoveX =
    state.dog.phase === "ladder-push" && ladder.heldBy === null
      ? dogShove(dog, level, ladder.x)
      : ladder.x;
  const visitors: ReturnType<typeof advanceHazards> = wasReady
    ? { hazards: advanceRetreat(state.hazards), events: [] }
    : advanceHazards(
        state.hazards,
        level,
        shoveX,
        state.filled,
        chasers(state.players, players, level),
      );
  let hazards = visitors.hazards;
  const impact = visitors.events.some((e) => e.type === "pallet-down");
  const hurt = [false, false];
  for (const i of [0, 1] as const) {
    const before = state.players[i],
      after = players[i];
    const cause = hitAt(after, level, hazards, impact);
    if (cause) {
      players[i] = cause === "pallet" ? stun(after) : knockDown(after);
      hurt[i] = true;
      holdTicks[i] = 0;
      events.push({ type: "hurt", player: before.id, cause });
    } else if (before.invulnerableTicks) {
      players[i] = {
        ...after,
        invulnerableTicks: before.invulnerableTicks - 1,
      };
    }
  }
  let { filled } = state;
  let planPreviewTicks = Math.max(0, state.planPreviewTicks - 1);
  for (const i of [0, 1] as const) {
    const p = players[i];
    if (
      !presses[i].action ||
      !p.active ||
      stunned(p) ||
      stunned(state.players[i]) ||
      hurt[i] ||
      p.id === ladder.heldBy
    )
      continue;
    if (atPlanStation(p, level)) {
      planPreviewTicks = PLAN_PREVIEW_TICKS;
      continue;
    }
    if (p.carrying !== state.players[i].carrying) continue;
    const mate = i === 0 ? 1 : 0;
    const store = level.stores.some(
      (s) => distanceSquared(chest(p), s) <= REACH ** 2,
    );
    if (!p.carrying) {
      const target = nearestRecoverable(p, level, state.filled);
      if (target) {
        // Both builders see the wall at the start of this tick. A competing
        // removal or new supporting load can invalidate the selected brick.
        if (
          filled !== state.filled &&
          nearestRecoverable(p, level, filled)?.id !== target.id
        )
          continue;
        filled = filled.filter((id) => id !== target.id);
        players[i] = { ...p, carrying: true };
        events.push({ type: "recover", player: p.id, slot: target.id });
      } else if (store) {
        players[i] = { ...p, carrying: true };
        events.push({ type: "pickup", player: p.id });
      }
      continue;
    }
    // A simultaneous request for a slot already claimed this tick keeps its brick.
    const intended = closestSlot(p, level, state.filled, hazards.pallet);
    if (intended && filled.includes(intended.id)) continue;
    const slot =
      filled === state.filled
        ? intended
        : closestSlot(p, level, filled, hazards.pallet);
    if (slot) {
      filled = [...filled, slot.id];
      events.push({ type: "build", player: p.id, slot: slot.id });
    } else if (
      players[mate].active &&
      !hurt[mate] &&
      !stunned(players[mate]) &&
      players[mate].id !== ladder.heldBy &&
      !players[mate].carrying &&
      distanceSquared(p, players[mate]) <= REACH ** 2
    ) {
      players[mate] = { ...players[mate], carrying: true };
      events.push({ type: "pass", player: p.id });
    } else if (store) {
      events.push({ type: "return", player: p.id });
    } else continue;
    players[i] = { ...p, carrying: false };
  }
  const crewReady =
    filled === state.filled ? wasReady : isBuildComplete(level, filled);
  // Both workers act first, so they can recover the target or finish the wall.
  const attempt = crewReady
    ? undefined
    : visitors.events.find((event) => event.type === "brick-theft");
  const theft = attempt && filled.includes(attempt.slot) ? attempt : undefined;
  if (theft) {
    filled = filled.filter((id) => id !== theft.slot);
    hazards = {
      ...hazards,
      prankster: { ...hazards.prankster, carrying: true },
    };
  }
  // Stealing a surplus brick can produce the exact outline, just like recovery.
  const ready =
    crewReady || (theft !== undefined && isBuildComplete(level, filled));
  if (ready) {
    dog = INITIAL_DOG;
    if (!wasReady) {
      const { prankster } = hazards;
      hazards = initialHazards();
      if (prankster.carrying) hazards = { ...hazards, prankster };
      if (theft) events.push(theft);
      events.push({ type: "ready" });
    }
  }
  if (!ready) {
    if (shoveX !== ladder.x) {
      for (const i of [0, 1] as const) {
        const p = players[i];
        if (p.active && Math.abs(p.x - ladder.x) <= 4 && !onFloor(p, level))
          players[i] = { ...p, forcedFall: true };
      }
      ladder = { ...ladder, x: shoveX };
      events.push({ type: "ladder-shove" });
    }
    for (const event of visitors.events) {
      if (event.type === "brick-theft" && event !== theft) continue;
      events.push(event);
    }
  }
  const boarding =
    ready && players.every((p) => !p.active || atHelipad(p, level));
  if (boarding) events.push({ type: "evacuating" });
  return {
    state: {
      ...state,
      birds: advanceBirds(state.birds, level, players),
      holdTicks,
      dog,
      hazards,
      ladder,
      players,
      filled,
      ticks,
      evacuationTicks: boarding ? 1 : 0,
      planPreviewTicks,
    },
    events,
  };
}
