import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  EFFECTS,
  MUSIC_BARS,
  MUSIC_RATE,
  MUSIC_SAMPLES,
  effect,
  musicBar,
} from "../../src/adapters/audio/synth";

function hash(samples: Float32Array) {
  const pcm = Int16Array.from(samples, (sample) => sample * 32768);
  return createHash("sha256").update(pcm).digest("hex").slice(0, 16);
}

function music() {
  const samples = new Float32Array(MUSIC_SAMPLES);
  for (let bar = 0; bar < MUSIC_BARS; bar++) musicBar(samples, bar);
  return samples;
}

describe("dźwięk", () => {
  it.each(EFFECTS)("efekt %s ma 16-bitowe próbki", (name) => {
    const { rate, samples } = effect(name);
    expect(rate).toBe(22050);
    for (const sample of samples)
      expect(Number.isInteger(sample * 32768)).toBe(true);
  });

  it("zapamiętuje odciski wszystkich dźwięków", () => {
    const prints: Record<string, string> = {};
    for (const name of EFFECTS) prints[name] = hash(effect(name).samples);
    prints.music = hash(music());
    expect(prints).toMatchSnapshot();
  });

  it("muzyka trwa dwadzieścia sekund i nie wychodzi poza zakres", () => {
    const samples = music();
    expect(samples.length / MUSIC_RATE).toBe(20);
    expect(samples.every((sample) => Math.abs(sample) < 1)).toBe(true);
  });

  it("takty muzyki można liczyć w dowolnej kolejności", () => {
    const forward = music();
    const backward = new Float32Array(MUSIC_SAMPLES);
    for (let bar = MUSIC_BARS - 1; bar >= 0; bar--) musicBar(backward, bar);
    expect(backward).toEqual(forward);
  });
});
