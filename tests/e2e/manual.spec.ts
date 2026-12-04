import { expect, test } from "@playwright/test";
import { installFrames } from "./frames";
import { boot, chooseWithKeyboard, screenshot, stage, tap } from "./game";
import { installPads } from "./pads";

test("instrukcja pokazuje aktualne klawisze, przeszkody i wszystkie budowle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await installFrames(page);
  await page.goto("./");
  await boot(page);
  const press = async (key: string) => {
    await page.keyboard.press(key);
    await page.evaluate(() => window.testFrames(2));
  };
  await chooseWithKeyboard(page, "settings");
  await chooseWithKeyboard(page, "keys");
  await chooseWithKeyboard(page, "bind-0-action");
  await press("KeyJ");
  await chooseWithKeyboard(page, "back");
  await press("Escape");
  await chooseWithKeyboard(page, "manual");

  const manual = page.getByRole("region", { name: "Instrukcja" });
  const heading = manual.getByRole("heading");
  const layout = () =>
    manual.evaluate((panel) => {
      const items = panel.querySelectorAll(
        ".manual-nav, .manual-pagination > *, .manual-nav > button",
      );
      return [panel, ...items].map((item) => {
        const { x, y, width, height } = item.getBoundingClientRect();
        return [x, y, width, height];
      });
    });
  const figure = manual.locator(".manual-illustration img");
  await expect(heading).toHaveText("Cel gry");
  await expect(manual).toContainText("lądowisko H");
  await expect(manual.locator('[data-id="manual-prev"]')).toBeDisabled();
  await expect(figure).toHaveCSS("animation-name", "manual-frames");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(figure).toHaveCSS("animation-name", "none");
  await expect(manual.locator('[data-id="manual-prev"]')).toBeHidden();
  await expect(manual.locator("nav")).toBeVisible();
  await expect(manual.locator("nav + *")).toHaveCount(0);
  const firstLayout = await layout();
  await screenshot(page, "manual-goal.png");

  await press("ArrowRight");
  await expect(heading).toHaveText("Sterowanie");
  const action = manual.getByRole("row", { name: /Akcja/ });
  await expect(action.getByRole("cell")).toHaveText(["J", "F"]);
  await expect(manual).toContainText("Krzyżak lub lewy drążek");
  expect(await layout()).toEqual(firstLayout);
  await screenshot(page, "manual-controls.png");

  await press("Enter");
  await expect(heading).toHaveText("Budowanie i drabina");
  await expect(manual).toContainText("przytrzymaj akcję");
  expect(await layout()).toEqual(firstLayout);
  await screenshot(page, "manual-building.png");

  await press("ArrowRight");
  await expect(heading).toHaveText("Przeszkody");
  for (const name of ["Pies", "Złodziej", "Paleta", "Piorun"])
    await expect(manual.getByText(name, { exact: true })).toBeVisible();
  expect(await layout()).toEqual(firstLayout);
  await screenshot(page, "manual-hazards.png");

  await press("ArrowRight");
  await expect(heading).toHaveText("Pięć plansz");
  await expect(manual.locator("figcaption")).toHaveText([
    "Ratusz",
    "Kościół katolicki",
    "Centrum handlowe",
    "Muzeum historyczne",
    "Memoriał",
  ]);
  await expect(manual.locator('[data-id="manual-next"]')).toBeDisabled();
  await expect(manual.locator('[data-id="manual-next"]')).toBeHidden();
  await press("ArrowRight");
  await expect(heading).toHaveText("Pięć plansz");
  expect(await layout()).toEqual(firstLayout);
  await screenshot(page, "manual-levels.png");
  await press("ArrowLeft");
  await expect(heading).toHaveText("Przeszkody");
  await press("Escape");
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await expect(page.getByRole("button", { name: "Instrukcja" })).toBeFocused();
});

test("pad przełącza strony instrukcji i wraca do menu", async ({ page }) => {
  await installFrames(page);
  await installPads(page, [0]);
  await page.goto("./");
  await boot(page);

  await tap(page, 0, 13);
  await tap(page, 0, 13);
  await expect(page.getByRole("button", { name: "Instrukcja" })).toBeFocused();
  await tap(page, 0, 0);
  const manual = page.getByRole("region", { name: "Instrukcja" });
  const heading = manual.getByRole("heading");
  await expect(heading).toHaveText("Cel gry");
  await expect(manual.locator("nav + *")).toHaveCount(0);
  await tap(page, 0, 15);
  await expect(heading).toHaveText("Sterowanie");
  await tap(page, 0, 14);
  await expect(heading).toHaveText("Cel gry");
  await tap(page, 0, 0);
  await expect(heading).toHaveText("Sterowanie");
  await tap(page, 0, 1);
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await tap(page, 0, 0);
  await expect(heading).toHaveText("Cel gry");
  await tap(page, 0, 1);
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
});
