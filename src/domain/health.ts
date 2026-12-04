import { BRICK_WIDTH } from "./dimensions";
import type { HazardState } from "./hazard-types";
import type {
  HitCause,
  LevelDefinition,
  PlayerId,
  PlayerState,
  Point,
} from "./types";

export const INVULNERABLE_TICKS = 90;

export function spawnPlayer(
  id: PlayerId,
  point: Point,
  active = true,
): PlayerState {
  return {
    ...point,
    id,
    active,
    facing: id === 1 ? 1 : -1,
    carrying: false,
    invulnerableTicks: 0,
    forcedFall: false,
  };
}

export function hitAt(
  player: PlayerState,
  level: LevelDefinition,
  { pallet, storm }: HazardState,
  impact: boolean,
): HitCause | undefined {
  if (!player.active || player.invulnerableTicks > 0) return;
  if (
    impact &&
    pallet.phase === "down" &&
    player.y === pallet.floorY &&
    player.x >= pallet.leftX &&
    player.x < pallet.leftX + 2 * BRICK_WIDTH
  )
    return "pallet";
  if (storm.phase === "flash" && player.y <= level.ladder.top)
    return "lightning";
}

export function knockDown(player: PlayerState): PlayerState {
  return {
    ...player,
    carrying: false,
    invulnerableTicks: INVULNERABLE_TICKS,
    forcedFall: true,
  };
}
