import { GameSession } from "../../src/application";
import {
  BRICK_WIDTH,
  atPlanStation,
  planStation,
  chest,
  closestSlot,
  distanceSquared,
  blockedWarehouse,
  IDLE,
  isAvailable,
  isBuildComplete,
  nearestRecoverable,
  move,
  NEUTRAL,
  REACH,
  spawnPlayer,
} from "../../src/domain";
import type {
  Axis,
  BuildSlot,
  Commands,
  CrewSize,
  GameState,
  InputCommand,
  LevelDefinition,
  PlayerState,
  Point,
} from "../../src/domain";

function direction(delta: number): Axis {
  return delta < 0 ? -1 : delta > 0 ? 1 : 0;
}

function walk(
  player: PlayerState,
  target: Point,
  ladderX: number,
): InputCommand {
  if (player.y === target.y)
    return { ...IDLE, x: direction(target.x - player.x) };
  if (Math.abs(player.x - ladderX) <= 4)
    return { ...IDLE, y: direction(target.y - player.y) };
  return { ...IDLE, x: direction(ladderX - player.x) };
}

/** Plan ordinary movement from the observed position of one builder. */
export function walkTo(level: LevelDefinition, from: Point, target: Point) {
  const segments: { command: InputCommand; ticks: number }[] = [];
  let feet = spawnPlayer(1, from);
  const seen = new Set<string>();
  while (feet.x !== target.x || feet.y !== target.y) {
    const key = feet.x + "," + feet.y;
    if (seen.has(key))
      throw new Error(
        "Cannot walk to " + target.x + "," + target.y + " from " + key,
      );
    seen.add(key);
    const command = walk(feet, target, level.ladder.x);
    const last = segments.at(-1);
    if (last && last.command.x === command.x && last.command.y === command.y)
      last.ticks++;
    else segments.push({ command, ticks: 1 });
    feet = move(feet, command, level);
  }
  return segments;
}

