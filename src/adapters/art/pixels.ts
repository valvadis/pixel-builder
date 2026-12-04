/** The sixteen inks are shared by every backdrop, frame and sprite. */
export const ink = {
  black: "#000000",
  night: "#1D2B53",
  plum: "#7E2553",
  pine: "#008751",
  brick: "#AB5236",
  earth: "#5F574F",
  silver: "#C2C3C7",
  cream: "#FFF1E8",
  red: "#FF004D",
  gold: "#FFA300",
  yellow: "#FFEC27",
  green: "#00E436",
  blue: "#29ADFF",
  mist: "#83769C",
  rose: "#FF77A8",
  peach: "#FFCCAA",
} as const;

export type Paper = CanvasRenderingContext2D;

export function rect(
  p: Paper,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  p.fillStyle = color;
  p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Integer rasterization keeps diagonal girders and masonry crisp at every scale. */
export function line(
  p: Paper,
  x: number,
  y: number,
  x2: number,
  y2: number,
  color: string,
) {
  x = Math.round(x);
  y = Math.round(y);
  x2 = Math.round(x2);
  y2 = Math.round(y2);
  const dx = Math.abs(x2 - x),
    sx = x < x2 ? 1 : -1;
  const dy = -Math.abs(y2 - y),
    sy = y < y2 ? 1 : -1;
  let error = dx + dy;
  for (;;) {
    rect(p, x, y, 1, 1, color);
    if (x === x2 && y === y2) break;
    const twice = 2 * error;
    if (twice >= dy) {
      error += dy;
      x += sx;
    }
    if (twice <= dx) {
      error += dx;
      y += sy;
    }
  }
}

export function star(p: Paper, x: number, y: number, color: string) {
  rect(p, x - 2, y, 5, 1, color);
  rect(p, x, y - 2, 1, 5, color);
}

const glyphs: Record<string, readonly string[]> = {
  P: ["110", "101", "110", "100", "100"],
  L: ["100", "100", "100", "100", "111"],
  A: ["010", "101", "111", "101", "101"],
  N: ["1001", "1101", "1011", "1001", "1001"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["110", "001", "010", "100", "111"],
  H: ["101", "101", "111", "101", "101"],
};

export function label(
  p: Paper,
  text: string,
  x: number,
  y: number,
  color: string,
) {
  for (const [i, c] of [...text].entries()) {
    glyphs[c]?.forEach((row, dy) =>
      [...row].forEach((v, dx) => {
        if (v === "1") rect(p, x + i * 4 + dx, y + dy, 1, 1, color);
      }),
    );
  }
}
