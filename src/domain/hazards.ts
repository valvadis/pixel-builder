import { BRICK_WIDTH, WORLD_WIDTH } from "./dimensions";
import type {
  HazardEvent,
  HazardState,
  PalletState,
  PalletTarget,
  PranksterState,
  StormState,
} from "./hazard-types";
import type { BuildSlot, LevelDefinition } from "./types";

export interface Chaser {
  readonly x: number;
  readonly direction: -1 | 1;
}

const PRANK_RUN = 60;
const PRANK_WARNING = 96;
const PRANK_REST = 1500;
/** The thief only notices builders walking at him from within a third of the screen. */
export const THIEF_SIGHT = WORLD_WIDTH / 3;
export const PALLET_WARNING = 75;
export const PALLET_LIFT = 30;
const PALLET_REST = 1030;
const PALLET_WIDTH = 2 * BRICK_WIDTH;
export const STORM_WARNING = 120;
export const LIGHTNING_FLASH = 12;
const STORM_REST = 3300;

export function initialHazards(): HazardState {
  return {
    prankster: {
      phase: "away",
      remaining: 2556,
      direction: -1,
      anchorX: 0,
      visit: 0,
    },
    pallet: { phase: "away", remaining: 240, visit: 0 },
    storm: { phase: "away", remaining: 3000 },
  };
}

export function advanceRetreat(hazards: HazardState): HazardState {
  const { prankster } = hazards;
  if (!prankster.carrying) return hazards;
  return {
    ...hazards,
    prankster:
      prankster.remaining > 1
        ? { ...prankster, remaining: prankster.remaining - 1 }
        : initialHazards().prankster,
  };
}

function entranceX(
  level: LevelDefinition,
  direction: PranksterState["direction"],
) {
  return direction === 1 ? level.ground.left - 20 : level.ground.right + 20;
}

export function pranksterPose(level: LevelDefinition, prank: PranksterState) {
  if (prank.phase === "away") return null;
  const outside = entranceX(level, prank.direction);
  const atTarget = prank.escape?.x ?? prank.anchorX - 10 * prank.direction;
  const progress =
    prank.phase === "warning"
      ? 1
      : prank.phase === "approaching"
        ? 1 - prank.remaining / PRANK_RUN
        : prank.remaining / (prank.escape?.ticks ?? PRANK_RUN);
  return {
    x: Math.round(outside + (atTarget - outside) * progress),
    y: level.ground.y,
    facing: prank.phase === "leaving" ? -prank.direction : prank.direction,
  };
}

function advancePrankster(
  prank: PranksterState,
  level: LevelDefinition,
  filled: readonly string[],
  chasers: readonly Chaser[],
  events: HazardEvent[],
): PranksterState {
  const leave: PranksterState = {
    ...prank,
    phase: "leaving",
    remaining: PRANK_RUN,
  };
  if (chasers.length && !prank.escape) {
    const pose = pranksterPose(level, prank);
    if (
      pose &&
      pose.x >= level.ground.left &&
      pose.x <= level.ground.right &&
      chasers.some(
        ({ x, direction }) =>
          Math.abs(pose.x - x) <= THIEF_SIGHT &&
          (pose.x === x || Math.sign(pose.x - x) === direction),
      )
    ) {
      const distance = Math.abs(pose.x - entranceX(level, prank.direction));
      const ticks = Math.max(10, Math.ceil(distance / 6));
      return { ...leave, remaining: ticks, escape: { x: pose.x, ticks } };
    }
  }
  if (prank.remaining > 1) return { ...prank, remaining: prank.remaining - 1 };
  const reverse = prank.direction === 1 ? -1 : 1;
  switch (prank.phase) {
    case "away": {
      const bricks = level.slots.filter(
        (slot) => slot.floorY === level.ground.y && filled.includes(slot.id),
      );
      if (!bricks.length) return { ...prank, remaining: PRANK_REST };
      const target = bricks[prank.visit % bricks.length];
      return {
        ...prank,
        phase: "approaching",
        remaining: PRANK_RUN,
        anchorX: target.x,
        brickId: target.id,
      };
    }
    case "approaching":
      events.push({ type: "prank-warning" });
      return { ...prank, phase: "warning", remaining: PRANK_WARNING };
    case "warning":
      if (prank.brickId) {
        events.push({ type: "brick-theft", slot: prank.brickId });
      }
      return leave;
    case "leaving":
      return {
        phase: "away",
        direction: reverse,
        remaining: PRANK_REST,
        anchorX: 0,
        visit: prank.visit + 1,
      };
  }
}

