import { createHash } from "node:crypto";

/** The pixels behind a software paper. Stands in for a canvas element. */
export interface Bitmap {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

type State = [
  a: number,
  d: number,
  e: number,
  f: number,
  alpha: number,
  fill: string,
  smoothing: boolean,
];

const colors = new Map<string, number>();
function color(style: string): number {
  let packed = colors.get(style);
  if (packed === undefined) {
    if (!/^#[0-9a-f]{6}$/i.test(style))
      throw new Error("Nieobsługiwany kolor " + style);
    const rgb = parseInt(style.slice(1), 16);
    // Little-endian RGBA, the layout of ImageData viewed as Uint32Array.
    packed =
      ((255 << 24) |
        ((rgb & 255) << 16) |
        (rgb & 0xff00) |
        ((rgb >> 16) & 255)) >>>
      0;
    colors.set(style, packed);
  }
  return packed;
}

/** Rasterizes the subset of Canvas 2D used by the game. Only solid colours,
 * axis-aligned transforms and whole device pixels are accepted, so a call the
 * game should never make fails the test instead of being approximated. */
export class SoftwarePaper {
  readonly canvas: Bitmap;
  fillStyle = "#000000";
  globalAlpha = 1;
  imageSmoothingEnabled = true;
  private a = 1;
  private d = 1;
  private e = 0;
  private f = 0;
  private readonly stack: State[] = [];
  private readonly words: Uint32Array;

  constructor(width = 320, height = 240) {
    const data = new Uint8ClampedArray(width * height * 4);
    this.canvas = { width, height, data };
    this.words = new Uint32Array(data.buffer);
    Object.seal(this);
  }

  save(): void {
    this.stack.push([
      this.a,
      this.d,
      this.e,
      this.f,
      this.globalAlpha,
      this.fillStyle,
      this.imageSmoothingEnabled,
    ]);
  }
  restore(): void {
    const state = this.stack.pop();
    if (!state) return;
    [
      this.a,
      this.d,
      this.e,
      this.f,
      this.globalAlpha,
      this.fillStyle,
      this.imageSmoothingEnabled,
    ] = state;
  }
  translate(x: number, y: number): void {
    this.e += this.a * x;
    this.f += this.d * y;
  }
  scale(x: number, y: number): void {
    this.a *= x;
    this.d *= y;
  }

  private span(x: number, y: number, w: number, h: number) {
    const x0 = this.a * x + this.e,
      x1 = this.a * (x + w) + this.e;
    const y0 = this.d * y + this.f,
      y1 = this.d * (y + h) + this.f;
    for (const edge of [x0, x1, y0, y1])
      if (!Number.isInteger(edge))
        throw new Error(
          `Prostokąt poza siatką pikseli: ${x0},${y0} – ${x1},${y1}`,
        );
    const { width, height } = this.canvas;
    return {
      left: Math.max(0, Math.min(x0, x1)),
      right: Math.min(width, Math.max(x0, x1)),
      top: Math.max(0, Math.min(y0, y1)),
      bottom: Math.min(height, Math.max(y0, y1)),
    };
  }

  private blend(index: number, source: number, alpha: number): void {
    const words = this.words;
    const sa = ((source >>> 24) / 255) * alpha;
    if (sa === 0) return;
    if (sa === 1) {
      words[index] = source;
      return;
    }
    const under = words[index];
    const rest = ((under >>> 24) / 255) * (1 - sa);
    const out = sa + rest;
    const red = ((source & 255) * sa + (under & 255) * rest) / out;
    const green =
      (((source >>> 8) & 255) * sa + ((under >>> 8) & 255) * rest) / out;
    const blue =
      (((source >>> 16) & 255) * sa + ((under >>> 16) & 255) * rest) / out;
    words[index] =
      ((Math.round(out * 255) << 24) |
        (Math.round(blue) << 16) |
        (Math.round(green) << 8) |
        Math.round(red)) >>>
      0;
  }

  fillRect(x: number, y: number, w: number, h: number): void {
    const { left, right, top, bottom } = this.span(x, y, w, h);
    const ink = color(this.fillStyle);
    const alpha = this.globalAlpha;
    const { width } = this.canvas;
    for (let row = top; row < bottom; row++) {
      const start = row * width;
      if (alpha === 1) this.words.fill(ink, start + left, start + right);
      else
        for (let col = left; col < right; col++)
          this.blend(start + col, ink, alpha);
    }
  }
  clearRect(x: number, y: number, w: number, h: number): void {
    const { left, right, top, bottom } = this.span(x, y, w, h);
    const { width } = this.canvas;
    for (let row = top; row < bottom; row++)
      this.words.fill(0, row * width + left, row * width + right);
  }
  drawImage(image: Bitmap, x: number, y: number, ...scaled: number[]): void {
    if (scaled.length || this.a !== 1 || this.d !== 1)
      throw new Error("Atrapa kopiuje obraz tylko w skali 1:1");
    const dx = x + this.e,
      dy = y + this.f;
    if (!Number.isInteger(dx) || !Number.isInteger(dy))
      throw new Error(`Obraz poza siatką pikseli: ${dx},${dy}`);
    const source = new Uint32Array(image.data.buffer);
    const { width, height } = this.canvas;
    const alpha = this.globalAlpha;
    const words = this.words;
    for (let row = 0; row < image.height; row++) {
      const targetRow = row + dy;
      if (targetRow < 0 || targetRow >= height) continue;
      for (let col = 0; col < image.width; col++) {
        const targetCol = col + dx;
        if (targetCol < 0 || targetCol >= width) continue;
        const pixel = source[row * image.width + col];
        const target = targetRow * width + targetCol;
        if (alpha === 1 && pixel >>> 24 === 255) words[target] = pixel;
        else if (pixel >>> 24) this.blend(target, pixel, alpha);
      }
    }
  }
}

/** A blank paper typed as the browser context that the painters expect. */
export function createPaper(width = 320, height = 240) {
  const paper = new SoftwarePaper(width, height);
  return {
    paper: paper as unknown as CanvasRenderingContext2D,
    bitmap: paper.canvas,
    layer: paper.canvas as unknown as CanvasImageSource,
  };
}

export function fingerprint(...bitmaps: Bitmap[]): string {
  const hash = createHash("sha256");
  for (const bitmap of bitmaps) hash.update(bitmap.data);
  return hash.digest("hex").slice(0, 16);
}
