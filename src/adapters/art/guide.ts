import { BRICK_HEIGHT, BRICK_WIDTH, type LevelDefinition } from "../../domain";
import { paintDog } from "./dog";
import { paintLadder, paintPallet, paintPrankster } from "./equipment";
import { ink, line, rect, type Paper } from "./pixels";
import { paintCells, paintSite } from "./site";
import { brickMaterial, paintBrick, worker } from "./worker";

export type GuideIllustration = "goal" | "controls" | "building" | "hazards";
const width = 112;
const height = 84;
const deckY = 43;
const groundY = 72;
const illustrations = new Map<GuideIllustration, string>();
const facades = new WeakMap<LevelDefinition, string>();

function canvas(w: number, h: number): Paper {
  const image = document.createElement("canvas");
  image.width = w;
  image.height = h;
  const paper = image.getContext("2d");
  if (!paper) throw new Error("Brak obsługi Canvas 2D");
  paper.imageSmoothingEnabled = false;
  return paper;
}

export function guideIllustration(
  topic: GuideIllustration,
  level: LevelDefinition,
) {
  const cached = illustrations.get(topic);
  if (cached) return cached;
  const sheet = canvas(width * 4, height);
  const site = topic === "goal" ? canvas(320, 240) : undefined;
  for (let frame = 0; frame < 4; frame++) {
    sheet.save();
    sheet.translate(frame * width, 0);
    if (site) {
      paintSite(site, level, 0);
      paintCells(
        site,
        level,
        level.blueprint.slice(
          0,
          Math.ceil((frame * level.blueprint.length) / 3),
        ),
        frame < 3,
      );
      sheet.drawImage(site.canvas, 0, 0, width, height);
    } else {
      rect(sheet, 0, 0, width, height, ink.night);
      if (topic === "hazards") paintHazards(sheet, level, frame);
      else paintCrew(sheet, level, frame, topic === "building");
    }
    sheet.restore();
  }
  const image = sheet.canvas.toDataURL();
  illustrations.set(topic, image);
  return image;
}

function paintCrew(
  p: Paper,
  level: LevelDefinition,
  frame: number,
  movingLadder: boolean,
) {
  const x = movingLadder ? [40, 48, 56, 48][frame] : 51;
  rect(p, 0, groundY, width, height - groundY, "#121725");
  rect(p, 0, groundY, width, 2, ink.brick);
  rect(p, 12, deckY, 88, 1, ink.mist);
  rect(p, 12, deckY + 1, 7, 2, ink.peach);
  rect(p, 93, deckY + 1, 7, 2, ink.peach);
  paintLadder(
    p,
    { top: deckY, bottom: groundY },
    { x, heldBy: movingLadder ? 1 : null },
  );
  const material = brickMaterial(level.id);
  if (movingLadder) {
    paintBrick(p, 80, groundY - BRICK_HEIGHT, material);
    paintBrick(p, 80, groundY - BRICK_HEIGHT * 2, material);
    worker(
      p,
      x - 12,
      groundY,
      "blue",
      1,
      frame % 2,
      false,
      false,
      material,
      true,
    );
    worker(p, 80, deckY, "gold", -1, 0, false);
  } else {
    worker(p, x, groundY - frame * 9, "blue", 1, frame % 2, false, true);
    worker(
      p,
      98 - frame * 6,
      groundY,
      "gold",
      -1,
      frame % 2,
      true,
      false,
      material,
    );
  }
}

function paintHazards(p: Paper, level: LevelDefinition, frame: number) {
  rect(p, 8, 39, 96, 1, ink.mist);
  rect(p, 8, groundY + 4, 96, 1, ink.mist);
  rect(p, 55, 10, 1, 66, ink.mist);
  const demo = { ...level, ground: { ...level.ground, y: 39 } };
  paintDog(p, demo, {
    side: "left",
    phase: "ladder-push",
    targetX: 38,
    remaining: 22 + frame * 9,
  });
  paintPrankster(p, demo, {
    phase: "warning",
    remaining: 56 + frame * 10,
    direction: -1,
    anchorX: 77,
    visit: 0,
    brickId: level.blueprint[0],
    carrying: true,
  });
  paintPallet(p, {
    phase: "warning",
    remaining: [25, 16, 8, 2][frame],
    visit: 0,
    floorY: 77,
    leftX: 12,
    slotIds: [level.blueprint[0], level.blueprint[1]],
  });
  const bolt = frame % 2 ? ink.peach : ink.yellow;
  line(p, 85, 49, 77, 61, bolt);
  rect(p, 77, 60, 10, 2, bolt);
  line(p, 86, 61, 77, 72, bolt);
}

export function guideFacade(level: LevelDefinition) {
  const cached = facades.get(level);
  if (cached) return cached;
  const paper = canvas(58, 52);
  const material = brickMaterial(level.id);
  const minX = Math.min(...level.slots.map((slot) => slot.x));
  const maxX = Math.max(...level.slots.map((slot) => slot.x));
  const start = (58 - (maxX - minX + BRICK_WIDTH) / 4) / 2;
  const outline = new Set(level.blueprint);
  for (const slot of level.slots) {
    if (!outline.has(slot.id)) continue;
    const x = start + (slot.x - minX) / 4;
    const y = 47 - (level.ground.y - slot.y + BRICK_HEIGHT / 2) / 4;
    rect(paper, x, y, BRICK_WIDTH / 4, BRICK_HEIGHT / 4, material.joint);
    rect(paper, x, y, BRICK_WIDTH / 4 - 1, 1, material.face);
  }
  rect(paper, 4, 47, 50, 1, ink.mist);
  const image = paper.canvas.toDataURL();
  facades.set(level, image);
  return image;
}
