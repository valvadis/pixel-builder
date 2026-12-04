import {
  initialHazards,
  advanceRetreat,
  parkedX,
  spawnPlayer,
  FLIGHT_TICKS,
  INITIAL_BIRDS,
  INITIAL_DOG,
  NEUTRAL,
  playTick,
  TICKS_PER_SECOND,
} from "../domain";
import type {
  Commands,
  GameEvent,
  GameState,
  LevelDefinition,
  Phase,
  CrewSize,
} from "../domain";

const STEP_MS = 1000 / TICKS_PER_SECOND;
function initial(
  level: LevelDefinition,
  levelIndex: number,
  phase: Phase,
  crew: CrewSize = 2,
): GameState {
  return {
    phase,
    birds: INITIAL_BIRDS,
    holdTicks: [0, 0],
    dog: INITIAL_DOG,
    ladder: { x: level.ladder.x, heldBy: null },
    hazards: initialHazards(),
    levelIndex,
    ticks: 0,
    evacuationTicks: 0,
    planPreviewTicks: 0,
    filled: [],
    players: [
      spawnPlayer(1, level.spawns[0]),
      spawnPlayer(2, level.spawns[1], crew === 2),
    ],
  };
}

export class GameSession {
  private snapshot: GameState;
  private accumulator = 0;
  private actions = [false, false];
  private largestCrew: CrewSize = 1;

  constructor(private readonly campaign: readonly LevelDefinition[]) {
    if (!campaign.length)
      throw new Error("Kampania wymaga co najmniej jednej planszy.");
    this.snapshot = initial(campaign[0], 0, "menu");
  }
  get levels(): readonly LevelDefinition[] {
    return this.campaign;
  }
  get state(): GameState {
    return this.snapshot;
  }
  get level(): LevelDefinition {
    return this.campaign[this.snapshot.levelIndex];
  }
  get timedCrew(): CrewSize {
    return this.largestCrew;
  }
  private clearFrame() {
    this.accumulator = 0;
    this.actions = [false, false];
  }
  private load(index: number, phase: Phase, crew: CrewSize = 2) {
    this.clearFrame();
    this.largestCrew = phase === "playing" ? crew : 1;
    this.snapshot = initial(this.campaign[index], index, phase, crew);
  }
  start(levelIndex = 0, crew: CrewSize = 2) {
    if (this.state.phase !== "menu") return;
    if (
      !Number.isInteger(levelIndex) ||
      levelIndex < 0 ||
      levelIndex >= this.levels.length
    )
      throw new RangeError("Wybrany poziom nie istnieje.");
    this.load(levelIndex, "playing", crew);
  }
  menu() {
    this.load(0, "menu");
  }
  pause() {
    if (this.state.phase === "playing") {
      this.clearFrame();
      this.snapshot = { ...this.state, phase: "paused", holdTicks: [0, 0] };
    }
  }
  resume() {
    if (this.state.phase === "paused")
      this.snapshot = { ...this.state, phase: "playing" };
  }
  setCrew(crew: CrewSize) {
    const state = this.state;
    const active = crew === 2;
    if (state.phase !== "paused" || state.players[1].active === active) return;
    // Once the second builder joins, the mission counts as a two-player run.
    if (active) this.largestCrew = 2;
    const [first] = state.players;
    const spawn = state.evacuationTicks ? first : this.level.spawns[1];
    this.snapshot = {
      ...state,
      players: [first, spawnPlayer(2, spawn, active)],
      ladder:
        state.ladder.heldBy === 2
          ? { x: parkedX(state.ladder.x, this.level.ladder), heldBy: null }
          : state.ladder,
    };
  }
  tick(commands: Commands = NEUTRAL): GameEvent[] {
    if (this.state.phase !== "playing") return [];
    if (!this.state.evacuationTicks) {
      const result = playTick(this.state, commands, this.level);
      this.snapshot = result.state;
      return result.events;
    }
    // The site is secured while the helicopter and any fleeing thief leave.
    const evacuationTicks = this.state.evacuationTicks + 1;
    const complete = evacuationTicks === FLIGHT_TICKS;
    this.snapshot = {
      ...this.state,
      evacuationTicks,
      hazards: advanceRetreat(this.state.hazards),
      planPreviewTicks: Math.max(0, this.state.planPreviewTicks - 1),
      phase: complete ? "levelComplete" : "playing",
    };
    if (!complete) return [];
    return [{ type: "complete" }];
  }
  advance(deltaMs: number, commands: Commands): GameEvent[] {
    if (this.state.phase !== "playing") return [];
    this.accumulator = Math.min(
      5 * STEP_MS,
      this.accumulator + Math.max(0, deltaMs),
    );
    for (const i of [0, 1] as const) this.actions[i] ||= commands[i].action;
    const events: GameEvent[] = [];
    while (this.accumulator + 1e-8 >= STEP_MS) {
      const pair: Commands = [
        { ...commands[0], action: this.actions[0] },
        { ...commands[1], action: this.actions[1] },
      ];
      this.actions = [false, false];
      events.push(...this.tick(pair));
      this.accumulator = Math.max(0, this.accumulator - STEP_MS);
    }
    return events;
  }
}
