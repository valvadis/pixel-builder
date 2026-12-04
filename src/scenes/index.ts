import Phaser from "phaser";
import {
  paintSite,
  paintCells,
  SiteAnimation,
  titlePanorama,
} from "../adapters/art";
import { createAudio, loadAudio } from "../adapters/audio";
import {
  nightBlend,
  type GameEvent,
  type GameState,
  type LevelDefinition,
} from "../domain";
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

export function createGame(
  parent: HTMLElement,
  frame: (deltaMs: number) => FrameView,
  bindInput: (keyboard: Phaser.Input.Keyboard.KeyboardPlugin) => () => void,
): Phaser.Game {
  let view: FrameView | undefined;
  class Boot extends Phaser.Scene {
    private playAudio!: ReturnType<typeof createAudio>;

    constructor() {
      super("Boot");
    }
    init() {
      if (this.input.keyboard)
        this.events.once(
          Phaser.Scenes.Events.SHUTDOWN,
          bindInput(this.input.keyboard),
        );
    }
    preload() {
      loadAudio(this);
    }
    create() {
      this.playAudio = createAudio(this);
      // All three canvases stay ready. Switching visibility never consumes an input frame.
      this.scene.launch("Menu");
      this.scene.launch("Game");
      this.scene.launch("Results");
      // Phaser updates from top to bottom. Sample both inputs before drawing this frame.
      this.scene.bringToTop();
    }
    update(_time: number, delta: number) {
      view = frame(delta);
      this.scene.setVisible(view.screen === "menu", "Menu");
      this.scene.setVisible(view.screen === "game", "Game");
      this.scene.setVisible(view.screen === "results", "Results");
      this.playAudio(view.events, view.muted, view.music);
    }
  }

  function surface(scene: Phaser.Scene, key: string) {
    const texture = scene.textures.createCanvas(key, 320, 240);
    if (!texture) throw new Error("Nie udało się utworzyć tekstury " + key);
    scene.add.image(0, 0, key).setOrigin(0);
    return texture;
  }
  class Menu extends Phaser.Scene {
    constructor() {
      super("Menu");
    }
    create() {
      const texture = surface(this, "sunset");
      titlePanorama(texture.context);
      texture.refresh();
    }
  }
  class Results extends Phaser.Scene {
    constructor() {
      super("Results");
    }
    create() {
      const texture = surface(this, "celebration");
      titlePanorama(texture.context, true);
      texture.refresh();
      this.scene.setVisible(false);
    }
  }
  class Game extends Phaser.Scene {
    private texture!: Phaser.Textures.CanvasTexture;
    private readonly background = document.createElement("canvas");
    private readonly night = document.createElement("canvas");
    private readonly construction = document.createElement("canvas");
    private level: LevelDefinition | undefined;
    private painted: GameState | undefined;
    private animation = new SiteAnimation();

    constructor() {
      super("Game");
    }
    create() {
      this.texture = surface(this, "construction");
      for (const layer of [this.background, this.night, this.construction]) {
        layer.width = 320;
        layer.height = 240;
      }
      this.scene.setVisible(false);
    }
    update() {
      if (!view || view.screen !== "game") return;
      const levelChanged = this.level !== view.level;
      if (!levelChanged && this.painted === view.state) return;
      if (levelChanged) {
        const paper = this.background.getContext("2d");
        const night = this.night.getContext("2d");
        if (!paper || !night) throw new Error("Brak obsługi Canvas 2D");
        paintSite(paper, view.level, view.state.levelIndex);
        paintSite(night, view.level, view.state.levelIndex, true);
        this.animation = new SiteAnimation();
        this.level = view.level;
      }
      const preview = view.state.planPreviewTicks > 0;
      const previousPreview = (this.painted?.planPreviewTicks ?? 0) > 0;
      if (
        levelChanged ||
        this.painted?.filled !== view.state.filled ||
        previousPreview !== preview
      ) {
        const paper = this.construction.getContext("2d");
        if (!paper) throw new Error("Brak obsługi Canvas 2D");
        paper.clearRect(
          0,
          0,
          this.construction.width,
          this.construction.height,
        );
        paintCells(paper, view.level, view.state.filled, preview);
      }
      const paper = this.texture.context;
      const blend = nightBlend(view.state.ticks);
      paper.drawImage(blend === 1 ? this.night : this.background, 0, 0);
      if (blend > 0 && blend < 1) {
        paper.save();
        paper.globalAlpha = blend;
        paper.drawImage(this.night, 0, 0);
        paper.restore();
      }
      paper.drawImage(this.construction, 0, 0);
      this.animation.paint(
        paper,
        view.level,
        view.state,
        view.events,
        view.appearances,
      );
      this.texture.refresh();
      this.painted = view.state;
    }
  }
  return new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: 320,
    height: 240,
    backgroundColor: "#1D2B53",
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    banner: false,
    fps: { target: 60, smoothStep: false },
    input: { keyboard: true, mouse: false, touch: false, gamepad: false },
    scale: { mode: Phaser.Scale.NONE },
    scene: [Boot, Menu, Game, Results],
    callbacks: {
      postBoot(game) {
        game.canvas.style.width = "100%";
        game.canvas.style.height = "100%";
        game.canvas.style.imageRendering = "pixelated";
        game.canvas.setAttribute("aria-label", "Pixel Builders — plac budowy");
      },
    },
  });
}
