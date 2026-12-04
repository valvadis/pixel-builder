import type { GameEvent } from "../../domain";
import {
  EFFECTS,
  MUSIC_BARS,
  MUSIC_RATE,
  MUSIC_SAMPLES,
  effect,
  musicBar,
  type Clip,
  type EffectName,
} from "./synth";

const MUSIC_VOLUME = 0.24;
const EFFECT_VOLUME = 0.55;
// Browsers keep the audio locked until the first gesture of the player.
const GESTURES = ["touchstart", "touchend", "mousedown", "mouseup", "keydown"];

export interface Audio {
  /** Called once per frame. Also computes the sounds, one piece per call. */
  update(
    events: readonly GameEvent[],
    muted: boolean,
    musicEnabled: boolean,
  ): void;
  dispose(): void;
}

const silent: Audio = { update() {}, dispose() {} };

function buffer(context: AudioContext, { rate, samples }: Clip): AudioBuffer {
  try {
    const result = context.createBuffer(1, samples.length, rate);
    result.copyToChannel(samples, 0);
    return result;
  } catch {
    // The context does not accept this sample rate. Resample by interpolation.
    const length = Math.ceil((samples.length * context.sampleRate) / rate);
    const result = context.createBuffer(1, length, context.sampleRate);
    const data = result.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const at = (i * rate) / context.sampleRate;
      const left = Math.min(Math.floor(at), samples.length - 1);
      const right = Math.min(left + 1, samples.length - 1);
      data[i] = samples[left] + (samples[right] - samples[left]) * (at - left);
    }
    return result;
  }
}

export function createAudio(): Audio {
  const Context: typeof AudioContext | undefined =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Context) return silent;
  const context = new Context();

  const effectsOut = context.createGain();
  effectsOut.gain.value = EFFECT_VOLUME;
  effectsOut.connect(context.destination);
  const musicOut = context.createGain();
  musicOut.gain.value = MUSIC_VOLUME;
  musicOut.connect(context.destination);

  const effects = new Map<EffectName, AudioBuffer>();
  const playing = new Set<AudioBufferSourceNode>();
  const score = new Float32Array(MUSIC_SAMPLES);
  let bars = 0;
  let loop: AudioBuffer | undefined;
  let music: AudioBufferSourceNode | undefined;
  let position = 0;
  let startedAt = 0;
  let muted = false;

  const prepare = (name: EffectName) => {
    let ready = effects.get(name);
    if (!ready) {
      ready = buffer(context, effect(name));
      effects.set(name, ready);
    }
    return ready;
  };

  /** Computes one missing piece. Music comes last, and only if it is wanted. */
  const compute = (musicEnabled: boolean) => {
    const missing = EFFECTS.find((name) => !effects.has(name));
    if (missing) prepare(missing);
    else if (musicEnabled && !loop) {
      musicBar(score, bars++);
      if (bars === MUSIC_BARS)
        loop = buffer(context, { rate: MUSIC_RATE, samples: score });
    }
  };

  const pauseMusic = () => {
    if (!music || !loop) return;
    position = (position + context.currentTime - startedAt) % loop.duration;
    music.stop();
    music.disconnect();
    music = undefined;
  };

  const playMusic = () => {
    if (music || !loop) return;
    music = context.createBufferSource();
    music.buffer = loop;
    music.loop = true;
    music.connect(musicOut);
    startedAt = context.currentTime;
    music.start(0, position);
  };

  const unlock = () => {
    if (context.state !== "running") void context.resume().catch(() => {});
  };
  const suspend = () => {
    if (document.hidden || !document.hasFocus()) void context.suspend();
  };
  const wake = () => {
    if (!document.hidden) unlock();
  };
  const visibility = () => (document.hidden ? suspend() : wake());
  for (const gesture of GESTURES)
    document.body.addEventListener(gesture, unlock);
  window.addEventListener("blur", suspend);
  window.addEventListener("focus", wake);
  document.addEventListener("visibilitychange", visibility);

  return {
    update(events, mute, musicEnabled) {
      compute(musicEnabled);
      if (context.state !== "running") return;
      if (musicEnabled) playMusic();
      else pauseMusic();

      if (mute && !muted) for (const source of playing) source.stop();
      muted = mute;
      if (mute) return;
      for (const event of events) {
        const name =
          event.type === "recover" || event.type === "brick-theft"
            ? "pickup"
            : event.type;
        const source = context.createBufferSource();
        source.buffer = prepare(name);
        source.connect(effectsOut);
        source.onended = () => {
          playing.delete(source);
          source.disconnect();
        };
        playing.add(source);
        source.start();
      }
    },
    dispose() {
      for (const gesture of GESTURES)
        document.body.removeEventListener(gesture, unlock);
      window.removeEventListener("blur", suspend);
      window.removeEventListener("focus", wake);
      document.removeEventListener("visibilitychange", visibility);
      void context.close().catch(() => {});
    },
  };
}
