import { STUN_TICKS } from "./health";
import type {
  InputCommand,
  LevelDefinition,
  PlayerState,
  Point,
} from "./types";

export function onFloor(point: Point, level: LevelDefinition): boolean {
  return (
    point.y === level.ground.y ||
    level.platforms.some(
      (f) => f.y === point.y && point.x >= f.left && point.x <= f.right,
    )
  );
}
export function worldX(x: number): number {
  return Math.max(8, Math.min(312, x));
}

export function move(
  player: PlayerState,
  input: InputCommand,
  level: LevelDefinition,
  ladderX: number | null = level.ladder.x,
): PlayerState {
  if (!player.active) return player;
  if (player.forcedFall) {
    const y = Math.min(level.ground.y, player.y + 3);
    const landed = y === level.ground.y;
    return {
      ...player,
      y,
      forcedFall: !landed,
      stunTicks: landed ? STUN_TICKS : 0,
    };
  }
  if (player.stunTicks > 0)
    return { ...player, stunTicks: player.stunTicks - 1 };
  const facing = input.x || player.facing;
  const { top, bottom } = level.ladder;
  const onRung =
    ladderX !== null &&
    Math.abs(ladderX - player.x) <= 4 &&
    player.y >= top &&
    player.y <= bottom;
  if (onRung && input.y && (input.y < 0 ? player.y > top : player.y < bottom)) {
    return {
      ...player,
      x: ladderX,
      y: Math.min(bottom, Math.max(top, player.y + input.y * 2)),
      facing,
    };
  }
  const x = worldX(player.x + 2 * input.x);
  const restingOnLadder = onRung && Math.abs(x - ladderX) <= 4;
  let y = player.y;
  if (!restingOnLadder) {
    y += 3;
    for (const p of [level.ground, ...level.platforms]) {
      if (x >= p.left && x <= p.right && p.y >= player.y && p.y < y) y = p.y;
    }
  }
  return { ...player, x, y, facing };
}
