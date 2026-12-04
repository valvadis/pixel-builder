import {
  BRICK_WIDTH,
  BRICK_HEIGHT,
  FLIGHT_TICKS,
  atPlanStation,
  closestSlot,
  isBuildComplete,
  nearestRecoverable,
  planStation,
  type GameEvent,
  type GameState,
  type LevelDefinition,
  type Point,
  LIGHTNING_FLASH,
} from "../../domain";
import type { CrewAppearance } from "../../config";
import { ink, label, rect, star, type Paper } from "./pixels";
import { eveningHaze, levelSky, nightSky } from "./panorama";
import { brickMaterial, paintBrick, uniformCoat, worker } from "./worker";
import { paintDog } from "./dog";
import { paintBirds } from "./birds";
import { paintLadder, paintPallet, paintPrankster } from "./equipment";

function store(p: Paper, point: Point, level: LevelDefinition) {
  const besidePlan = point.x === level.stores[0].x;
  const width = BRICK_WIDTH + (besidePlan ? 4 : 8);
  const height = 2 * BRICK_HEIGHT + 8;
  const offset = besidePlan ? 0 : 6;
  const x = Math.max(0, Math.min(320 - width, point.x + offset - width / 2));
  const y = point.y + 8 - height;
  rect(p, x + 1, y + 2, width - 2, height - 3, ink.night);
  rect(p, x, y, width, 2, ink.silver);
  rect(p, x + 2, y + 2, width - 4, 2, ink.mist);
  const material = brickMaterial(level.id);
  const stackX = x + (width - BRICK_WIDTH) / 2;
  paintBrick(p, stackX + 1, y + 4, material);
  paintBrick(p, stackX - 1, y + 4 + BRICK_HEIGHT, material);
  rect(p, x, y + height - 4, width, 3, ink.mist);
  rect(p, x + 3, y + height - 1, 4, 1, ink.earth);
  rect(p, x + width - 7, y + height - 1, 4, 1, ink.earth);
}

function planBoard(p: Paper, point: Point) {
  // Keep the sign above the stack with its post at the foot interaction point.
  const x = Math.max(1, point.x - 10);
  const y = point.y - 55;
  rect(p, point.x - 2, y + 17, 4, point.y - y - 17, ink.brick);
  rect(p, point.x - 2, y + 17, 1, point.y - y - 17, ink.peach);
  rect(p, x, y, 21, 19, ink.earth);
  rect(p, x + 1, y + 1, 19, 17, ink.night);
  rect(p, x, y, 21, 1, ink.gold);
  // A folded drafting sheet and T-square, independent of the current level's shape.
  rect(p, x + 3, y + 3, 15, 7, ink.peach);
  rect(p, x + 15, y + 3, 3, 2, ink.cream);
  rect(p, x + 5, y + 5, 6, 1, ink.brick);
  rect(p, x + 8, y + 5, 1, 4, ink.brick);
  rect(p, x + 13, y + 7, 4, 1, ink.mist);
  label(p, "PLAN", x + 3, y + 12, ink.cream);
}

function gantry(p: Paper, mirror: boolean) {
  p.save();
  if (mirror) {
    p.translate(320, 0);
    p.scale(-1, 1);
  }
  // The distant crane is a single low-contrast playfield silhouette.
  rect(p, 27, 105, 4, 80, ink.earth);
  rect(p, 6, 105, 56, 4, ink.earth);
  rect(p, 8, 109, 10, 4, ink.earth);
  rect(p, 26, 101, 6, 4, ink.earth);
  rect(p, 28, 97, 2, 4, ink.earth);
  rect(p, 31, 109, 6, 8, ink.earth);
  rect(p, 56, 109, 2, 19, ink.earth);
  rect(p, 54, 127, 4, 2, ink.earth);
  p.restore();
}

export function paintSite(
  p: Paper,
  level: LevelDefinition,
  index: number,
  night = false,
) {
  if (night) nightSky(p, index);
  else levelSky(p, index);
  gantry(p, index % 2 === 1);
  eveningHaze(p, night ? 0.15 : 0.45);
  const g = level.ground;
  rect(p, 0, g.y, 320, 240 - g.y, ink.night);
  rect(p, 0, g.y, 320, 2, ink.peach);
  rect(p, 0, g.y + 2, 320, 4, ink.brick);
  for (let x = 0; x < 320; x += 16) rect(p, x, g.y + 2, 2, 4, ink.plum);

  // The full work area has the same contrast on every floor.
  const xs = level.slots.map((slot) => slot.x),
    ys = level.slots.map((slot) => slot.y);
  const marginX = BRICK_WIDTH / 2 + 2;
  const marginY = BRICK_HEIGHT / 2 + 2;
  const left = Math.min(...xs) - marginX,
    top = Math.min(...ys) - marginY;
  p.save();
  p.globalAlpha = 0.9;
  rect(
    p,
    left,
    top,
    Math.max(...xs) - left + marginX,
    Math.max(...ys) - top + marginY,
    ink.night,
  );

  p.globalAlpha = 0.53;
  for (const s of level.slots) {
    // Registration dots show where a brick snaps, including inside window openings.
    rect(p, s.x - BRICK_WIDTH / 2, s.y - BRICK_HEIGHT / 2, 2, 1, ink.mist);
    rect(p, s.x, s.y, 1, 1, ink.mist);
  }
  p.restore();
  paintDecks(p, level);
  planBoard(p, planStation(level));
  for (const s of level.stores) store(p, s, level);
}

