import {
  birdPerch,
  BIRD_ARRIVAL_TICKS,
  BIRD_DEPARTURE_TICKS,
  type BirdFlockState,
  type LevelDefinition,
} from "../../domain";
import { rect, type Paper } from "./pixels";

const feather = "#64758B";
const breast = "#A7BBC6";
const shadow = "#313C55";
const beak = "#D6AB7C";
const spacing = 12;

export function paintBirds(
  p: Paper,
  level: LevelDefinition,
  birds: BirdFlockState,
  ticks: number,
) {
  if (birds.phase === "away") return;
  const perch = birdPerch(level, birds);
  if (!perch) return;
  const { left, right } = level.ground;
  const entryX = birds.side < 0 ? right + 18 : left - 18;
  const exitX = birds.side < 0 ? left - 18 : right + 18;
  for (const [i, delay] of [0, spacing].entries()) {
    let x = perch.x + birds.side * (i === 0 ? 3 : -3);
    let y = perch.y;
    let flying = false;
    if (birds.phase === "arriving") {
      const progress = progressOf(BIRD_ARRIVAL_TICKS, birds.remaining, delay);
      const ease = progress * (2 - progress);
      x = entryX + (x - entryX) * ease;
      y -= (1 - progress ** 3) * (80 + i * 10);
      flying = progress < 1;
    } else if (birds.phase === "leaving") {
      const progress = progressOf(BIRD_DEPARTURE_TICKS, birds.remaining, delay);
      x += (exitX - x) * progress ** 2;
      y -= progress * (48 + i * 8);
      flying = progress > 0;
    }

    p.save();
    p.translate(Math.round(x), Math.round(y));
    p.scale(birds.side, 1);
    rect(p, -5, -4, 4, 2, shadow);
    rect(p, -3, -5, 6, 4, feather);
    rect(p, 0, -7, 4, 5, breast);
    rect(p, 1, -8, 2, 1, breast);
    rect(p, 2, -7, 1, 1, shadow);
    rect(p, 4, -6, 2, 1, beak);
    if (flying) {
      const tip = [-8, -5, -1, -5][Math.floor((ticks + i * 3) / 4) % 4];
      rect(p, -3, Math.min(-4, tip), 2, Math.abs(tip + 4) + 1, feather);
      rect(p, -5, tip, 3, 2, breast);
    } else {
      rect(p, -3, -4, 3, 2, shadow);
      rect(p, -1, -1, 1, 1, beak);
      rect(p, 2, -1, 1, 1, beak);
    }
    p.restore();
  }
}

function progressOf(duration: number, remaining: number, delay: number) {
  return Math.max(
    0,
    Math.min(1, (duration - remaining - delay) / (duration - spacing - 1)),
  );
}
