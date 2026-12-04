import { expect, test } from "@playwright/test";
import { levels } from "../../src/levels";
import { planLevel } from "../helpers/campaign";
import { installFrames } from "./frames";
import { boot, chooseWithKeyboard, run, stage, tap } from "./game";
import { installPads } from "./pads";

test("przełącza całą grę na angielski i zapisuje wybór razem z preferencjami", async ({
  page,
}) => {
  await installFrames(page);
  await installPads(page, [0, 1]);
  await page.goto("./");
  await boot(page);
  const choice = (id: string) => page.locator(`[data-id="${id}"]`);
  const select = (id: string) => chooseWithKeyboard(page, id);

  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await select("settings");
  await expect(choice("language")).toHaveText("JęzykPolski");
  await select("music");
  await select("language");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("Pixel Builders · A game for 1–2 players");
  await expect(choice("language")).toHaveAccessibleName("Language English");
  await expect(choice("language")).toBeFocused();
  await expect(choice("music")).toHaveAccessibleName("Music OFF");
  await select("keys");
  await select("bind-0-action");
  await page.keyboard.press("Space");
  await page.evaluate(() => window.testFrames(2));
  await expect(
    page.getByRole("status").filter({ hasText: "Key binding saved." }),
  ).toBeVisible();

  await page.reload();
  await boot(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("button", { name: "Settings" })).toBeVisible();
  await select("settings");
  await expect(choice("music")).toHaveAccessibleName("Music OFF");
  await select("back");

  const englishLevels = [
    "City Hall",
    "Catholic Church",
    "Commercial Centre",
    "History Museum",
    "Memorial Building",
  ];
  await select("manual");
  const manual = page.getByRole("region", { name: "How to play" });
  await expect(manual.getByRole("heading")).toHaveText("Your objective");
  await expect(manual).toContainText("H landing pad");
  await tap(page, 0, 15);
  await expect(manual.getByRole("heading")).toHaveText("Controls");
  await expect(
    manual.getByRole("row", { name: /Action/ }).getByRole("cell"),
  ).toHaveText(["Space", "F"]);
  await tap(page, 0, 15);
  await expect(manual.getByRole("heading")).toHaveText("Building and ladder");
  await tap(page, 0, 15);
  await expect(manual.getByRole("heading")).toHaveText("Hazards");
  await expect(manual).toContainText("Lightning");
  await tap(page, 0, 15);
  await expect(manual.getByRole("heading")).toHaveText("Five levels");
  await expect(manual.locator("figcaption")).toHaveText(englishLevels);
  await tap(page, 0, 1);

  await select("play");
  await expect(page.getByRole("heading")).toHaveText("Assemble your crew");
  await expect(choice("appearance-0")).toHaveAccessibleName(
    "Player 1, appearance: Foreman",
  );
  await select("levels");
  await expect(page.getByRole("heading")).toHaveText("Choose a level");
  await expect(page.locator(".level-option > span:nth-child(2)")).toHaveText(
    englishLevels,
  );
  await select("back");
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  await select("start");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expect(page.locator("#hud .name")).toHaveText("City Hall");
  await expect(page.getByRole("timer")).toHaveAccessibleName("Build time");
  await expect(page.getByRole("group", { name: "Brick count" })).toBeVisible();
  await tap(page, 0, 9);
  await expect(page.getByRole("heading")).toHaveText("Crew");
  await select("interrupt");
  await expect(page.getByRole("heading")).toHaveText(
    "Do you want to quit the game?",
  );
  await select("back");
  await select("resume");
  await run(
    page,
    planLevel(levels[0], await page.evaluate(() => window.testMissionFrames())),
  );
  await expect(page.getByRole("heading")).toHaveText("Congratulations!");
  await expect(
    page.getByRole("img", { name: "Completion medal" }),
  ).toBeVisible();
  await expect(stage(page)).toContainText("City Hall");
  const best = await page.locator("#result-time").innerText();
  await select("home");
  await select("play");
  await select("levels");
  await expect(choice("level-0")).toHaveAccessibleName(
    new RegExp(
      `City Hall.*Completion medal.*Best solo time 00:00.*Best two-player time ${best}`,
    ),
  );
  await select("back");
  await select("back");

  await select("settings");
  await select("reset-settings");
  await expect(page.getByRole("heading")).toHaveText(
    "Restore default settings?",
  );
  await select("confirm-reset");
  await expect(choice("language")).toHaveAccessibleName("Language English");
  await expect(choice("music")).toHaveAccessibleName("Music ON");
  const language = choice("language");
  await expect(language).toBeVisible();
  await tap(page, 0, 12);
  await expect(language).toBeFocused();
  await tap(page, 0, 0);
  await expect(language).toHaveAccessibleName("Język Polski");
  await page.reload();
  await boot(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await select("play");
  await select("levels");
  await expect(choice("level-0")).toHaveAccessibleName(
    new RegExp(
      `Ratusz.*Medal za ukończenie.*Najlepszy czas solo 00:00.*Najlepszy czas w parze ${best}`,
    ),
  );
});