export function blockedByPallet(slot: BuildSlot, pallet: PalletState): boolean {
  return pallet.phase === "down" && pallet.slotIds.includes(slot.id);
}

function nearLadder(leftX: number, ladderX: number): boolean {
  return leftX < ladderX + 7 && leftX + PALLET_WIDTH > ladderX - 7;
}

function selectTarget(
  level: LevelDefinition,
  ladderX: number,
  visit: number,
  filled: readonly string[],
) {
  const mounted = new Set(filled);
  const lower = level.slots.filter(
    (s) =>
      s.supportId === null && s.floorY < level.ground.y && !mounted.has(s.id),
  );
  const targets: PalletTarget[] = [];
  for (const slot of lower) {
    const leftX = slot.x - BRICK_WIDTH / 2;
    // Keep the entire vertical cable corridor outside the helipad.
    if (
      nearLadder(leftX, ladderX) ||
      (leftX <= level.evacuation.right &&
        leftX + PALLET_WIDTH >= level.evacuation.left)
    )
      continue;
    const neighbor = lower.find(
      (s) => s.floorY === slot.floorY && s.x === slot.x + BRICK_WIDTH,
    );
    if (neighbor)
      targets.push({
        leftX,
        floorY: slot.floorY,
        slotIds: [slot.id, neighbor.id],
      });
  }
  if (targets.length) return targets[(visit * 17) % targets.length];
}

function advancePallet(
  pallet: PalletState,
  level: LevelDefinition,
  ladderX: number,
  filled: readonly string[],
  events: HazardEvent[],
): PalletState {
  const rest: PalletState = {
    phase: "away",
    remaining: PALLET_REST,
    visit: pallet.visit + 1,
  };
  if (pallet.phase !== "away") {
    if (nearLadder(pallet.leftX, ladderX)) return rest;
    if (
      pallet.phase === "warning" &&
      pallet.slotIds.some((id) => filled.includes(id))
    )
      return rest;
  }
  if (pallet.remaining > 1)
    return { ...pallet, remaining: pallet.remaining - 1 };
  switch (pallet.phase) {
    case "away": {
      const target = selectTarget(level, ladderX, pallet.visit, filled);
      if (!target) return rest;
      events.push({ type: "pallet-warning" });
      return {
        ...target,
        phase: "warning",
        visit: pallet.visit,
        remaining: PALLET_WARNING,
      };
    }
    case "warning":
      events.push({ type: "pallet-down" });
      return { ...pallet, phase: "down", remaining: 150 };
    case "down":
      return { ...pallet, phase: "lifting", remaining: PALLET_LIFT };
    case "lifting":
      return rest;
  }
}

export function advanceHazards(
  hazards: HazardState,
  level: LevelDefinition,
  ladderX: number,
  filled: readonly string[] = [],
  chasers: readonly Chaser[] = [],
) {
  const events: HazardEvent[] = [];
  const prankster = advancePrankster(
    hazards.prankster,
    level,
    filled,
    chasers,
    events,
  );
  const pallet = advancePallet(hazards.pallet, level, ladderX, filled, events);
  const storm = advanceStorm(hazards.storm, events);
  return {
    hazards: { prankster, pallet, storm },
    events,
  };
}

function advanceStorm(storm: StormState, events: HazardEvent[]): StormState {
  if (storm.remaining > 1) return { ...storm, remaining: storm.remaining - 1 };
  switch (storm.phase) {
    case "away":
      events.push({ type: "storm-warning" });
      return { phase: "warning", remaining: STORM_WARNING };
    case "warning":
      events.push({ type: "lightning" });
      return { phase: "flash", remaining: LIGHTNING_FLASH };
    case "flash":
      return { phase: "away", remaining: STORM_REST };
  }
}
