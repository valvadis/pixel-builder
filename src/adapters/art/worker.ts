import { ink, rect, type Paper } from "./pixels";
import { BRICK_HEIGHT, BRICK_WIDTH } from "../../domain";
import type { Appearance } from "../../config";

const uniforms = {
  blue: { coat: ink.blue, hat: ink.blue, legs: ink.mist },
  gold: { coat: ink.rose, hat: ink.gold, legs: ink.brick },
  mint: { coat: "#438B62", hat: "#8CDE9D", legs: "#3A626C" },
  violet: { coat: "#655DD1", hat: "#C99CFC", legs: "#887794" },
  red: { coat: "#E97955", hat: "#F95762", legs: "#806656" },
};

export function uniformCoat(appearance: Appearance): string {
  return uniforms[appearance].coat;
}

const portraits = new Map<Appearance, string>();
export function workerPortrait(appearance: Appearance): string {
  const cached = portraits.get(appearance);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Brak obsługi Canvas 2D");
  worker(context, 12, 21, appearance, 1, 0, false);
  const portrait = canvas.toDataURL();
  portraits.set(appearance, portrait);
  return portrait;
}

type BrickMaterial = {
  readonly face: string;
  readonly joint: string;
  readonly edge: string;
  readonly glint: string;
};

const posterBrick: BrickMaterial = {
  face: ink.brick,
  joint: ink.plum,
  edge: ink.peach,
  glint: ink.gold,
};

// Each site uses the same material for the entire journey from rack to wall.
const materials: Readonly<Record<string, BrickMaterial | undefined>> = {
  "city-hall": {
    face: "#C9A346",
    joint: "#A78237",
    edge: "#D1AB50",
    glint: "#E2C377",
  },
  "catholic-church": {
    face: "#C67D40",
    joint: "#A46338",
    edge: "#CE8447",
    glint: "#E9AA67",
  },
  "commercial-centre": {
    face: "#80A557",
    joint: "#678646",
    edge: "#89AC60",
    glint: "#ABBF78",
  },
  "history-museum": {
    face: "#BD5E50",
    joint: "#9B4A42",
    edge: "#C66656",
    glint: "#E09378",
  },
  "memorial-building": {
    face: "#CA8B9B",
    joint: "#A76E80",
    edge: "#D493A2",
    glint: "#E5AFB7",
  },
};

export function brickMaterial(levelId: string): BrickMaterial {
  return materials[levelId] ?? posterBrick;
}

/** One brick, including its recessed mortar joint, at game resolution. */
export function paintBrick(
  p: Paper,
  x: number,
  y: number,
  material = posterBrick,
) {
  rect(p, x, y, BRICK_WIDTH, BRICK_HEIGHT, material.joint);
  rect(p, x, y, BRICK_WIDTH - 1, BRICK_HEIGHT - 1, material.face);
  rect(p, x, y, BRICK_WIDTH - 1, 1, material.edge);
  rect(p, x + 1, y + 1, 3, 1, material.glint);
}

/** Each column is two screen pixels wide. All animation poses pivot at the boots. */
export function worker(
  p: Paper,
  footX: number,
  footY: number,
  appearance: Appearance,
  facing: number,
  stride: number,
  carrying: boolean,
  scale = 1,
  climbing = false,
  material = posterBrick,
  gripping = false,
) {
  p.save();
  p.translate(Math.round(footX), Math.round(footY));
  p.scale(facing * scale * 2, scale);
  const { coat, hat, legs } = uniforms[appearance];
  const knee = climbing && stride === 1 ? -2 : 0;
  const backFoot = stride === 2 ? -4 : -2;
  const frontFoot = stride === 1 ? 2 : 1;

  rect(p, backFoot, -4 + knee, 2, 3, legs);
  rect(p, backFoot, -2 + knee, 3, 2, ink.night);
  rect(p, frontFoot - 1, -4, 2, 3, legs);
  rect(p, frontFoot - 1, -2, 3, 2, ink.night);

  const bob = stride === 1 ? -1 : 0;
  p.translate(0, bob);
  rect(p, -2, -10, 4, 6, coat);
  rect(p, -2, -5, 4, 1, ink.night);
  rect(p, -3, -9, 1, 3, coat);
  rect(p, -3, climbing && stride !== 1 ? -11 : -6, 1, 2, ink.peach);

  rect(p, -2, -16, 4, 4, hat);
  rect(p, -1, -17, appearance === "blue" ? 2 : 3, 1, hat);
  rect(
    p,
    appearance === "blue" ? -3 : -2,
    -14,
    appearance === "blue" ? 7 : 6,
    2,
    hat,
  );
  if (appearance === "gold") {
    rect(p, 1, -16, 1, 2, ink.cream);
    rect(p, -3, -12, 2, 3, ink.plum);
  }
  rect(p, -1, -12, 3, 3, ink.peach);
  rect(p, 1, -12, 1, 1, ink.night);
  rect(p, 2, -11, 1, 1, ink.peach);
  if (appearance === "mint") {
    rect(p, -3, -15, 7, 1, hat);
    rect(p, -2, -10, 4, 1, "#BAF4CE");
  } else if (appearance === "violet") {
    rect(p, -3, -16, 2, 4, hat);
    rect(p, 0, -13, 3, 2, "#66E4EF");
  } else if (appearance === "red") {
    rect(p, 0, -18, 2, 3, ink.cream);
    rect(p, -2, -8, 4, 1, ink.cream);
  }

  if (carrying) {
    // Restore square logical pixels for the load. Both hands cradle its lower edge.
    p.scale(0.5, 1);
    const grip = -BRICK_WIDTH / 2;
    paintBrick(p, grip, -10, material);
    rect(p, grip, -6, 2, 2, coat);
    rect(p, grip + 2, -5, 2, 2, ink.peach);
    rect(p, grip + BRICK_WIDTH - 2, -5, 2, 2, ink.peach);
  } else if (gripping) {
    p.scale(0.5, 1);
    rect(p, 2, -9, 5, 2, coat);
    rect(p, 6, -9, 2, 2, ink.silver);
    rect(p, 8, -9, 3, 2, ink.cream);
    rect(p, 8, -7, 2, 1, ink.silver);
  } else {
    const hand = climbing && stride === 1 ? -12 : -6;
    rect(p, 2, Math.min(-9, hand), 1, Math.abs(hand + 9) + 1, coat);
    rect(p, 2, hand, 2, 2, ink.peach);
  }
  p.restore();
}
