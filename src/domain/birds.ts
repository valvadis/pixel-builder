import { TICKS_PER_SECOND } from "./time";
import type { BirdFlockState, LevelDefinition, PlayerState } from "./types";

export const BIRD_ARRIVAL_TICKS = 128;
export const BIRD_DEPARTURE_TICKS = 42;
const PERCH_TICKS = 8 * TICKS_PER_SECOND;
const STARTLE_DISTANCE = 16;
const EDGE_INSET = 5;

export const INITIAL_BIRDS: BirdFlockState = {
  phase: "away",
  side: -1,
  remaining: 18 * TICKS_PER_SECOND,
};

export function birdPerch(
  level: LevelDefinition,
  side: BirdFlockState["side"],
) {
  const { left, right, y } = level.ground;
  return { x: side < 0 ? left + EDGE_INSET : right - EDGE_INSET, y };
}

export function advanceBirds(
  birds: BirdFlockState,
  level: LevelDefinition,
  players: readonly PlayerState[],
): BirdFlockState {
  if (
    birds.phase === "perched" ||
    (birds.phase === "arriving" && birds.remaining === 1)
  ) {
    const perch = birdPerch(level, birds.side);
    if (
      players.some(
        (player) =>
          player.active &&
          player.y === perch.y &&
          Math.abs(player.x - perch.x) <= STARTLE_DISTANCE,
      )
    )
      return { ...birds, phase: "leaving", remaining: BIRD_DEPARTURE_TICKS };
  }
  if (birds.remaining > 1) return { ...birds, remaining: birds.remaining - 1 };
  switch (birds.phase) {
    case "away":
      return { ...birds, phase: "arriving", remaining: BIRD_ARRIVAL_TICKS };
    case "arriving":
      return { ...birds, phase: "perched", remaining: PERCH_TICKS };
    case "perched":
      return { ...birds, phase: "leaving", remaining: BIRD_DEPARTURE_TICKS };
    case "leaving":
      return {
        phase: "away",
        side: birds.side === -1 ? 1 : -1,
        remaining: (birds.side === -1 ? 24 : 31) * TICKS_PER_SECOND,
      };
  }
}
