import type { GameEvent } from "../../domain";

/** Every sound of the game is computed here from its score, so nothing is
 * downloaded. Samples keep the 16-bit steps of the recordings they replace. */
export interface Clip {
  readonly rate: number;
  readonly samples: Float32Array<ArrayBuffer>;
}
export type EffectName = Exclude<GameEvent["type"], "recover" | "brick-theft">;
type Note = readonly [frequency: number, seconds: number];

const RATE = 22050;
// Half-duty pulses mix with a triangle octave.
const SCORES: Record<
  Exclude<EffectName, "storm-warning" | "lightning">,
  readonly Note[]
> = {
  pickup: [
    [330, 0.045],
    [493.88, 0.065],
  ],
  pass: [
    [523.25, 0.04],
    [392, 0.04],
    [659.25, 0.06],
  ],
  return: [
    [392, 0.045],
    [261.63, 0.065],
  ],
  build: [
    [196, 0.032],
    [392, 0.054],
    [783.99, 0.09],
  ],
  ready: [
    [392, 0.07],
    [493.88, 0.07],
    [587.33, 0.07],
    [783.99, 0.16],
  ],
  evacuating: [
    [146.83, 0.06],
    [185, 0.06],
    [220, 0.06],
    [293.66, 0.18],
  ],
  complete: [
    [392, 0.1],
    [493.88, 0.1],
    [587.33, 0.13],
    [493.88, 0.06],
    [783.99, 0.26],
  ],
  // A two-note whistle before the prank, followed by the rattle of the wheels.
  "prank-warning": [
    [698.46, 0.06],
    [932.33, 0.1],
  ],
  "ladder-shove": [
    [98, 0.032],
    [155.56, 0.025],
    [87.31, 0.038],
    [116.54, 0.045],
  ],
  // Descending winch chime and a low, short knock when the load settles.
  "pallet-warning": [
    [587.33, 0.09],
    [440, 0.12],
  ],
  "pallet-down": [
    [155.56, 0.02],
    [103.83, 0.035],
    [65.41, 0.085],
  ],
  hurt: [
    [415.3, 0.036],
    [277.18, 0.043],
    [138.59, 0.08],
  ],
};

export const EFFECTS = [
  ...Object.keys(SCORES),
  "storm-warning",
  "lightning",
] as EffectName[];

/** Rounds halves to the even neighbour, like the original 16-bit export. */
function round(value: number): number {
  const floor = Math.floor(value);
  const rest = value - floor;
  if (rest !== 0.5) return rest < 0.5 ? floor : floor + 1;
  return floor % 2 ? floor + 1 : floor;
}

function chime(notes: readonly Note[]): Float32Array<ArrayBuffer> {
  const counts = notes.map(([, seconds]) => round(seconds * RATE));
  const samples = new Float32Array(counts.reduce((sum, n) => sum + n, 0));
  let at = 0;
  for (const [index, [frequency]] of notes.entries()) {
    const count = counts[index];
    for (let i = 0; i < count; i++) {
      const phase = (frequency * (i / RATE)) % 1;
      const envelope = Math.min(1, i / 65) * (1 - i / count) ** 0.8;
      const pulse = phase < 0.32 ? 1 : -0.47;
      const triangle = 4 * Math.abs(((2 * phase) % 1) - 0.5) - 1;
      samples[at++] =
        round(envelope * (pulse * 0.7 + triangle * 0.3) * 10500) / 32768;
    }
  }
  return samples;
}

