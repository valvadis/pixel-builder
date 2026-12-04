import type { GameSession } from "../application";
import { BRICK_HEIGHT } from "../domain";
import { formatDuration } from "./duration";
import type { Messages } from "./messages";

export function updateHud(
  ui: HTMLElement,
  session: GameSession,
  { hud, player: playerLabel }: Messages,
) {
  const state = session.state;
  const progress = ui.querySelector<HTMLElement>("#progress")!;
  const count = state.filled.length + " / " + session.level.blueprint.length;
  if (progress.textContent !== count) progress.textContent = count;

  const clock = ui.querySelector<HTMLElement>("#build-clock")!;
  const time = formatDuration(state.ticks);
  if (clock.textContent !== time) clock.textContent = time;

  const site = ui.querySelector<HTMLElement>("#site-status")!;
  const { prankster, pallet } = state.hazards;
  const warnings: string[] = [];
  if (state.dog.phase === "ladder-push") warnings.push(hud.dog);
  if (prankster.phase === "warning") warnings.push(hud.thief);
  if (prankster.carrying) warnings.push(hud.thiefWithBrick);
  else if (prankster.escape) warnings.push(hud.thiefFleeing);
  if (pallet.phase === "warning" || pallet.phase === "down") {
    const floor = (session.level.ground.y - pallet.floorY) / (2 * BRICK_HEIGHT);
    warnings.push(
      pallet.phase === "warning"
        ? hud.palletWarning(floor)
        : hud.palletDown(floor),
    );
  }
  const report = warnings.join(" ");
  if (site.textContent !== report) site.textContent = report;

  const storm = ui.querySelector<HTMLElement>("#storm-status")!;
  const weather =
    state.hazards.storm.phase === "warning"
      ? hud.storm
      : state.hazards.storm.phase === "flash"
        ? hud.lightning
        : "";
  if (storm.textContent !== weather) storm.textContent = weather;

  for (const player of state.players) {
    const description = ui.querySelector<HTMLElement>("#builder-" + player.id)!;
    description.hidden = !player.active || state.evacuationTicks > 30;
    const hands =
      state.ladder.heldBy === player.id
        ? hud.gripping
        : player.carrying
          ? hud.carrying
          : hud.emptyHands;
    const label = `${playerLabel(player.id)}, ${hands}`;
    if (description.getAttribute("aria-label") !== label)
      description.setAttribute("aria-label", label);
  }
}
