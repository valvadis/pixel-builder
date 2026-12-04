import { stunned } from "./health";
import { onFloor } from "./movement";
import { BRICK_WIDTH } from "./dimensions";
import type {
  Commands,
  GameState,
  Ladder,
  LadderState,
  LevelDefinition,
} from "./types";

export const GRIP_REACH = 8;
export const GRIP_HOLD_TICKS = 12;
export function parkedX(x: number, rail: Ladder): number {
  const column =
    rail.minX + Math.round((x - rail.minX) / BRICK_WIDTH) * BRICK_WIDTH;
  return Math.max(rail.minX, Math.min(rail.maxX, column));
}

/** Someone standing on a deck can release the ladder and walk to its new
 * position. Someone between decks needs the rungs even with neutral input. */
export function ladderOccupied(
  state: GameState,
  commands: Commands,
  level: LevelDefinition,
): boolean {
  const x = state.ladder.x,
    { top, bottom } = level.ladder;
  return state.players.some((p, i) => {
    if (
      !p.active ||
      stunned(p) ||
      Math.abs(p.x - x) > 4 ||
      p.y < top ||
      p.y > bottom
    )
      return false;
    if (!onFloor(p, level)) return true;
    const direction = commands[i].y;
    return (direction < 0 && p.y > top) || (direction > 0 && p.y < bottom);
  });
}

/** Defer a still press only at a usable handle. Releasing it performs the
 * ordinary interaction once; a horizontal drag or a long press claims the wheels.
 * A press that already performed an interaction (e.g. placing a brick) is spent
 * (held = -1) until released, so it can neither repeat on release nor grip. */
export function handlePress(
  state: GameState,
  commands: Commands,
  level: LevelDefinition,
  i: 0 | 1,
) {
  const p = state.players[i],
    c = commands[i],
    prior = state.holdTicks[i];
  const atHandle =
    p.active &&
    !stunned(p) &&
    !p.carrying &&
    p.y === level.ground.y &&
    Math.abs(state.ladder.x - p.x) <= GRIP_REACH;
  if (c.actionHeld && atHandle && (c.action || prior >= 0)) {
    const held = c.x
      ? GRIP_HOLD_TICKS
      : Math.min(GRIP_HOLD_TICKS, Math.max(0, prior) + 1);
    return { held, action: false };
  }
  const action =
    c.action || (!c.actionHeld && prior > 0 && prior < GRIP_HOLD_TICKS);
  return { held: c.actionHeld && (action || prior < 0) ? -1 : 0, action };
}

export function handleLadder(
  state: GameState,
  commands: Commands,
  level: LevelDefinition,
  occupied: boolean,
  holdTicks: readonly [number, number],
): LadderState {
  const current = state.ladder,
    rail = level.ladder;
  // A holder keeps the handle until release. Simultaneous new grips go to P1.
  if (current.heldBy && !commands[current.heldBy - 1].actionHeld)
    return { x: parkedX(current.x, rail), heldBy: null };
  const holder =
    current.heldBy ??
    state.players.find((_p, i) => holdTicks[i] >= GRIP_HOLD_TICKS)?.id;
  if (!holder) return current;
  const x = occupied
    ? current.x
    : Math.max(
        rail.minX,
        Math.min(rail.maxX, current.x + commands[holder - 1].x * 2),
      );
  return { x, heldBy: holder };
}