function steer(
  i: 0 | 1,
  state: GameState,
  level: LevelDefinition,
  previous: InputCommand,
): InputCommand {
  const p = state.players[i];
  if (!p.active || p.forcedFall) return IDLE;
  const partner = state.players[1 - i];
  const store = level.stores[blockedWarehouse(state.dog) === i ? 1 - i : i];
  const ladder = state.ladder;
  const dog = state.dog;
  const go = (target: Point) => {
    const command = walk(p, target, ladder.x);
    // Let a visitor try the wheels. A climber first
    // reaches a landing, then waits for the shove. Horizontal work continues.
    if (
      command.y &&
      (dog.phase === "ladder-approach" || dog.phase === "ladder-push") &&
      (p.y === level.ground.y || level.platforms.some((f) => f.y === p.y))
    )
      return IDLE;
    return command;
  };
  if (isBuildComplete(level, state.filled)) {
    const zone = level.evacuation;
    const midpoint = (zone.left + zone.right) / 2;
    const farSide = (worker: PlayerState) =>
      (worker.y === zone.y ? worker.x : ladder.x) <= midpoint
        ? zone.right
        : zone.left;
    if (!partner.active) return go({ x: midpoint, y: zone.y });
    const [first, second] = state.players;
    // Leave room for both helmets in the pickup shot. If the second worker is
    // already inside, move aside; otherwise let the first reach the far edge.
    const inside = p.y === zone.y && p.x >= zone.left && p.x <= zone.right;
    if (
      i === 1 &&
      !inside &&
      !(first.y === zone.y && first.x === farSide(second))
    )
      return IDLE;
    return go({ x: farSide(i === 0 ? second : first), y: zone.y });
  }
  const desired = new Set(level.blueprint);
  const installed = new Set(state.filled);
  const extra = level.slots.find(
    (s) => installed.has(s.id) && !desired.has(s.id),
  );
  const hasCorrect = state.filled.some((id) => desired.has(id));
  // P2 parks the ladder near the middle while P1 studies the plan. Later,
  // both workers route to wherever the crew or the dog last parked it.
  if (partner.active && i === 1 && !p.carrying && !hasCorrect) {
    const { minX, maxX } = level.ladder;
    const parking =
      minX + Math.floor((maxX - minX) / (2 * BRICK_WIDTH)) * BRICK_WIDTH;
    if (ladder.x < parking) {
      if (Math.abs(p.x - ladder.x) > 6)
        return go({ x: ladder.x, y: level.ground.y });
      return { ...IDLE, action: !previous.actionHeld, actionHeld: true, x: 1 };
    }
    if (ladder.heldBy === p.id) return IDLE;
  }
  // Leave one brick outside the design first. A teammate builds the first
  // correct brick while its author waits to reclaim and reuse the spare.
  const firstMistake = i === 0 && partner.active && !installed.size;
  if (partner.active && i === 1 && !installed.size) return IDLE;
  const pressed = !previous.actionHeld;
  const action = { ...IDLE, action: pressed, actionHeld: pressed };
  if (firstMistake && state.planPreviewTicks === 0) {
    return atPlanStation(p, level) ? action : go(planStation(level));
  }
  if (!p.carrying) {
    if (atPlanStation(p, level)) return go({ x: store.x, y: level.ground.y });
    if ((i === 0 || !partner.active) && extra) {
      if (partner.active && !hasCorrect) return IDLE;
      const target = nearestRecoverable(p, level, state.filled);
      if (target && !desired.has(target.id)) return action;
      return go({ x: extra.x, y: extra.floorY });
    }
    if (distanceSquared(chest(p), store) <= REACH ** 2) return action;
    return go({ x: store.x, y: level.ground.y });
  }
  const eligible = (slot: BuildSlot) =>
    firstMistake ? !desired.has(slot.id) : desired.has(slot.id);
  const nearby = closestSlot(p, level, state.filled, state.hazards.pallet);
  if (nearby && eligible(nearby)) return action;
  const available = level.slots.filter(
    (s) => eligible(s) && isAvailable(s, installed),
  );
  available.sort(
    (a, b) => b.y - a.y || Math.abs(store.x - a.x) - Math.abs(store.x - b.x),
  );
  const target = available[0];
  if (!target) {
    if (distanceSquared(chest(p), store) <= REACH ** 2) return action;
    return go({ x: store.x, y: level.ground.y });
  }
  return go({ x: target.x, y: target.floorY });
}

export function drive(
  state: GameState,
  level: LevelDefinition,
  previous: Commands = NEUTRAL,
): Commands {
  if (state.phase !== "playing" || state.evacuationTicks) return NEUTRAL;
  return [
    steer(0, state, level, previous[0]),
    steer(1, state, level, previous[1]),
  ];
}
export interface CommandRun {
  commands: Commands;
  ticks: number;
}
function record(
  session: GameSession,
  driver: (state: GameState, previous: Commands) => Commands,
  done: () => boolean,
): CommandRun[] {
  let previous: Commands = NEUTRAL;
  const runs: CommandRun[] = [];
  while (!done()) {
    if (session.state.phase !== "playing" || session.state.ticks > 60000)
      throw new Error("Campaign controller stuck on " + session.level.name);
    const commands = driver(session.state, previous);
    const last = runs.at(-1);
    if (
      last &&
      commands.every(
        (c, i) =>
          c.x === previous[i].x &&
          c.y === previous[i].y &&
          c.action === previous[i].action &&
          Boolean(c.actionHeld) === Boolean(previous[i].actionHeld),
      )
    )
      last.ticks++;
    else runs.push({ commands, ticks: 1 });
    session.tick(commands);
    previous = commands;
  }
  return runs;
}

function start(level: LevelDefinition, elapsed: number, crew: CrewSize) {
  const session = new GameSession([level]);
  session.start(0, crew);
  for (let n = 0; n < elapsed; n++) session.tick();
  return session;
}

export function planLevel(
  level: LevelDefinition,
  elapsed = 0,
  crew: CrewSize = 2,
): CommandRun[] {
  const session = start(level, elapsed, crew);
  return record(
    session,
    (state, prev) => drive(state, level, prev),
    () => session.state.phase === "levelComplete",
  );
}
