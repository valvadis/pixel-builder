import { createHash } from "node:crypto";
import { describe, it, expect } from "vitest";
import {
  paintCells,
  paintSite,
  SiteAnimation,
  titlePanorama,
} from "../../src/adapters/art";
import { GameSession } from "../../src/application";
import type { CrewAppearance } from "../../src/config";
import { LIGHTNING_FLASH, nightBlend } from "../../src/domain";
import type { GameEvent, GameState, LevelDefinition } from "../../src/domain";
import { levels } from "../../src/levels";
import { planLevel } from "../helpers/campaign";
import { createPaper, fingerprint } from "../helpers/paper";

const crew: CrewAppearance = ["blue", "gold"];

/** The frame composition of the game screen, layer by layer. */
class Screen {
  readonly frame = createPaper();
  private readonly background = createPaper();
  private readonly night = createPaper();
  private readonly construction = createPaper();
  private level: LevelDefinition | undefined;
  private painted: GameState | undefined;
  private animation = new SiteAnimation();

  /** Repaints the cached layers that the new state invalidates. */
  private refresh(level: LevelDefinition, state: GameState) {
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

  paint(
    level: LevelDefinition,
    state: GameState,
    events: readonly GameEvent[],
    appearances: CrewAppearance,
    backdrop = true,
  ) {
    this.refresh(level, state);
    const paper = this.frame.paper;
    if (!backdrop) paper.clearRect(0, 0, 320, 240);
    else {
      const blend = nightBlend(state.ticks);
      paper.drawImage(
        blend === 1 ? this.night.layer : this.background.layer,
        0,
        0,
      );
      if (blend > 0 && blend < 1) {
        paper.save();
        paper.globalAlpha = blend;
        paper.drawImage(this.night.layer, 0, 0);
        paper.restore();
      }
      paper.drawImage(this.construction.layer, 0, 0);
    }
    this.animation.paint(paper, level, state, events, appearances);
    this.painted = state;
    return this.frame.bitmap;
  }
}

describe("obraz gry", () => {
  it("maluje te same panoramy, place i mury", () => {
    const prints: Record<string, string> = {};
    for (const finished of [false, true]) {
      const { paper, bitmap } = createPaper();
      titlePanorama(paper, finished);
      prints[finished ? "panorama finałowa" : "panorama tytułowa"] =
        fingerprint(bitmap);
    }
    for (const [index, level] of levels.entries()) {
      for (const night of [false, true]) {
        const { paper, bitmap } = createPaper();
        paintSite(paper, level, index, night);
        prints[level.id + (night ? " nocą" : " w dzień")] = fingerprint(bitmap);
      }
      const plan = createPaper();
      paintCells(plan.paper, level, level.blueprint, true);
      prints[level.id + ", gotowy mur z planem"] = fingerprint(plan.bitmap);
      const all = createPaper();
      paintCells(
        all.paper,
        level,
        level.slots.map((slot) => slot.id),
        false,
      );
      prints[level.id + ", wszystkie pola"] = fingerprint(all.bitmap);
    }
    expect(prints).toMatchSnapshot();
  });

  it("odtwarza budowę ratusza klatka po klatce", { timeout: 30000 }, () => {
    const level = levels[0];
    const session = new GameSession([level]);
    session.start(0, 2);
    const screen = new Screen();
    const seen = new Set<string>();
    const reels: string[] = [];
    let reel = createHash("sha256");
    let frames = 0;
    const phases = { day: 0, twilight: 0, night: 0 };
    const cut = () => {
      reels.push(reel.digest("hex").slice(0, 16));
      reel = createHash("sha256");
    };
    for (const run of planLevel(level, 0, 2))
      for (let n = 0; n < run.ticks; n++) {
        const events = session.tick(run.commands);
        const { ticks, evacuationTicks } = session.state;
        for (const event of events) seen.add(event.type);
        // Every tick advances the animation. Its layer alone is recorded on
        // two ticks out of three. The slower whole frame is composed for each
        // event, on every fiftieth tick and through the flight.
        const whole =
          events.length > 0 ||
          ticks % 50 === 0 ||
          (evacuationTicks > 0 && ticks % 4 === 0);
        const bitmap = screen.paint(level, session.state, events, crew, whole);
        if (whole) {
          frames++;
          const blend = nightBlend(ticks);
          if (blend === 0) phases.day++;
          else if (blend === 1) phases.night++;
          else phases.twilight++;
        }
        if (whole || ticks % 3) reel.update(bitmap.data);
        if (ticks % 1000 === 0) cut();
      }
    cut();
    expect(session.state.phase).toBe("levelComplete");
    expect({
      ticks: session.state.ticks,
      frames,
      phases,
      events: [...seen].sort(),
      reels,
    }).toMatchSnapshot();
  });

  it("maluje błysk, migającą postać i pozostałe mundury", () => {
    const level = levels[3];
    const session = new GameSession(levels);
    session.start(3, 2);
    for (let n = 0; n < 40; n++) session.tick();
    const [first, second] = session.state.players;
    const struck: GameState = {
      ...session.state,
      filled: level.blueprint.slice(0, 9),
      players: [
        { ...first, invulnerableTicks: 24 },
        { ...second, carrying: true, facing: -1 },
      ],
      hazards: {
        ...session.state.hazards,
        storm: { phase: "flash", remaining: LIGHTNING_FLASH - 1 },
      },
    };
    const prints: Record<string, string> = {};
    for (const appearances of [
      ["mint", "violet"],
      ["red", "blue"],
    ] as const) {
      const bitmap = new Screen().paint(level, struck, [], appearances);
      prints[appearances.join(" i ")] = fingerprint(bitmap);
    }
    const calm = {
      ...struck,
      hazards: session.state.hazards,
      players: [first, { ...second, forcedFall: true }] as const,
    };
    prints["upadek bez błysku"] = fingerprint(
      new Screen().paint(level, calm, [], crew),
    );
    expect(new Set(Object.values(prints)).size).toBe(3);
    expect(prints).toMatchSnapshot();
  });
});
