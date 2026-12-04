import { ink, line, rect, star, type Paper } from "./pixels";
import { paintBrick, worker } from "./worker";

// Widely spaced rows leave the evening sky visible through the bottom of the sun.
function settingSun(
  p: Paper,
  x: number,
  y: number,
  unit: number,
  light: string,
) {
  const rows = [4, 7, 9, 10, 11, 12, 12, 12, 12, 11, 11, 10, 9, 7, 4];
  for (const [row, width] of rows.entries()) {
    if (row === 9 || row === 12 || row === 14) continue;
    rect(
      p,
      x - width * unit,
      y + row * unit * 2,
      width * unit * 2,
      unit * 2,
      row < 7 ? light : ink.peach,
    );
  }
}

function cloud(p: Paper, x: number, y: number, width: number) {
  rect(p, x + 12, y, 12, 2, ink.mist);
  rect(p, x + 6, y + 2, width - 12, 2, ink.mist);
  rect(p, x, y + 4, width, 2, ink.mist);
}

const rooftops = [
  [16, 8],
  [12, 16],
  [20, 10],
  [12, 22],
  [28, 8],
  [16, 14],
  [12, 18],
  [24, 10],
  [20, 16],
  [12, 6],
] as const;

function cityBlocks(
  p: Paper,
  base: number,
  offset: number,
  wall: string,
  lamps?: string,
) {
  let x = -offset;
  for (let i = 0; x < 320; i++) {
    const [w, h] = rooftops[i % rooftops.length];
    const y = base - h;
    rect(p, x, y, w, h, wall);
    if (i % 3 === 1) rect(p, x + 4, y - 4, w - 8, 4, wall);
    if (lamps && i % 3 === 0) {
      rect(p, x + 4, y + 4, 4, 2, lamps);
      rect(p, x + 10, y + 4, 2, 2, lamps);
    }
    x += w + 4;
  }
  rect(p, 0, base, 320, 240 - base, wall);
}

// Only the distant scenery receives the mist tint. Flat bands stay sharp at integer scale.
export function eveningHaze(p: Paper, opacity: number) {
  p.save();
  p.globalAlpha = opacity;
  rect(p, 0, 0, 320, 240, ink.mist);
  p.restore();
}

function crane(p: Paper) {
  // The repeated stepped braces share the same two-column rhythm as the sprites.
  rect(p, 271, 17, 4, 164, ink.brick);
  rect(p, 280, 12, 4, 170, ink.gold);
  for (let y = 21; y < 178; y += 14) {
    for (let i = 0; i < 4; i++) rect(p, 274 + i * 2, y + i * 3, 2, 4, ink.gold);
    rect(p, 271, y + 11, 13, 2, ink.brick);
  }
  for (let i = 0; i < 14; i++)
    rect(p, 170 + i * 8, 34 - i * 2, 8, 2, ink.brick);
  for (let i = 0; i < 6; i++) rect(p, 280 + i * 5, 10 + i * 4, 5, 3, ink.brick);
  rect(p, 280, 8, 4, 4, ink.gold);
  rect(p, 164, 34, 148, 3, ink.gold);
  rect(p, 164, 43, 148, 3, ink.brick);
  for (let x = 166; x < 306; x += 14) {
    rect(p, x, 37, 2, 6, ink.brick);
    rect(p, x + 2, 37, 3, 2, ink.gold);
    rect(p, x + 5, 39, 3, 2, ink.gold);
    rect(p, x + 8, 41, 3, 2, ink.gold);
  }
  rect(p, 297, 38, 14, 12, ink.earth);
  rect(p, 297, 38, 14, 3, ink.mist);
  rect(p, 260, 44, 18, 12, ink.brick);
  rect(p, 262, 44, 10, 7, ink.peach);
  rect(p, 258, 54, 24, 3, ink.gold);

  rect(p, 191, 43, 11, 5, ink.brick);
  rect(p, 195, 48, 2, 26, ink.mist);
  rect(p, 194, 74, 5, 3, ink.gold);
  line(p, 195, 77, 169, 97, ink.mist);
  line(p, 198, 77, 225, 97, ink.mist);
  for (const x of [180, 197]) paintBrick(p, x, 81);
  for (const x of [172, 189, 206]) paintBrick(p, x, 89);
  rect(p, 168, 97, 59, 3, ink.gold);
  rect(p, 171, 100, 4, 2, ink.brick);
  rect(p, 220, 100, 4, 2, ink.brick);
}

