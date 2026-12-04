export interface PranksterState {
  readonly phase: "away" | "approaching" | "warning" | "leaving";
  readonly remaining: number;
  readonly direction: 1 | -1;
  readonly anchorX: number;
  readonly visit: number;
  readonly brickId?: string;
  readonly carrying?: true;
  readonly escape?: { readonly x: number; readonly ticks: number };
}

interface PalletTimer {
  readonly remaining: number;
  readonly visit: number;
}

export interface PalletTarget {
  readonly leftX: number;
  readonly floorY: number;
  readonly slotIds: readonly [string, string];
}

export type PalletState = PalletTimer &
  (
    | { readonly phase: "away" }
    | (PalletTarget & { readonly phase: "warning" | "down" | "lifting" })
  );

export interface HazardState {
  readonly prankster: PranksterState;
  readonly pallet: PalletState;
  readonly storm: StormState;
}

export interface StormState {
  readonly phase: "away" | "warning" | "flash";
  readonly remaining: number;
}

export type HazardEvent =
  | {
      type:
        | "prank-warning"
        | "ladder-shove"
        | "pallet-warning"
        | "pallet-down"
        | "storm-warning"
        | "lightning";
    }
  | { type: "brick-theft"; slot: string };
