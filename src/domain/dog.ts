import { BRICK_WIDTH } from "./dimensions";
import type { DogState, LevelDefinition } from "./types";

const TRAVEL_TICKS = 60;
const PUSH_TICKS = 96;
const REST_TICKS = 1278;
export const INITIAL_DOG: DogState = {
  phase: "away",
  side: "left",
  remaining: 840,
};

export function advanceDog(dog: DogState, ladderX: number): DogState {
  if (dog.remaining > 1) return { ...dog, remaining: dog.remaining - 1 };
  switch (dog.phase) {
    case "away":
      return {
        ...dog,
        phase: "ladder-approach",
        targetX: ladderX,
        remaining: TRAVEL_TICKS,
      };
    case "ladder-approach":
      return { ...dog, phase: "ladder-push", remaining: PUSH_TICKS };
    case "ladder-push":
      return { ...dog, phase: "ladder-return", remaining: TRAVEL_TICKS };
    case "ladder-return":
      return {
        phase: "away",
        side: dog.side === "left" ? "right" : "left",
        remaining: REST_TICKS,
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

export function dogPose(level: LevelDefinition, dog: DogState) {
  if (dog.phase === "away") return null;
  const fromLeft = dog.side === "left";
  const direction = fromLeft ? 1 : -1;
  const outside = fromLeft ? level.ground.left - 20 : level.ground.right + 20;
  const besideLadder = dog.targetX - 12 * direction;
  const returning = dog.phase === "ladder-return";
  const approach = 1 - dog.remaining / TRAVEL_TICKS;
  const progress =
    dog.phase === "ladder-push" ? 1 : returning ? 1 - approach : approach;
  const lean =
    dog.phase === "ladder-push" && dog.remaining <= 12
      ? Math.round((12 - dog.remaining) / 4) * direction
      : 0;
  return {
    x: Math.round(outside + (besideLadder - outside) * progress + lean),
    y: level.ground.y,
    phase: dog.phase,
    facing: returning ? -direction : direction,
  };
}