function windowArch(p: Paper, x: number, y: number) {
  rect(p, x + 2, y, 8, 2, ink.plum);
  rect(p, x, y + 2, 12, 14, ink.plum);
  rect(p, x + 2, y + 4, 3, 7, ink.peach);
  rect(p, x + 7, y + 4, 3, 4, ink.gold);
  rect(p, x - 2, y + 16, 16, 2, ink.peach);
}

function townHall(p: Paper) {
  // Horizontal courses, tall windows and a stepped gable give the hall its silhouette.
  rect(p, 208, 142, 88, 60, ink.brick);
  rect(p, 286, 142, 20, 60, ink.plum);
  rect(p, 206, 141, 102, 4, ink.peach);
  rect(p, 207, 145, 100, 3, ink.plum);
  for (const x of [214, 236, 258]) {
    windowArch(p, x, 152);
    windowArch(p, x, 180);
  }
  for (const x of [288, 298]) {
    rect(p, x, 151, 4, 14, ink.night);
    rect(p, x, 180, 4, 14, ink.night);
  }
  rect(p, 206, 174, 102, 3, ink.peach);
  rect(p, 206, 177, 102, 2, ink.plum);
  rect(p, 204, 199, 106, 4, ink.plum);
  for (const x of [208, 230, 252, 276]) rect(p, x, 149, 2, 22, ink.peach);

  rect(p, 233, 122, 28, 19, ink.peach);
  rect(p, 259, 122, 7, 19, ink.brick);
  for (let i = 0; i < 5; i++) {
    rect(p, 242 - i * 4, 110 + i * 3, 10 + i * 8, 3, ink.brick);
    rect(p, 242 - i * 4, 110 + i * 3, 4, 3, ink.gold);
  }
  rect(p, 226, 124, 44, 3, ink.plum);
  rect(p, 241, 129, 12, 11, ink.plum);
  rect(p, 243, 127, 8, 15, ink.plum);
  rect(p, 243, 130, 8, 8, ink.cream);
  rect(p, 246, 130, 2, 5, ink.night);
  rect(p, 246, 133, 4, 2, ink.night);
  rect(p, 246, 98, 2, 13, ink.earth);
  rect(p, 248, 98, 10, 4, ink.red);
  rect(p, 254, 102, 6, 2, ink.plum);
}

function scaffold(p: Paper) {
  const posts = [179, 200, 221];
  for (const x of posts) rect(p, x, 135, 3, 66, ink.brick);
  for (let y = 144; y <= 188; y += 22) {
    if (y < 188) {
      for (const x of posts.slice(0, 2)) {
        for (let i = 0; i < 7; i++)
          rect(p, x + i * 3, y + 3 + i * 3, 3, 3, ink.gold);
      }
    }
    rect(p, 177, y, 49, 3, ink.peach);
    rect(p, 177, y + 3, 49, 2, ink.brick);
  }
  rect(p, 179, 135, 45, 2, ink.gold);
}

