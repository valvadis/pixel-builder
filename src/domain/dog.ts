import { BRICK_WIDTH } from "./dimensions";
import type { DogState, LevelDefinition, Point } from "./types";

export const DOG_SIT_TICKS = 210;
export const DOG_WARNING_TICKS = 60;
const TRAVEL_TICKS = 24;
const DOOR_DISTANCE = 12;
const BETWEEN_VISITS_TICKS = 1236;
const LADDER_DELAY = 222;
const LADDER_TRAVEL = 60;
export const DOG_LADDER_PUSH_TICKS = 96;
export const INITIAL_DOG: DogState = {
  phase: "away",
  side: "left",
  remaining: 360 - DOG_WARNING_TICKS,
};

export function blockedWarehouse(dog: DogState): 0 | 1 | undefined {
  if (
    dog.phase !== "approaching" &&
    dog.phase !== "sitting" &&
    dog.phase !== "leaving"
  )
    return;
  return dog.side === "left" ? 0 : 1;
}

export function dogSpot(
  level: LevelDefinition,
  side: DogState["side"],
): number {
  return side === "left"
    ? level.stores[0].x + DOOR_DISTANCE
    : level.stores[1].x - DOOR_DISTANCE;
}

export function advanceDog(
  dog: DogState,
  level: LevelDefinition,
  ladderX: number,
): DogState {
  if (dog.remaining > 1) return { ...dog, remaining: dog.remaining - 1 };
  switch (dog.phase) {
    case "away":
      return {
        ...dog,
        phase: "warning",
        targetX: dogSpot(level, dog.side),
        remaining: DOG_WARNING_TICKS,
      };
    case "warning":
      return { ...dog, phase: "approaching", remaining: TRAVEL_TICKS };
    case "approaching":
      return { ...dog, phase: "sitting", remaining: DOG_SIT_TICKS };
    case "sitting":
      return { ...dog, phase: "leaving", remaining: TRAVEL_TICKS };
    case "leaving":
      return { phase: "resting", side: dog.side, remaining: LADDER_DELAY };
    case "resting":
      return {
        ...dog,
        phase: "ladder-approach",
        targetX: ladderX,
        remaining: LADDER_TRAVEL,
      };
    case "ladder-approach":
      return { ...dog, phase: "ladder-push", remaining: DOG_LADDER_PUSH_TICKS };
    case "ladder-push":
      return { ...dog, phase: "ladder-return", remaining: LADDER_TRAVEL };
    case "ladder-return":
      return {
        phase: "away",
        side: dog.side === "left" ? "right" : "left",
        remaining:
          BETWEEN_VISITS_TICKS -
          DOG_WARNING_TICKS -
          LADDER_DELAY -
          2 * LADDER_TRAVEL -
          DOG_LADDER_PUSH_TICKS,
      };
  }
}

export function dogShove(
  dog: DogState,
  level: LevelDefinition,
  ladderX: number,
): number {
  if (dog.phase !== "ladder-return" || dog.targetX !== ladderX) return ladderX;
  const { minX, maxX } = level.ladder;
  const dx = dog.side === "left" ? BRICK_WIDTH : -BRICK_WIDTH;
  const next = ladderX + dx;
  return next >= minX && next <= maxX ? next : ladderX;
}

export interface DogPose extends Point {
  readonly phase: Exclude<DogState["phase"], "away" | "resting">;
  readonly facing: -1 | 1;
}

export function dogPose(level: LevelDefinition, dog: DogState): DogPose | null {
  if (!("targetX" in dog)) return null;
  const left = dog.side === "left";
  const direction = left ? 1 : -1;
  const door = level.stores[left ? 0 : 1].x;
  let x = dog.targetX;
  const fromLadder = dog.phase === "ladder-return";
  if (
    dog.phase === "ladder-approach" ||
    dog.phase === "ladder-push" ||
    fromLadder
  )
    x -= 12 * direction;
  if (dog.phase === "ladder-push" && dog.remaining <= 12)
    x += Math.round((12 - dog.remaining) / 4) * direction;
  const travel =
    dog.phase === "ladder-approach" || fromLadder
      ? LADDER_TRAVEL
      : TRAVEL_TICKS;
  if (dog.phase === "warning") x = door;
  if (dog.phase === "approaching" || dog.phase === "ladder-approach")
    x = door + (x - door) * (1 - dog.remaining / travel);
  const returning = dog.phase === "leaving" || fromLadder;
  if (returning) x = door + (x - door) * (dog.remaining / travel);
  return {
    x: Math.round(x),
    y: level.ground.y,
    phase: dog.phase,
    facing: returning ? (left ? -1 : 1) : direction,
  };
}
