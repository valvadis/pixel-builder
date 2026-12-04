import { expect, test, type Page } from "@playwright/test";
import type { CrewSize } from "../../src/domain";
import { levels } from "../../src/levels";
import { planLevel } from "../helpers/campaign";
import { installFrames } from "./frames";
import { installPads } from "./pads";
import { boot, chooseWithKeyboard, run, screenshot, stage, tap } from "./game";

const choice = (page: Page, name: string) =>
  page.locator(`[data-id="${name}"]`);
const medal = "Medal za ukończenie";

async function freshPage(page: Page) {
  await page.goto("./");
  await boot(page);
}

test("zapisuje osobne czasy solo i w parze, a medal nie przesuwa kolumn", async ({
  page,
}) => {
  await installFrames(page);
  await installPads(page, [0, 1]);
  await freshPage(page);
  await page.evaluate(() => {
    localStorage.setItem("pixel-builders/medals/catholic-church/silver", "1");
    localStorage.setItem("pixel-builders/medals/catholic-church/gold", "1");
    localStorage.setItem(
      "pixel-builders/medals/commercial-centre/time-7200",
      "1",
    );
  });
  await freshPage(page);
  const townHall = choice(page, "level-0");
  const times = (crew: CrewSize) =>
    page.locator(`.level-time[data-crew="${crew}"] .best-time`);
  const columnPositions = (crew: CrewSize) =>
    times(crew).evaluateAll((entries) =>
      entries.map((entry) => {
        const { left, right, y } = entry.getBoundingClientRect();
        return { left, right, y };
      }),
    );
  const emptyTimes = levels.map(() => "00:00");

  await chooseWithKeyboard(page, "play");
  await chooseWithKeyboard(page, "levels");
  await expect(times(1)).toHaveText(emptyTimes);
  await expect(times(2)).toHaveText(emptyTimes);
  await expect(townHall.getByRole("img", { name: medal })).toHaveCount(0);
  const [soloBefore, duoBefore] = await Promise.all([
    columnPositions(1),
    columnPositions(2),
  ]);
  for (const column of [soloBefore, duoBefore]) {
    expect(new Set(column.map(({ left }) => left)).size).toBe(1);
    expect(new Set(column.map(({ right }) => right)).size).toBe(1);
  }
  await chooseWithKeyboard(page, "back");
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  await chooseWithKeyboard(page, "start");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  const finish = async (crew: CrewSize) => {
    const elapsed = await page.evaluate(() => window.testMissionFrames());
    await run(page, planLevel(levels[0], elapsed, crew), crew);
    await expect(
      page.getByRole("heading", { name: "Gratulacje!" }),
    ).toBeVisible();
    await expect(page.getByRole("img", { name: medal })).toBeVisible();
    const time = page.locator("#result-time");
    await expect(time).toHaveText(/^\d{2}:\d{2}$/);
    return time.innerText();
  };
  await page.evaluate(() => window.testFrames(3600));
  await expect(page.getByRole("timer")).toHaveText("01:00");
  const slower = await finish(2);
  await chooseWithKeyboard(page, "home");
  await chooseWithKeyboard(page, "play");
  await chooseWithKeyboard(page, "start");
  const faster = await finish(2);
  expect(faster < slower).toBe(true);

  await chooseWithKeyboard(page, "home");
  await chooseWithKeyboard(page, "play");
  await chooseWithKeyboard(page, "levels");
  await expect(times(1)).toHaveText(emptyTimes);
  await expect(times(2).first()).toHaveText(faster);
  await chooseWithKeyboard(page, "back");
  await chooseWithKeyboard(page, "crew");
  await chooseWithKeyboard(page, "start");
  const solo = await finish(1);

  await freshPage(page);
  await chooseWithKeyboard(page, "settings");
  await chooseWithKeyboard(page, "reset-medals");
  await expect(choice(page, "cancel-reset")).toBeFocused();
  await tap(page, 0, 1);
  await expect(stage(page)).toHaveAttribute("data-screen", "settings");
  await chooseWithKeyboard(page, "mute");
  await chooseWithKeyboard(page, "music");
  await chooseWithKeyboard(page, "reset-settings");
  await chooseWithKeyboard(page, "confirm-reset");
  await expect(choice(page, "mute")).toContainText("WŁ.");
  await expect(choice(page, "music")).toContainText("WŁ.");

  await chooseWithKeyboard(page, "back");
  await chooseWithKeyboard(page, "play");
  await chooseWithKeyboard(page, "levels");
  for (const id of ["level-0", "level-1", "level-2"])
    await expect(
      choice(page, id).getByRole("img", { name: medal }),
    ).toHaveCount(1);
  await expect(times(1)).toHaveText([solo, ...emptyTimes.slice(1)]);
  await expect(times(2)).toHaveText([faster, ...emptyTimes.slice(1)]);
  expect(await columnPositions(1)).toEqual(soloBefore);
  expect(await columnPositions(2)).toEqual(duoBefore);
  await expect(
    choice(page, "level-3").getByRole("img", { name: medal }),
  ).toHaveCount(0);
  await screenshot(page, "medals.png");
  await chooseWithKeyboard(page, "back");
  await chooseWithKeyboard(page, "back");
  await chooseWithKeyboard(page, "settings");
  await chooseWithKeyboard(page, "mute");
  await chooseWithKeyboard(page, "music");
  await chooseWithKeyboard(page, "reset-settings");
  await chooseWithKeyboard(page, "cancel-reset");
  await chooseWithKeyboard(page, "reset-medals");
  await chooseWithKeyboard(page, "confirm-reset");
  await freshPage(page);
  await chooseWithKeyboard(page, "settings");
  await expect(choice(page, "mute")).toContainText("WYŁ.");
  await expect(choice(page, "music")).toContainText("WYŁ.");
  await chooseWithKeyboard(page, "back");
  await chooseWithKeyboard(page, "play");
  await chooseWithKeyboard(page, "levels");
  await expect(page.getByRole("img", { name: medal })).toHaveCount(0);
  await expect(times(1)).toHaveText(emptyTimes);
  await expect(times(2)).toHaveText(emptyTimes);
});
