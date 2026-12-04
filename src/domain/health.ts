import { BRICK_WIDTH } from "./dimensions";
import { TICKS_PER_SECOND } from "./time";
import type { HazardState } from "./hazard-types";
import type {
  HitCause,
  LevelDefinition,
  PlayerId,
  PlayerState,
  Point,
} from "./types";

export const INVULNERABLE_TICKS = 90;
export const STUN_TICKS = 3 * TICKS_PER_SECOND;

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
    stunTicks: 0,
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

/** Lightning throws the builder down. The landing stuns them (see `move`). */
export function knockDown(player: PlayerState): PlayerState {
  return {
    ...player,
    carrying: false,
    invulnerableTicks: INVULNERABLE_TICKS,
    forcedFall: true,
    stunTicks: 0,
  };
}

/** A pallet pins the builder in place instead of throwing them down. */
export function stun(player: PlayerState): PlayerState {
  return {
    ...player,
    carrying: false,
    invulnerableTicks: INVULNERABLE_TICKS,
    stunTicks: STUN_TICKS,
  };
}

export function stunned(player: PlayerState): boolean {
  return player.forcedFall || player.stunTicks > 0;
}