/** The Mersenne Twister sequence that shaped the recorded thunder. */
function noise(seed: number): () => number {
  const mt = new Uint32Array(624);
  const mixed = (i: number) => mt[i - 1] ^ (mt[i - 1] >>> 30);
  mt[0] = 19650218;
  for (let i = 1; i < 624; i++) mt[i] = Math.imul(1812433253, mixed(i)) + i;
  let i = 1;
  const wrap = () => {
    if (++i < 624) return;
    mt[0] = mt[623];
    i = 1;
  };
  for (let k = 624; k; k--) {
    mt[i] = (mt[i] ^ Math.imul(mixed(i), 1664525)) + seed;
    wrap();
  }
  for (let k = 623; k; k--) {
    mt[i] = (mt[i] ^ Math.imul(mixed(i), 1566083941)) - i;
    wrap();
  }
  mt[0] = 0x80000000;
  let index = 624;
  const next = () => {
    if (index === 624) {
      for (let k = 0; k < 624; k++) {
        const y = (mt[k] & 0x80000000) | (mt[(k + 1) % 624] & 0x7fffffff);
        mt[k] = mt[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      index = 0;
    }
    let y = mt[index++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    return (y ^ (y >>> 18)) >>> 0;
  };
  // Uniform between -1 and 1 with 53 random bits.
  return () =>
    ((next() >>> 5) * 67108864 + (next() >>> 6)) / 4503599627370496 - 1;
}

// A distant roll warns the crew. The strike adds a short crack over the decay.
function thunder(seconds: number, strike: boolean): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(round(seconds * RATE));
  const random = noise(938);
  let rumble = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / RATE;
    rumble = 0.96 * rumble + 0.04 * random();
    const envelope =
      Math.min(1, t / (strike ? 0.004 : 0.18)) * (1 - t / seconds) ** 2;
    const crack = strike ? 0.38 * random() * Math.exp(-32 * t) : 0;
    samples[i] = round((1.45 * rumble + crack) * envelope * 19300) / 32768;
  }
  return samples;
}

export function effect(name: EffectName): Clip {
  const samples =
    name === "storm-warning"
      ? thunder(0.54, false)
      : name === "lightning"
        ? thunder(0.78, true)
        : chime(SCORES[name]);
  return { rate: RATE, samples };
}

// Eight bars at 96 BPM. Bass roots and upper voicings are MIDI notes.
export const MUSIC_RATE = 16000;
const BEAT = (60 / 96) * MUSIC_RATE;
const CHORDS: readonly (readonly [bass: number, harmony: readonly number[]])[] =
  [
    [48, [60, 64, 67, 71]], // Cmaj7
    [45, [60, 64, 67, 72]], // Am7
    [41, [60, 64, 65, 69]], // Fmaj7
    [43, [59, 62, 67, 69]], // Gadd9
    [52, [60, 64, 67, 72]], // C/E
    [45, [60, 64, 69, 71]], // Amadd9
    [50, [60, 62, 65, 69]], // Dm7
    [43, [59, 62, 65, 67]], // G7
  ];
// Offset, length in beats, and pitch for the lead phrase in each bar.
const MELODY: readonly (readonly [number, number, number])[][] = [
  [
    [0, 0.8, 76],
    [1, 0.4, 79],
    [1.5, 0.8, 81],
    [2.5, 1.15, 79],
  ],
  [
    [0, 0.8, 76],
    [1, 0.55, 72],
    [2, 1.1, 74],
    [3.5, 0.35, 76],
  ],
  [
    [0, 1.05, 77],
    [1.5, 0.45, 76],
    [2, 0.8, 72],
    [3, 0.7, 69],
  ],
  [
    [0, 0.65, 74],
    [1, 0.7, 76],
    [2, 1.4, 79],
  ],
  [
    [0, 0.8, 76],
    [1, 0.45, 79],
    [1.5, 0.8, 84],
    [2.5, 1.15, 83],
  ],
  [
    [0, 0.9, 81],
    [1, 0.45, 79],
    [1.5, 1.2, 76],
    [3, 0.55, 72],
  ],
  [
    [0, 0.9, 74],
    [1, 0.5, 77],
    [2, 0.8, 76],
    [3, 0.75, 74],
  ],
  [
    [0, 0.9, 71],
    [1, 0.55, 74],
    [2, 1.5, 72],
  ],
];
export const MUSIC_BARS = CHORDS.length;
const BAR = 4 * BEAT;
export const MUSIC_SAMPLES = MUSIC_BARS * BAR;

/** Writes one bar of the loop. No note crosses a bar line, so the bars can be
 * computed one per frame and in any order. */
export function musicBar(samples: Float32Array, bar: number): void {
  const mix = new Float64Array(BAR);
  const pluck = (
    start: number,
    beats: number,
    midi: number,
    gain: number,
    harmonic: number,
  ) => {
    const offset = round(start * BEAT);
    const count = round(beats * BEAT);
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const step = (2 * Math.PI * frequency) / MUSIC_RATE;
    for (let i = 0; i < count; i++) {
      const envelope = Math.min(
        1,
        i / (MUSIC_RATE * 0.018),
        (count - i) / (MUSIC_RATE * 0.05),
      );
      const tone = Math.sin(step * i) + harmonic * Math.sin(3 * step * i);
      mix[offset + i] += gain * envelope * Math.exp((-2.2 * i) / count) * tone;
    }
  };
  const [bass, harmony] = CHORDS[bar];
  pluck(0, 1.25, bass, 0.25, 0.08);
  pluck(2, 1.2, bass, 0.19, 0.08);
  for (const [beat, voice] of [
    [0.5, 1],
    [1.5, 2],
    [2.5, 3],
    [3.25, 2],
  ])
    pluck(beat, 0.58, harmony[voice], 0.135, 0.12);
  pluck(1, 0.7, harmony[0], 0.085, 0.12);
  for (const [beat, length, note] of MELODY[bar])
    pluck(beat, length, note, 0.26, 0.21);
  const first = bar * BAR;
  for (let i = 0; i < BAR; i++)
    samples[first + i] = round(mix[i] * 30000) / 32768;
}
