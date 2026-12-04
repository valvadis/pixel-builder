import { GameStage, titlePanorama, type Layer } from "../adapters/art";
import { createAudio } from "../adapters/audio";
import type { GameEvent, GameState, LevelDefinition } from "../domain";
import type { CrewAppearance } from "../config";

export interface FrameView {
  screen: "menu" | "game" | "results";
  state: GameState;
  level: LevelDefinition;
  events: readonly GameEvent[];
  muted: boolean;
  music: boolean;
  appearances: CrewAppearance;
}

function layer(): Layer {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 240;
  const paper = canvas.getContext("2d");
  if (!paper) throw new Error("Brak obsługi Canvas 2D");
  return { paper, image: canvas };
}

/** Runs the 60 Hz loop on one 320 × 240 canvas. Every frame first samples the
 * inputs and advances the simulation, then draws, then plays new sounds. */
export function createGame(
  parent: HTMLElement,
  frame: (deltaMs: number) => FrameView,
  bindInput: () => () => void,
): () => void {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 240;
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.imageRendering = "pixelated";
  const screen = canvas.getContext("2d", { alpha: false });
  if (!screen) throw new Error("Brak obsługi Canvas 2D");
  screen.imageSmoothingEnabled = false;
  screen.fillStyle = "#1D2B53";
  screen.fillRect(0, 0, 320, 240);
  parent.append(canvas);

  const panoramas = new Map<boolean, Layer>();
  const panorama = (finished: boolean) => {
    let art = panoramas.get(finished);
    if (!art) {
      art = layer();
      titlePanorama(art.paper, finished);
      panoramas.set(finished, art);
    }
    return art.image;
  };
  const game = layer();
  const stage = new GameStage(() => layer());
  const unbind = bindInput();
  const audio = createAudio();

  let shown: CanvasImageSource | undefined;
  const show = (image: CanvasImageSource, changed = false) => {
    if (shown === image && !changed) return;
    screen.drawImage(image, 0, 0);
    shown = image;
  };

  let last: number | undefined;
  let request = 0;
  const tick = (time: number) => {
    request = requestAnimationFrame(tick);
    const view = frame(last === undefined ? 0 : Math.max(0, time - last));
    last = time;
    if (view.screen === "game") {
      const repaint = !stage.current(view.level, view.state);
      if (repaint)
        stage.paint(
          game.paper,
          view.level,
          view.state,
          view.events,
          view.appearances,
        );
      show(game.image, repaint);
    } else show(panorama(view.screen === "results"));
    audio.update(view.events, view.muted, view.music);
  };
  request = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(request);
    unbind();
    audio.dispose();
    canvas.remove();
  };
}
