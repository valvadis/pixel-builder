import { expect, test, type Page } from "@playwright/test";
import { type LevelDefinition } from "../../src/domain";
import { levels } from "../../src/levels";
import { installFrames } from "./frames";
import { connectPad, dropPad, installPads, setPad, tapPad } from "./pads";
import { boot, chooseWithKeyboard, run, tap } from "./game";
import { expectCrewPause, expectInterruption } from "./actions";
import { expectHands, expectWorkerAt } from "./workers";

const stage = (page: Page) => page.locator("#stage");
const button = (page: Page, key: string) => page.locator(`[data-id="${key}"]`);

async function home(page: Page) {
  await page.goto("./");
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
}
async function keyboardStart(page: Page) {
  await chooseWithKeyboard(page, "play");
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await chooseWithKeyboard(page, "start");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
}

async function reachOuterBase(
  page: Page,
  level: LevelDefinition,
  id: number,
  fromRight: boolean,
) {
  const bases = level.slots
    .filter((s) => s.floorY === level.ground.y && s.supportId === null)
    .map((s) => s.x);
  const x = fromRight ? Math.max(...bases) : Math.min(...bases);
  // Allow the browser to observe a runner anywhere in the outer brick's width.
  const y = level.ground.y;
  await expectWorkerAt(
    page,
    id,
    { x: fromRight ? x - 8 : x, y },
    { x: fromRight ? x : x + 8, y },
  );
}

test("zmiana dźwięku i klawisza, odświeżenie oraz odrzucony pełny ekran", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new Error("Brak uprawnień"));
  });
  await home(page);
  const settingsBox = await button(page, "settings").boundingBox();
  if (!settingsBox) throw new Error("Brak przycisku ustawień.");
  await page.mouse.click(
    settingsBox.x + settingsBox.width / 2,
    settingsBox.y + settingsBox.height / 2,
  );
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await expect(button(page, "play")).toBeFocused();
  await chooseWithKeyboard(page, "settings");
  const choices = page.locator("#interface .choice");
  await expect(choices).toHaveCount(7);
  await expect(choices.locator("> svg")).toHaveCount(7);
  const mute = button(page, "mute");
  const original = await mute.locator("kbd").innerText();
  await chooseWithKeyboard(page, "mute");
  await expect(mute.locator("kbd")).not.toHaveText(original);
  const updated = await mute.locator("kbd").innerText();
  await chooseWithKeyboard(page, "keys");
  await expect(page.locator(".keygrid .choice > svg")).toHaveCount(10);
  await chooseWithKeyboard(page, "bind-0-action");
  await page.keyboard.press("KeyQ");
  await expect(button(page, "bind-0-action")).toContainText("Q");
  await expect(page.locator('[data-id$="-grip"]')).toHaveCount(0);
  await page.reload();
  await chooseWithKeyboard(page, "settings");
  await expect(button(page, "mute").locator("kbd")).toHaveText(updated);
  await chooseWithKeyboard(page, "keys");
  await expect(button(page, "bind-0-action")).toContainText("Q");
  await chooseWithKeyboard(page, "back");
  await chooseWithKeyboard(page, "fullscreen");
  await expect(
    page.getByText(/F11/).filter({ visible: true }).last(),
  ).toBeVisible();
  await chooseWithKeyboard(page, "back");
  await keyboardStart(page);
  await page.keyboard.press("KeyQ");
  await expectHands(page, 1, true);
});

