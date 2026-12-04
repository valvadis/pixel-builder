import { guideFacade, guideIllustration } from "../adapters/art";
import { keyLabel, type Bindings, type Control } from "../adapters/input";
import type { Language } from "../config";
import type { LevelDefinition } from "../domain";
import { icon } from "./icons";
import { levelName, messages, type Messages } from "./messages";

const chapters = ["goal", "controls", "building", "hazards", "levels"] as const;
export const MANUAL_PAGE_COUNT = chapters.length;

function controlsTable(bindings: Bindings, text: Messages) {
  const { manual } = text;
  const rows = [
    { action: manual.walk, keys: ["left", "right"] },
    { action: manual.climb, keys: ["up", "down"] },
    { action: manual.action, keys: ["action"] },
  ] satisfies readonly { action: string; keys: readonly Control[] }[];
  return `<table class="manual-controls"><thead><tr><th></th><th scope="col">${text.player(1)}</th><th scope="col">${text.player(2)}</th></tr></thead>
    <tbody>${rows
      .map(
        ({ action, keys }) =>
          `<tr><th scope="row">${action}</th>${bindings
            .map(
              (player) =>
                `<td>${keys.map((key) => keyLabel(player[key], text.keys.names)).join(" / ")}</td>`,
            )
            .join("")}</tr>`,
      )
      .join("")}</tbody></table>
    <p><strong>${text.crew.pad}</strong> ${manual.padControls}</p>
    <p><strong>${manual.pause}</strong> ${manual.pauseControls}</p>`;
}

function levelGallery(levels: readonly LevelDefinition[], language: Language) {
  return `<div class="manual-levels">${levels
    .map(
      (level) =>
        `<figure><img alt="" src="${guideFacade(level)}"><figcaption>${levelName(level, language)}</figcaption></figure>`,
    )
    .join("")}</div><p>${messages[language].manual.chooseLevel}</p>`;
}

function navigationButton(
  id: string,
  label: string,
  symbol: "left" | "right" | "cross",
  disabled = false,
) {
  return `<button class="panel-action ${symbol === "cross" ? "cross" : "page-arrow"}" data-id="${id}" aria-label="${label}" ${disabled ? "disabled" : ""}>${icon(symbol)}</button>`;
}

export function manualHTML(
  page: number,
  bindings: Bindings,
  levels: readonly LevelDefinition[],
  language: Language,
) {
  const chapter = chapters[page];
  const text = messages[language];
  const { manual } = text;
  const body =
    chapter === "levels"
      ? levelGallery(levels, language)
      : `<div class="manual-columns"><div class="manual-illustration" aria-hidden="true">
       <img alt="" src="${guideIllustration(chapter, levels[0])}">
     </div><div class="manual-copy">${chapter === "controls" ? controlsTable(bindings, text) : manual[`${chapter}Copy`]}</div></div>`;
  return `<section class="panel manual-panel" aria-label="${text.instructions}">
    <h2>${manual[chapter]}</h2>
    <div class="manual-body">${body}</div>
    <nav class="manual-nav" aria-label="${manual.navigation}">
      <div class="manual-pagination">
        ${navigationButton("manual-prev", manual.previous, "left", page === 0)}
        <span aria-label="${manual.page(page + 1, MANUAL_PAGE_COUNT)}">${page + 1} / ${MANUAL_PAGE_COUNT}</span>
        ${navigationButton("manual-next", manual.next, "right", page === MANUAL_PAGE_COUNT - 1)}
      </div>
      ${navigationButton("back", text.home, "cross")}
    </nav>
  </section>`;
}
