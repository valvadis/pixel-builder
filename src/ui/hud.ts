import type { GameSession } from "../application";
import { BRICK_HEIGHT, TICKS_PER_SECOND } from "../domain";
import { formatDuration } from "./duration";
import type { Messages } from "./messages";

export interface Hud {
  update(session: GameSession, messages: Messages): void;
}

// Looks up the HUD nodes once per screen and writes only values that changed.
export function createHud(ui: ParentNode): Hud {
  const find = (id: string) => ui.querySelector<HTMLElement>("#" + id)!;
  const progress = find("progress"),
    clock = find("build-clock"),
    site = find("site-status"),
    storm = find("storm-status");
  const builders = [find("builder-1"), find("builder-2")];
  let bricks = "",
    second = -1,
    report = "",
    weather = "";
  const hidden = [false, false];
  const labels = ["", ""];

  return {
    update(session, { hud, player: playerLabel }) {
      const state = session.state;
      const count =
        state.filled.length + " / " + session.level.blueprint.length;
      if (count !== bricks) progress.textContent = bricks = count;

      const elapsed = Math.floor(state.ticks / TICKS_PER_SECOND);
      if (elapsed !== second) {
        clock.textContent = formatDuration(state.ticks);
        second = elapsed;
      }

      const { prankster, pallet } = state.hazards;
      const warnings: string[] = [];
      if (state.dog.phase === "ladder-push") warnings.push(hud.dog);
      if (prankster.phase === "warning") warnings.push(hud.thief);
      if (prankster.carrying) warnings.push(hud.thiefWithBrick);
      else if (prankster.escape) warnings.push(hud.thiefFleeing);
      if (pallet.phase === "warning" || pallet.phase === "down") {
        const floor =
          (session.level.ground.y - pallet.floorY) / (2 * BRICK_HEIGHT);
        warnings.push(
          pallet.phase === "warning"
            ? hud.palletWarning(floor)
            : hud.palletDown(floor),
        );
      }
      const nextReport = warnings.join(" ");
      if (nextReport !== report) site.textContent = report = nextReport;

      const nextWeather =
        state.hazards.storm.phase === "warning"
          ? hud.storm
          : state.hazards.storm.phase === "flash"
            ? hud.lightning
            : "";
      if (nextWeather !== weather) storm.textContent = weather = nextWeather;

      for (const player of state.players) {
        const index = player.id - 1;
        const element = builders[index];
        const away = !player.active || state.evacuationTicks > 30;
        if (away !== hidden[index]) element.hidden = hidden[index] = away;
        const hands =
          state.ladder.heldBy === player.id
            ? hud.gripping
            : player.carrying
              ? hud.carrying
              : hud.emptyHands;
        const label = `${playerLabel(player.id)}, ${hands}`;
        if (label !== labels[index])
          element.setAttribute("aria-label", (labels[index] = label));
      }
    },
  };
}
