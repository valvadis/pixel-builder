import { expect, test, type Page } from "@playwright/test";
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

test("zapisuje jeden medal za planszę, zachowuje starsze i pozwala je osobno zresetować", async ({
  page,
}) => {
  await installFrames(page);
  await installPads(page, [0, 1]);
  await freshPage(page);
  await page.evaluate(() => {
    localStorage.setItem("pixel-builders/medals/catholic-church/silver", "1");
    localStorage.setItem("pixel-builders/medals/catholic-church/gold", "1");
  });
  await freshPage(page);
  await chooseWithKeyboard(page, "play");
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  await tap(page, 0, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  const elapsed = await page.evaluate(() => window.testMissionFrames());
  await run(page, planLevel(levels[0], elapsed));
  await expect(
    page.getByRole("heading", { name: "Gratulacje!" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: medal })).toBeVisible();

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
  await expect(
    choice(page, "level-0").getByRole("img", { name: medal }),
  ).toHaveCount(1);
  await expect(
    choice(page, "level-1").getByRole("img", { name: medal }),
  ).toHaveCount(1);
  await expect(choice(page, "level-2").getByRole("img")).toHaveCount(0);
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
  await expect(page.locator(".level-medals").getByRole("img")).toHaveCount(0);
});