function paintDecks(p: Paper, level: LevelDefinition) {
  for (const f of level.platforms) {
    // Inside the work area the walkway recedes behind masonry. Its ends stay exposed.
    rect(p, f.left - 2, f.y, f.right - f.left + 4, 1, ink.mist);
    for (const x of [f.left, f.right - 5]) {
      rect(p, x, f.y, 5, 1, ink.peach);
      rect(p, x, f.y + 1, 5, 2, ink.brick);
      rect(p, x + 1, f.y + 3, 3, 2, ink.earth);
    }
  }
}

function helicopter(
  p: Paper,
  x: number,
  y: number,
  frame: number,
  firstAboard?: string,
  secondAboard?: string,
) {
  p.save();
  p.translate(Math.round(x), Math.round(y));
  rect(p, -3, -10, 2, 5, ink.silver);
  rect(p, frame % 2 ? -12 : -20, -12, frame % 2 ? 22 : 36, 2, ink.cream);
  rect(p, 6, -4, 15, 3, ink.gold);
  rect(p, 19, -9, 3, 8, ink.gold);
  rect(p, 19, -10, 3, 2, ink.rose);

  rect(p, -6, -7, 12, 11, ink.gold);
  rect(p, -10, -5, 20, 7, ink.gold);
  rect(p, -12, -3, 4, 4, ink.gold);
  rect(p, -8, -5, 7, 4, ink.night);
  rect(p, 1, -5, 4, 4, ink.night);
  rect(p, -8, -5, 5, 2, ink.blue);
  rect(p, 1, -5, 4, 2, ink.blue);
  if (firstAboard) rect(p, -7, -4, 3, 2, firstAboard);
  if (secondAboard) rect(p, 2, -4, 2, 2, secondAboard);
  rect(p, -5, 4, 2, 2, ink.silver);
  rect(p, 3, 4, 2, 2, ink.silver);
  rect(p, -10, 6, 19, 2, ink.cream);
  p.restore();
}

function paintPlanOutline(p: Paper, level: LevelDefinition) {
  const suggested = new Set(level.blueprint);
  const shape = level.slots.filter((slot) => suggested.has(slot.id));
  const positions = new Set(shape.map((slot) => slot.x + "," + slot.y));
  // Draw only exposed sides. All adjoining bricks share one continuous perimeter,
  // and a window or doorway gets its own visible inner edges.
  for (const slot of shape) {
    const x = slot.x - BRICK_WIDTH / 2,
      y = slot.y - BRICK_HEIGHT / 2;
    if (!positions.has(slot.x - BRICK_WIDTH + "," + slot.y))
      rect(p, x, y, 1, BRICK_HEIGHT + 1, ink.blue);
    if (!positions.has(slot.x + BRICK_WIDTH + "," + slot.y))
      rect(p, x + BRICK_WIDTH, y, 1, BRICK_HEIGHT + 1, ink.blue);
    if (!positions.has(slot.x + "," + (slot.y - BRICK_HEIGHT)))
      rect(p, x, y, BRICK_WIDTH + 1, 1, ink.blue);
    if (!positions.has(slot.x + "," + (slot.y + BRICK_HEIGHT)))
      rect(p, x, y + BRICK_HEIGHT, BRICK_WIDTH + 1, 1, ink.blue);
  }
}

export function paintCells(
  p: Paper,
  level: LevelDefinition,
  filled: readonly string[],
  preview: boolean,
) {
  const placed = new Set(filled);
  const material = brickMaterial(level.id);
  for (const slot of level.slots) {
    if (placed.has(slot.id))
      paintBrick(
        p,
        slot.x - BRICK_WIDTH / 2,
        slot.y - BRICK_HEIGHT / 2,
        material,
      );
  }
  if (preview) paintPlanOutline(p, level);
}

interface Signal extends Point {
  tick: number;
}

/** Dynamic paint always starts from the same cached, immutable level illustration. */
export class SiteAnimation {
  private signals: Signal[] = [];
  private previous: GameState | undefined;
  private movementTick: [number, number] = [-10, -10];

