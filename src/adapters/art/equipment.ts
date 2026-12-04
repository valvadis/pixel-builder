import {
  BRICK_HEIGHT,
  BRICK_WIDTH,
  PALLET_LIFT,
  PALLET_WARNING,
  pranksterPose,
  type Ladder,
  type LadderState,
  type LevelDefinition,
  type PalletState,
  type PranksterState,
} from "../../domain";
import { ink, line, rect, type Paper } from "./pixels";
import { brickMaterial, paintBrick } from "./worker";

const handle = "#70C6B9";
const crateBand = "#54BAAE";
const cap = "#B990DF";

export function paintLadder(
  p: Paper,
  rail: Pick<Ladder, "top" | "bottom">,
  ladder: LadderState,
) {
  const { x, heldBy } = ladder;
  const { top, bottom } = rail;
  for (const rail of [x - 5, x + 3]) {
    rect(p, rail, top - 2, 2, bottom - top, ink.brick);
    rect(p, rail, top - 2, 1, bottom - top, ink.gold);
  }
  for (let y = bottom - 6; y >= top; y -= 6) {
    rect(p, x - 3, y + 1, 6, 1, ink.plum);
    rect(p, x - 3, y, 6, 1, ink.peach);
  }
  rect(p, x - 3, top - 2, 6, 2, handle);
  // The hand grip and chassis travel with the rails, including between columns.
  rect(p, x - 8, bottom - 10, 16, 2, handle);
  rect(p, x - 8, bottom - 8, 2, 6, ink.earth);
  rect(p, x - 7, bottom - 5, 14, 2, ink.silver);
  rect(p, x - 2, bottom - 5, 4, 2, heldBy === null ? ink.earth : handle);
  for (const wheel of [x - 6, x + 3]) {
    rect(p, wheel, bottom - 3, 4, 3, ink.night);
    rect(p, wheel + 1 + (Math.floor(x / 2) % 2), bottom - 2, 1, 1, ink.silver);
  }
}

export function paintPrankster(
  p: Paper,
  level: LevelDefinition,
  prank: PranksterState,
) {
  const pose = pranksterPose(level, prank);
  if (!pose) return;
  const watching = prank.phase === "warning";
  const lookingBack = watching && prank.remaining > 60 && prank.remaining < 84;
  const step = watching ? 0 : (Math.floor(prank.remaining / 5) % 3) - 1;
  const leap = prank.escape ? (prank.escape.ticks - prank.remaining) % 12 : 0;
  const hop = Math.round((leap * (12 - leap)) / 12);
  p.save();
  p.translate(pose.x, pose.y - hop);
  p.scale(pose.facing, 1);
  rect(p, -4 - step, -4, 3, 4, ink.night);
  rect(p, 1 + step, -4, 2, 4, ink.night);
  rect(p, -4 - step, -1, 4, 1, ink.cream);
  rect(p, 1 + step, -1, 4, 1, ink.cream);
  rect(p, -4, -10, 7, 7, ink.pine);
  rect(p, -4, -8, 7, 1, handle);
  rect(p, -3, -13, 7, 4, ink.peach);
  rect(p, -4, -13, 2, 4, ink.earth);
  rect(p, lookingBack ? -1 : 2, -12, 1, 1, ink.night);
  rect(p, -3, -15, 6, 2, cap);
  rect(p, lookingBack ? -6 : -5, -14, 10, 2, cap);
  rect(p, -5, -13, 2, 2, ink.plum);
  const arm = watching || step === 1 || prank.carrying;
  rect(p, 2, -8, arm ? 5 : 2, 2, ink.pine);
  if (prank.carrying)
    paintBrick(p, 4, -11 + Math.abs(step), brickMaterial(level.id));
  rect(p, arm ? 6 : 3, arm ? -8 : -6, 2, 2, ink.peach);
  p.restore();
}

export function paintPallet(p: Paper, pallet: PalletState) {
  if (pallet.phase === "away") return;
  const { leftX: left, floorY } = pallet;
  const width = 2 * BRICK_WIDTH;
  const center = left + width / 2;
  let travel = 0;
  if (pallet.phase === "warning")
    travel = Math.min(1, pallet.remaining / (PALLET_WARNING / 2));
  if (pallet.phase === "lifting") travel = 1 - pallet.remaining / PALLET_LIFT;
  const y =
    floorY - BRICK_HEIGHT - Math.round(travel * Math.min(42, floorY - 56));
  // A floor shadow identifies the exact pair while the cargo is still overhead.
  rect(p, left, floorY - 1, width, 1, ink.earth);
  for (const x of [left, left + width - 3])
    rect(p, x, floorY - 2, 3, 2, paleSignal(pallet));
  const hookY = y - 7;
  rect(p, center - 1, 36, 1, hookY - 36, ink.mist);
  rect(p, center - 2, hookY, 4, 2, ink.silver);
  line(p, center - 1, hookY + 1, left + 6, y, ink.mist);
  line(p, center, hookY + 1, left + width - 7, y, ink.mist);
  rect(p, left + 1, y, width - 2, 6, ink.earth);
  rect(p, left + 2, y + 1, width - 4, 4, ink.brick);
  for (const x of [left + 5, left + width - 8]) {
    rect(p, x, y, 3, 6, crateBand);
    rect(p, x, y, 2, 1, ink.cream);
  }
  rect(p, left, y + 5, width, 2, ink.peach);
  for (const x of [left + 2, left + 14, left + width - 5])
    rect(p, x, y + 7, 3, 1, ink.earth);
}

function paleSignal(pallet: PalletState) {
  return Math.floor(pallet.remaining / 10) % 2 === 0 ? ink.gold : ink.silver;
}
