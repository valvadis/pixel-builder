import type { GameSession } from "../application";
import { BRICK_HEIGHT, blockedWarehouse } from "../domain";

export function updateHud(ui: HTMLElement, session: GameSession) {
  const state = session.state;
  const progress = ui.querySelector<HTMLElement>("#progress")!;
  const count = state.filled.length + " / " + session.level.blueprint.length;
  if (progress.textContent !== count) progress.textContent = count;

  const notice = ui.querySelector<HTMLElement>("#dog-status")!;
  const warehouse = state.dog.side === "left" ? "lewym" : "prawym";
  const message =
    state.dog.phase === "warning"
      ? `Słychać szczekanie przy ${warehouse} magazynie.`
      : blockedWarehouse(state.dog) !== undefined
        ? `Pies blokuje wejście do ${state.dog.side === "left" ? "lewego" : "prawego"} magazynu.`
        : "";
  if (notice.textContent !== message) notice.textContent = message;

  const site = ui.querySelector<HTMLElement>("#site-status")!;
  const { prankster, pallet } = state.hazards;
  const warnings: string[] = [];
  if (state.dog.phase === "ladder-push")
    warnings.push("Pies jest przy kołach drabiny.");
  if (prankster.phase === "warning")
    warnings.push("Złodziej czai się przy cegłach.");
  if (prankster.carrying) warnings.push("Złodziej ucieka z cegłą.");
  else if (prankster.escape) warnings.push("Złodziej ucieka.");
  if (pallet.phase === "warning" || pallet.phase === "down") {
    const floor = (session.level.ground.y - pallet.floorY) / (2 * BRICK_HEIGHT);
    const place = floor === 0 ? "na parterze" : `na piętrze ${floor}`;
    warnings.push(
      pallet.phase === "warning"
        ? `Paleta zaraz opadnie ${place}.`
        : `Paleta zajmuje dwa miejsca ${place}.`,
    );
  }
  const report = warnings.join(" ");
  if (site.textContent !== report) site.textContent = report;

  const storm = ui.querySelector<HTMLElement>("#storm-status")!;
  const weather =
    state.hazards.storm.phase === "warning"
      ? "Nadciąga burza. Zejdź z dachu."
      : state.hazards.storm.phase === "flash"
        ? "Piorun na dachu."
        : "";
  if (storm.textContent !== weather) storm.textContent = weather;

  for (const player of state.players) {
    const description = ui.querySelector<HTMLElement>("#builder-" + player.id)!;
    description.hidden = !player.active || state.evacuationTicks > 30;
    const hands =
      state.ladder.heldBy === player.id
        ? "trzyma drabinę"
        : player.carrying
          ? "niesie cegłę"
          : "wolne ręce";
    const label = `Gracz ${player.id}, ${hands}`;
    if (description.getAttribute("aria-label") !== label)
      description.setAttribute("aria-label", label);
  }
}