test("dwie osoby budują z klawiatury, wznawiają ten sam mur i zaczynają nową budowę po wyjściu", async ({
  page,
}) => {
  await home(page);
  await keyboardStart(page);
  await expect(page.locator("#hud")).toBeVisible();
  const canvas = page.locator("#world canvas");
  const level = levels[0];
  const [spawn1, spawn2] = level.spawns;
  await expectWorkerAt(page, 1, spawn1);
  await expectWorkerAt(page, 2, spawn2);
  const emptyBoard = await canvas.evaluate((element) =>
    (element as HTMLCanvasElement).toDataURL(),
  );
  await page.keyboard.press("Enter");
  await expectHands(page, 1, true);
  const boundary = level.ground.right;
  const y = level.ground.y;
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("KeyD");
  await expectWorkerAt(page, 2, { x: boundary, y });
  // Watch P1 enter passing range before P2 can obscure the blue cap.
  await expectWorkerAt(
    page,
    1,
    { x: boundary - 12, y },
    { x: boundary - 6, y },
  );
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("KeyD");
  await page.keyboard.press("Enter");
  await expectHands(page, 2, true);
  await expectHands(page, 1, false);
  await page.keyboard.down("ArrowLeft");
  await page.keyboard.down("ArrowUp");
  await page.keyboard.down("KeyA");
  await reachOuterBase(page, levels[0], 2, true);
  await page.keyboard.up("KeyA");
  await page.keyboard.press("KeyF");
  await expectHands(page, 2, false);
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[0].blueprint.length,
  );
  // P1 climbed while the second player approached the base from the right.
  await expectWorkerAt(
    page,
    1,
    { x: level.ground.left, y: level.evacuation.y },
    { x: level.ground.right, y: level.ground.y - 8 },
  );
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.up("ArrowUp");
  expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expectCrewPause(page);
  await expect(stage(page)).not.toContainText(/opuszczeniu okna/i);
  await chooseWithKeyboard(page, "resume");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[0].blueprint.length,
  );
  await page.keyboard.press("KeyF");
  await expectHands(page, 2, true);
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[0].blueprint.length,
  );
  await page.keyboard.press("KeyF");
  await expectHands(page, 2, false);
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[0].blueprint.length,
  );
  await page.keyboard.press("Escape");
  await expectCrewPause(page);
  await page.keyboard.press("Escape");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[0].blueprint.length,
  );
  await page.keyboard.press("Escape");
  await expectCrewPause(page);
  await chooseWithKeyboard(page, "interrupt");
  await expectInterruption(page);
  await chooseWithKeyboard(page, "exit");
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await keyboardStart(page);
  await expectWorkerAt(page, 1, spawn1);
  await expectWorkerAt(page, 2, spawn2);
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[0].blueprint.length,
  );
  // The cleared level must also be repainted from the original cached canvas.
  await expect
    .poll(() =>
      canvas.evaluate(
        (element, initial) =>
          (element as HTMLCanvasElement).toDataURL() === initial,
        emptyBoard,
      ),
    )
    .toBe(true);
});