  paint(
    p: Paper,
    level: LevelDefinition,
    state: GameState,
    events: readonly GameEvent[],
    appearances: CrewAppearance,
  ) {
    const { filled, players, ticks, evacuationTicks } = state;
    if (this.previous && ticks < this.previous.ticks) {
      this.signals = [];
      this.movementTick = [-10, -10];
    }
    const ready = isBuildComplete(level, filled),
      z = level.evacuation;
    paintBirds(p, level, state.birds, ticks);
    paintPallet(p, state.hazards.pallet);
    paintLadder(p, level.ladder, state.ladder);
    paintPrankster(p, level, state.hazards.prankster);
    const center = (z.left + z.right) / 2;
    const pole = z.right + 4;
    rect(p, pole, z.y - 15, 2, 15, ink.silver);
    rect(p, pole + 1, z.y - 15, 8, 8, ready ? ink.green : ink.earth);
    label(p, "H", pole + 3, z.y - 13, ready ? ink.night : ink.cream);
    if (ready) {
      for (let x = z.left; x <= z.right; x += 4)
        rect(p, x, z.y, 2, 1, ink.green);
    }
    for (const [i, pl] of players.entries()) {
      if (!pl.active || evacuationTicks > 30) continue;
      const last = this.previous?.players[i];
      if (last && (pl.x !== last.x || pl.y !== last.y))
        this.movementTick[i] = ticks;
      const moving = ticks - this.movementTick[i] < 4;
      const climbing = !!last && pl.y !== last.y && state.ladder.x === pl.x;
      const y = pl.y - Math.max(0, evacuationTicks - 18) * 0.65;
      const boarding = Math.max(0, evacuationTicks - 18) / 12;
      const x = pl.x + (center - pl.x) * boarding;
      const gripping = state.ladder.heldBy === pl.id;
      const facing =
        gripping && pl.x !== state.ladder.x
          ? Math.sign(state.ladder.x - pl.x)
          : pl.facing;
      p.save();
      if (
        Math.ceil(pl.invulnerableTicks / 12) % 2 === 0 &&
        pl.invulnerableTicks > 0
      )
        p.globalAlpha = 0.35;
      worker(
        p,
        x,
        y,
        appearances[pl.id - 1],
        facing,
        pl.forcedFall ? 2 : moving ? Math.floor(ticks / 5) % 3 : 0,
        pl.carrying,
        climbing,
        brickMaterial(level.id),
        gripping,
      );
      p.restore();
      if (pl.stunTicks > 0) {
        // Two stars circle the head of a dazed builder.
        for (const phase of [0, Math.PI]) {
          const angle = ticks / 8 + phase;
          star(
            p,
            Math.round(x + Math.cos(angle) * 5),
            Math.round(y - 21 + Math.sin(angle) * 2),
            phase ? ink.peach : ink.yellow,
          );
        }
      }
    }
    paintDog(p, level, state.dog);
    // The reticle stays above a builder standing directly in front of the target.
    for (const pl of players) {
      if (evacuationTicks) break;
      if (
        !pl.active ||
        state.ladder.heldBy === pl.id ||
        atPlanStation(pl, level)
      )
        continue;
      const target = pl.carrying
        ? closestSlot(pl, level, filled, state.hazards.pallet)
        : nearestRecoverable(pl, level, filled);
      if (!target) continue;
      for (const dx of [-1, 1])
        for (const dy of [-1, 1]) {
          const x = target.x + dx * (BRICK_WIDTH / 2) - (dx < 0 ? 1 : 0),
            y = target.y + dy * (BRICK_HEIGHT / 2) - (dy < 0 ? 1 : 0);
          rect(p, x - (dx > 0 ? 2 : 0), y, 3, 1, ink.yellow);
          rect(p, x, y - (dy > 0 ? 2 : 0), 1, 3, ink.yellow);
        }
    }
    for (const e of events)
      if (e.type === "build") {
        const slot = level.slots.find((s) => s.id === e.slot);
        if (slot) this.signals.push({ ...slot, tick: ticks });
      }
    this.signals = this.signals.filter((s) => ticks - s.tick < 16);
    for (const s of this.signals) {
      const t = ticks - s.tick,
        extent = 3 + Math.floor(t / 3);
      for (const d of [-1, 1])
        star(p, s.x + d * extent, s.y - extent, t < 8 ? ink.yellow : ink.peach);
    }
    if (ready) {
      const t = evacuationTicks;
      // Approach from the right and fly out to the left. The rotor stays below
      // the HUD even on the highest roof, 64 pixels from the top of the screen.
      const hoverY = Math.max(49, z.y - 36);
      const approach = Math.min(1, t / 18);
      const departure = Math.max(0, t - 30) / (FLIGHT_TICKS - 30);
      const travel = departure * departure * (3 - 2 * departure);
      const landingY = z.y - 11;
      const approachX = Math.min(294, center + 54);
      const x =
        center + (approachX - center) * (1 - approach) - (center + 24) * travel;
      const y =
        hoverY +
        (landingY - hoverY) * approach -
        (landingY - Math.max(49, hoverY - 8)) * departure +
        (t === 0 ? Math.floor(ticks / 12) % 2 : 0);
      helicopter(
        p,
        x,
        y,
        Math.floor((ticks + evacuationTicks) / 3),
        t >= 30 && players[0].active ? uniformCoat(appearances[0]) : undefined,
        t >= 30 && players[1].active ? uniformCoat(appearances[1]) : undefined,
      );
    }
    if (state.hazards.storm.phase === "flash") {
      p.save();
      p.globalAlpha = (0.48 * state.hazards.storm.remaining) / LIGHTNING_FLASH;
      rect(p, 0, 0, 320, 240, "#DAE9FF");
      p.restore();
    }
    this.previous = state;
  }
}
