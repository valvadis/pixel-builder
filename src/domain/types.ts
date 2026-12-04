import type { HazardEvent, HazardState } from "./hazard-types";
export type Axis = -1 | 0 | 1;
export type CrewSize = 1 | 2;
export type HitCause = "pallet" | "lightning";
export type PlayerId = 1 | 2;
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Platform {
  readonly left: number;
  readonly right: number;
  readonly y: number;
}
export interface Ladder {
  readonly minX: number;
  readonly maxX: number;
  readonly x: number;
  readonly top: number;
  readonly bottom: number;
}
export interface BuildSlot extends Point {
  readonly id: string;
  readonly floorY: number;
  readonly supportId: string | null;
}
export interface LevelDefinition {
  readonly id: string;
  readonly name: string;
  readonly ground: Platform;
  readonly platforms: readonly Platform[];
  readonly ladder: Ladder;
  readonly stores: readonly [Point, Point];
  readonly spawns: readonly [Point, Point];
  readonly slots: readonly BuildSlot[];
  readonly blueprint: readonly string[];
  readonly holes: readonly Point[];
  readonly evacuation: Platform;
}
export interface InputCommand {
  readonly x: Axis;
  readonly y: Axis;
  readonly action: boolean;
  readonly actionHeld?: boolean;
}
export type Commands = readonly [InputCommand, InputCommand];
export interface PlayerState extends Point {
  readonly id: PlayerId;
  readonly carrying: boolean;
  readonly facing: -1 | 1;
  readonly active: boolean;
  readonly invulnerableTicks: number;
  readonly forcedFall: boolean;
  /** Ticks left before a dazed builder regains control. */
  readonly stunTicks: number;
}
export type Phase = "menu" | "playing" | "paused" | "levelComplete";
export interface BirdFlockState {
  readonly phase: "away" | "arriving" | "perched" | "leaving";
  readonly side: -1 | 1;
  readonly floorIndex: number;
  readonly remaining: number;
}
export type DogState = {
  readonly side: "left" | "right";
  readonly remaining: number;
} & (
  | { readonly phase: "away" }
  | {
      readonly phase: "ladder-approach" | "ladder-push" | "ladder-return";
      readonly targetX: number;
    }
);
export interface LadderState {
  readonly x: number;
  readonly heldBy: PlayerId | null;
}
export interface GameState {
  readonly birds: BirdFlockState;
  readonly dog: DogState;
  readonly ladder: LadderState;
  readonly hazards: HazardState;
  readonly phase: Phase;
  readonly holdTicks: readonly [number, number];
  readonly levelIndex: number;
  readonly players: readonly [PlayerState, PlayerState];
  readonly filled: readonly string[];
  readonly ticks: number;
  readonly evacuationTicks: number;
  readonly planPreviewTicks: number;
}
export type GameEvent =
  | HazardEvent
  | { type: "hurt"; player: PlayerId; cause: HitCause }
  | { type: "pickup" | "pass" | "return"; player: PlayerId }
  | { type: "build"; player: PlayerId; slot: string }
  | { type: "recover"; player: PlayerId; slot: string }
  | { type: "ready" | "evacuating" | "complete" };
export const IDLE: InputCommand = { x: 0, y: 0, action: false };
export const NEUTRAL: Commands = [IDLE, IDLE];