test("pad i klawiatura grają razem; utrata pada wymaga nowego przypisania i wznowienia", async ({
  page,
}) => {
  await installPads(page, [2]);
  await home(page);
  await tapPad(page, 2, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await tapPad(page, 2, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await tapPad(page, 2, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  const [first, second] = levels[0].spawns;
  await expectWorkerAt(page, 1, first);
  await expectWorkerAt(page, 2, second);
  await setPad(page, 2, [15], [0, 0]);
  await page.keyboard.down("KeyA");
  const middle = (first.x + second.x) / 2;
  await Promise.all([
    expectWorkerAt(
      page,
      1,
      { x: first.x + 8, y: first.y },
      { x: middle, y: first.y },
    ),
    expectWorkerAt(
      page,
      2,
      { x: middle, y: second.y },
      { x: second.x - 8, y: second.y },
    ),
  ]);
  await dropPad(page, 2);
  await page.keyboard.up("KeyA");
  await expectCrewPause(page, /odłączono pad gracza 1/i);
  await connectPad(page, 6);
  await tapPad(page, 6, 0);
  await expectCrewPause(page);
  await tapPad(page, 6, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await tapPad(page, 6, 9);
  await expectCrewPause(page);
  await tapPad(page, 6, 9);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await dropPad(page, 6);
  await expectCrewPause(page, /odłączono pad gracza 1/i);
  await page.keyboard.press("Escape");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
});

test("bez Gamepad API wyjaśnia sterowanie i pozwala grać klawiaturą", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "getGamepads", { value: undefined }),
  );
  await home(page);
  await chooseWithKeyboard(page, "play");
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await expect(stage(page)).toContainText(
    /Gamepad API|API padów|obsług.*pad|pad.*niedostępn/i,
  );
  await chooseWithKeyboard(page, "start");
  await page.keyboard.press("Enter");
  await expectHands(page, 1, true);
});

test("pauza pozwala przestawić klawisz i przełączyć grę solo podczas tej samej budowy", async ({
  page,
}) => {
  const level = levels[0];
  const target = level.slots.find((slot) => slot.floorY === level.ground.y)!;
  const [first, second] = level.spawns;
  await installFrames(page);
  await installPads(page, [0, 1]);
  await page.goto("./");
  await boot(page);
  await tap(page, 0, 0);
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  await tap(page, 0, 0);
  await tap(page, 0, 0);
  await run(page, [
    {
      ticks: (target.x - first.x) / 2,
      commands: [
        { x: 1, y: 0, action: false },
        { x: 0, y: 0, action: false },
      ],
    },
  ]);
  await tap(page, 0, 0);
  const progress = page.locator("#progress");
  await expect(progress).toHaveText("1 / " + level.blueprint.length);
  await tap(page, 1, 9);
  await expectCrewPause(page);
  await chooseWithKeyboard(page, "keys");
  await chooseWithKeyboard(page, "bind-0-action");
  await page.keyboard.press("KeyJ");
  await expect(button(page, "bind-0-action")).toContainText("J");
  await chooseWithKeyboard(page, "back");
  await expect(button(page, "keys")).toBeFocused();
  await chooseWithKeyboard(page, "crew");
  await expect(button(page, "appearance-1")).toHaveCount(0);
  await chooseWithKeyboard(page, "resume");
  await expect(page.getByRole("img", { name: /^Gracz 2, / })).toHaveCount(0);
  await expectWorkerAt(page, 1, { x: target.x, y: level.ground.y });
  await expect(progress).toHaveText("1 / " + level.blueprint.length);

  const press = async (key: string) => {
    await page.keyboard.press(key);
    await page.evaluate(() => window.testFrames(2));
  };
  await press("Enter");
  await expect(progress).toHaveText("1 / " + level.blueprint.length);
  await press("KeyJ");
  await expect(progress).toHaveText("0 / " + level.blueprint.length);
  await expectHands(page, 1, true);
  await press("KeyJ");
  await expect(progress).toHaveText("1 / " + level.blueprint.length);

  await tap(page, 0, 9);
  await chooseWithKeyboard(page, "crew");
  await expect(button(page, "appearance-1")).toContainText("Pad 2");
  await chooseWithKeyboard(page, "resume");
  await expectWorkerAt(page, 2, second);
  await expectHands(page, 2, false);
  await expect(progress).toHaveText("1 / " + level.blueprint.length);
  await page.reload();
  await boot(page);
  await chooseWithKeyboard(page, "play");
  await expect(button(page, "appearance-0")).toContainText("J");
  await expect(button(page, "appearance-1")).toBeVisible();
});

test("pad przechodzi przez ustawienia, anuluje zmianę klawisza i obsługuje obie decyzje o przerwaniu", async ({
  page,
}) => {
  await installPads(page, [3]);
  await home(page);
  const tap = (buttonIndex: number) => tapPad(page, 3, buttonIndex);
  const active = (id: string) => expect(button(page, id)).toBeFocused();
  await active("play");
  await tap(13);
  await active("settings");
  await tap(0);
  await active("mute");
  await tap(0);
  await expect(button(page, "mute").locator("kbd")).toHaveText("WYŁ.");
  await tap(13);
  await active("music");
  await tap(0);
  await expect(button(page, "music").locator("kbd")).toHaveText("WYŁ.");
  await tap(13);
  await tap(0);
  await expect(button(page, "zone")).toContainText("30%");
  await tap(13);
  await tap(0);
  await active("bind-0-left");
  await tap(0);
  await expect(page.locator("#keynotice")).toContainText("Naciśnij");
  await tap(1);
  await expect(page.locator("#keynotice")).toContainText("anulowana");
  await tap(1);
  await expect(stage(page)).toHaveAttribute("data-screen", "settings");
  await tap(1);
  await active("play");
  await tap(0);
  await tap(0);
  await tap(0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await tap(0);
  await expectHands(page, 1, true);
  await tap(9);
  await expectCrewPause(page);
  await tap(15);
  await tap(0);
  await expectInterruption(page);
  await tap(14);
  await active("exit");
  await tap(15);
  await active("back");
  await tap(0);
  await active("interrupt");
  await tap(1);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expectHands(page, 1, true);
  await tap(9);
  await expectCrewPause(page);
  await tap(15);
  await tap(0);
  await expectInterruption(page);
  await tap(14);
  await tap(0);
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
});

test("wybór poziomu klawiaturą zachowuje ostatnią zatwierdzoną budowę po anulowaniu", async ({
  page,
}) => {
  await home(page);
  await chooseWithKeyboard(page, "play");
  await expect(button(page, "start")).toBeFocused();
  await chooseWithKeyboard(page, "levels");
  await expect(button(page, "level-0")).toBeFocused();
  const outline = await button(page, "level-0").evaluate(
    (row) => getComputedStyle(row).borderColor,
  );
  await expect(button(page, "level-0").locator("svg")).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await expect(button(page, "level-1")).toBeFocused();
  await expect(button(page, "level-0")).toHaveCSS("border-color", outline);
  await expect(button(page, "level-1")).not.toHaveCSS("border-color", outline);
  await page.keyboard.press("Enter");
  await expect(button(page, "level-1")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "level-1")).toHaveCSS("border-color", outline);
  await expect(button(page, "select-level")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await expect(button(page, "start")).toBeFocused();
  await expect(stage(page)).toContainText("Catholic Church");

  // Verify both forms of cancellation after a change to an already confirmed choice.
  for (const cancelWithButton of [false, true]) {
    await chooseWithKeyboard(page, "levels");
    await expect(button(page, "level-1")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await chooseWithKeyboard(page, "level-3");
    await expect(button(page, "level-3")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    if (cancelWithButton) await chooseWithKeyboard(page, "back");
    else await page.keyboard.press("Escape");
    await expect(stage(page)).toHaveAttribute("data-screen", "join");
    await expect(button(page, "levels")).toBeFocused();
    await expect(stage(page)).toContainText("Catholic Church");
    await expect(stage(page)).not.toContainText("History Museum");
  }
  await chooseWithKeyboard(page, "start");
  await expect(page.locator("#hud")).toContainText("Catholic Church");
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[1].blueprint.length,
  );
  await page.keyboard.press("Enter");
  await expectHands(page, 1, true);
  await page.keyboard.down("ArrowRight");
  await reachOuterBase(page, levels[1], 1, false);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[1].blueprint.length,
  );
  await page.keyboard.press("Escape");
  await expectCrewPause(page);
  await chooseWithKeyboard(page, "interrupt");
  await expectInterruption(page);
  await page.keyboard.press("ArrowLeft");
  await expect(button(page, "exit")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await chooseWithKeyboard(page, "play");
  await chooseWithKeyboard(page, "levels");
  await chooseWithKeyboard(page, "level-1");
  await chooseWithKeyboard(page, "select-level");
  await chooseWithKeyboard(page, "start");
  await expect(page.locator("#hud")).toContainText("Catholic Church");
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[1].blueprint.length,
  );
  await expectHands(page, 1, false);
});