/** Original construction-site poster, with a clear title area at upper left. */
export function titlePanorama(p: Paper, finished = false) {
  rect(p, 0, 0, 320, 240, ink.night);
  rect(p, 0, 108, 320, 15, ink.plum);
  rect(p, 0, 123, 320, 14, ink.rose);
  rect(p, 0, 137, 320, 25, ink.peach);
  settingSun(p, 246, 58, 2, ink.gold);
  cloud(p, 147, 19, 30);
  cloud(p, 287, 68, 34);
  star(p, 171, 11, ink.peach);
  star(p, 217, 58, ink.cream);
  for (const [x, y] of [
    [37, 30],
    [111, 22],
    [153, 55],
    [235, 15],
    [308, 28],
  ]) {
    rect(p, x, y, 2, 2, ink.mist);
  }
  cityBlocks(p, 162, 20, ink.mist);
  cityBlocks(p, 180, 4, ink.plum, ink.rose);
  cityBlocks(p, 194, 52, ink.night, ink.mist);
  if (finished) {
    for (const [x, y] of [
      [158, 42],
      [190, 18],
      [235, 36],
      [280, 62],
      [166, 84],
      [303, 101],
    ]) {
      star(p, x, y, ink.yellow);
      rect(p, x + 5, y - 4, 2, 2, ink.rose);
    }
  }
  eveningHaze(p, 0.2);
  crane(p);
  townHall(p);
  scaffold(p);
  rect(p, 156, 202, 164, 3, ink.brick);
  rect(p, 0, 205, 320, 35, ink.night);
  for (let r = 0; r < 2; r++) {
    for (let x = 170 + r * 10; x < 320; x += 24)
      rect(p, x, 208 + r * 5, 16, 2, ink.earth);
  }
  worker(p, 212, 144, "blue", 1, 0, false);
  for (const x of [236, 253, 270]) paintBrick(p, x, 194);
  for (const x of [244, 261]) paintBrick(p, x, 186);
  paintBrick(p, 253, 178);
  worker(p, 261, 178, "gold", -1, 0, true);
}

const evenings = [
  { sunX: 240, sunY: 66, upper: ink.plum, lower: ink.rose, sun: ink.peach },
  { sunX: 72, sunY: 57, upper: ink.mist, lower: ink.peach, sun: ink.cream },
  { sunX: 260, sunY: 77, upper: ink.brick, lower: ink.gold, sun: ink.gold },
  { sunX: 61, sunY: 67, upper: ink.plum, lower: ink.mist, sun: ink.cream },
  { sunX: 230, sunY: 56, upper: ink.plum, lower: ink.brick, sun: ink.gold },
] as const;

export function levelSky(p: Paper, index: number) {
  const sky = evenings[index];
  rect(p, 0, 0, 320, 240, ink.night);
  settingSun(p, sky.sunX, sky.sunY, 1, sky.sun);
  cloud(p, 24 + index * 14, 81 - index * 3, 32);
  cloud(p, 162 + index * 10, 66 + index * 2, 24);
  for (const [x, y] of [
    [28, 53],
    [97, 61],
    [134, 42],
    [201, 85],
    [282, 50],
  ]) {
    rect(p, (x + index * 10) % 320, y, 2, 1, ink.mist);
  }
  const horizon = 126 + (index % 3) * 4;
  rect(p, 0, horizon, 320, 12, sky.upper);
  rect(p, 0, horizon + 12, 320, 10, sky.lower);
  rect(p, 0, horizon + 22, 320, 28, ink.peach);
  cityBlocks(p, 172, index * 12, ink.mist);
  cityBlocks(p, 188, 36 + index * 16, ink.plum);
  cityBlocks(p, 202, index * 20, ink.night, ink.earth);
}

export function nightSky(p: Paper, index: number) {
  const sky = "#171D36";
  rect(p, 0, 0, 320, 240, sky);
  const moonX = index % 2 ? 26 : 292;
  const moonY = 59 + index * 3;
  moonDisk(p, moonX, moonY, 8, "#B8C6D9");
  moonDisk(p, moonX + 4, moonY - 3, 7, sky);
  for (const [x, y] of [
    [15, 44],
    [45, 70],
    [76, 39],
    [184, 42],
    [258, 37],
    [278, 85],
    [306, 43],
  ]) {
    rect(p, x, y, 2, 1, "#586785");
  }
  star(p, index % 2 ? 42 : 278, moonY - 12, "#8793AC");
  const horizon = 126 + (index % 3) * 4;
  rect(p, 0, horizon, 320, 16, "#282A4A");
  rect(p, 0, horizon + 16, 320, 34, "#3A344E");
  cityBlocks(p, 172, index * 12, "#373B59");
  cityBlocks(p, 188, 36 + index * 16, "#302C45");
  cityBlocks(p, 202, index * 20, "#212741", "#8B705A");
}

function moonDisk(
  p: Paper,
  x: number,
  y: number,
  radius: number,
  color: string,
) {
  for (let row = 1 - radius; row < radius; row++) {
    const half = Math.floor(Math.sqrt(radius ** 2 - row ** 2));
    rect(p, x - half, y + row, 2 * half + 1, 1, color);
  }
}
