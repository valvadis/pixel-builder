import {
  nightBlend,
  type GameEvent,
  type GameState,
  type LevelDefinition,
} from "../../domain";
import type { CrewAppearance } from "../../config";
import { paintCells, paintSite, SiteAnimation } from "./site";

export interface Layer {
  readonly paper: CanvasRenderingContext2D;
  readonly image: CanvasImageSource;
}

/** The game screen composed from cached layers: day and night backdrops, the
 * wall, and the animated crew on top. Layers are repainted only when the
 * level, the wall or the plan preview changes. */
export class GameStage {
  private readonly background: Layer;
  private readonly night: Layer;
  private readonly construction: Layer;
  private level: LevelDefinition | undefined;
  private painted: GameState | undefined;
  private animation = new SiteAnimation();

  constructor(createLayer: () => Layer) {
    this.background = createLayer();
    this.night = createLayer();
    this.construction = createLayer();
  }

  /** True when the target already shows this very state. */
  current(level: LevelDefinition, state: GameState): boolean {
    return this.level === level && this.painted === state;
  }

  /** Repaints the cached layers that the new state invalidates. */
  refresh(level: LevelDefinition, state: GameState): void {
    const levelChanged = this.level !== level;
    if (levelChanged) {
      paintSite(this.background.paper, level, state.levelIndex);
      paintSite(this.night.paper, level, state.levelIndex, true);
      this.animation = new SiteAnimation();
      this.level = level;
    }
    const preview = state.planPreviewTicks > 0;
    const previousPreview = (this.painted?.planPreviewTicks ?? 0) > 0;
    if (
      levelChanged ||
      this.painted?.filled !== state.filled ||
      previousPreview !== preview
    ) {
      const paper = this.construction.paper;
      paper.clearRect(0, 0, 320, 240);
      paintCells(paper, level, state.filled, preview);
    }
  }

  backdrop(paper: CanvasRenderingContext2D, state: GameState): void {
    const blend = nightBlend(state.ticks);
    paper.drawImage(
      blend === 1 ? this.night.image : this.background.image,
      0,
      0,
    );
    if (blend > 0 && blend < 1) {
      paper.save();
      paper.globalAlpha = blend;
      paper.drawImage(this.night.image, 0, 0);
      paper.restore();
    }
    paper.drawImage(this.construction.image, 0, 0);
  }

  /** Draws the crew and effects, and remembers the state as shown. */
  animate(
    paper: CanvasRenderingContext2D,
    level: LevelDefinition,
    state: GameState,
    events: readonly GameEvent[],
    appearances: CrewAppearance,
  ): void {
    this.animation.paint(paper, level, state, events, appearances);
    this.painted = state;
  }

  paint(
    paper: CanvasRenderingContext2D,
    level: LevelDefinition,
    state: GameState,
    events: readonly GameEvent[],
    appearances: CrewAppearance,
  ): void {
    this.refresh(level, state);
    this.backdrop(paper, state);
    this.animate(paper, level, state, events, appearances);
  }
}
