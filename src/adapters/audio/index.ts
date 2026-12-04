import type Phaser from "phaser";
import type { GameEvent } from "../../domain";

const clips = import.meta.glob<string>("./sounds/*.wav", {
  query: "?url",
  import: "default",
  eager: true,
});

export function loadAudio(scene: Phaser.Scene) {
  for (const [path, url] of Object.entries(clips)) {
    const key = path.slice("./sounds/".length, -4);
    scene.load.audio(key, url);
  }
}

export function createAudio(scene: Phaser.Scene) {
  let music: Phaser.Sound.BaseSound | undefined;
  let effectsMuted = false;
  scene.events.once("shutdown", () => music?.destroy());

  return (
    events: readonly GameEvent[],
    muted: boolean,
    musicEnabled: boolean,
  ) => {
    if (scene.sound.locked) return;
    if (musicEnabled && scene.cache.audio.exists("music")) {
      music ??= scene.sound.add("music", { loop: true, volume: 0.24 });
      if (music.isPaused) music.resume();
      else if (!music.isPlaying) music.play();
    } else if (music?.isPlaying) {
      music.pause();
    }

    if (muted && !effectsMuted) {
      for (const effect of scene.sound.getAllPlaying())
        if (effect !== music) effect.stop();
    }
    effectsMuted = muted;
    if (muted) return;
    for (const event of events) {
      const clip =
        event.type === "recover" || event.type === "brick-theft"
          ? "pickup"
          : event.type;
      if (scene.cache.audio.exists(clip))
        scene.sound.play(clip, { volume: 0.55 });
    }
  };
}
