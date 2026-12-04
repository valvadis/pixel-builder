import { expect, test, type Page } from "./fixtures";
import { type LevelDefinition } from "../../src/domain";
import { levels } from "../../src/levels";
import { installFrames } from "./frames";
import { connectPad, dropPad, installPads, setPad, tapPad } from "./pads";
import { boot, chooseWithKeyboard, pressKey, run, tap } from "./game";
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

function outerBase(level: LevelDefinition, side: "left" | "right") {
  const bases = level.slots
    .filter((s) => s.floorY === level.ground.y && s.supportId === null)
    .map((s) => s.x);
  const x = side === "right" ? Math.max(...bases) : Math.min(...bases);
  return { x, y: level.ground.y };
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
  await expect(choices).toHaveCount(8);
  await expect(choices.locator("> svg")).toHaveCount(8);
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
  // Real keys move both builders while the frame clock counts every step,
  // so each position is checked at rest and never caught in passing.
  await installFrames(page);
  await page.goto("./");
  await boot(page);
  await keyboardStart(page);
  await expect(page.locator("#hud")).toBeVisible();
  const canvas = page.locator("#world canvas");
  const level = levels[0];
  const [spawn1, spawn2] = level.spawns;
  const frames = (count: number) =>
    page.evaluate((n) => window.testFrames(n), count);
  await expectWorkerAt(page, 1, spawn1);
  await expectWorkerAt(page, 2, spawn2);
  const emptyBoard = await canvas.evaluate((element) =>
    (element as HTMLCanvasElement).toDataURL(),
  );
  await pressKey(page, "Enter");
  await expectHands(page, 1, true);
  const y = level.ground.y;
  const wall = { x: level.ground.right, y };
  // P1 stops within passing reach, clear of P2 who is drawn on top of him.
  const handover = { x: wall.x - 12, y };
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("KeyD");
  await frames((handover.x - spawn1.x) / 2);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("KeyD");
  await expectWorkerAt(page, 2, wall);
  await expectWorkerAt(page, 1, handover);
  await pressKey(page, "Enter");
  await expectHands(page, 2, true);
  await expectHands(page, 1, false);
  const base = outerBase(level, "right");
  const rung = { x: level.ladder.x, y: y - 8 };
  const framesToBase = (wall.x - base.x) / 2;
  // With Up held, P1 grabs the ladder 4 px before its column, then climbs.
  const framesToRung = (handover.x - rung.x - 4 + y - rung.y) / 2;
  await page.keyboard.down("ArrowLeft");
  await page.keyboard.down("ArrowUp");
  await page.keyboard.down("KeyA");
  await frames(framesToBase);
  await page.keyboard.up("KeyA");
  await expectWorkerAt(page, 2, base);
  // P2 lays the brick while P1 is still on his way to the ladder.
  await page.keyboard.press("KeyF");
  await frames(framesToRung - framesToBase);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.up("ArrowUp");
  await expectHands(page, 2, false);
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[0].blueprint.length,
  );
  await expectWorkerAt(page, 1, rung);
  expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expectCrewPause(page);
  await expect(stage(page)).not.toContainText(/opuszczeniu okna/i);
  await chooseWithKeyboard(page, "resume");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[0].blueprint.length,
  );
  await pressKey(page, "KeyF");
  await expectHands(page, 2, true);
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[0].blueprint.length,
  );
  await pressKey(page, "KeyF");
  await expectHands(page, 2, false);
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[0].blueprint.length,
  );
  await pressKey(page, "Escape");
  await expectCrewPause(page);
  await pressKey(page, "Escape");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + levels[0].blueprint.length,
  );
  await pressKey(page, "Escape");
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
  expect(
    await canvas.evaluate(
      (element, initial) =>
        (element as HTMLCanvasElement).toDataURL() === initial,
      emptyBoard,
    ),
  ).toBe(true);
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

  await pressKey(page, "Enter");
  await expect(progress).toHaveText("1 / " + level.blueprint.length);
  await pressKey(page, "KeyJ");
  await expect(progress).toHaveText("0 / " + level.blueprint.length);
  await expectHands(page, 1, true);
  await pressKey(page, "KeyJ");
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

test("Enter od razu wybiera planszę, a powrót z listy zachowuje dotychczasową", async ({
  page,
}) => {
  await installFrames(page);
  await page.goto("./");
  await boot(page);
  const level = levels[1];
  await chooseWithKeyboard(page, "play");
  await expect(button(page, "start")).toBeFocused();
  await chooseWithKeyboard(page, "levels");
  await expect(button(page, "level-0")).toBeFocused();
  const idleBorder = await button(page, "level-2").evaluate(
    (row) => getComputedStyle(row).borderColor,
  );
  await expect(
    button(page, "level-0").getByRole("img", { name: "Medal za ukończenie" }),
  ).toHaveCount(0);
  await pressKey(page, "ArrowDown");
  await expect(button(page, "level-1")).toBeFocused();
  await expect(button(page, "level-0")).toHaveCSS("border-color", idleBorder);
  await expect(button(page, "level-1")).not.toHaveCSS(
    "border-color",
    idleBorder,
  );
  await pressKey(page, "Enter");
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await expect(button(page, "start")).toBeFocused();
  await expect(stage(page)).toContainText("Kościół katolicki");

  for (const cancelWithButton of [false, true]) {
    await chooseWithKeyboard(page, "levels");
    await expect(button(page, "level-1")).toBeFocused();
    await pressKey(page, "ArrowDown");
    await expect(button(page, "level-2")).toBeFocused();
    await expect(button(page, "level-1")).toHaveCSS("border-color", idleBorder);
    if (cancelWithButton) await chooseWithKeyboard(page, "back");
    else await pressKey(page, "Escape");
    await expect(stage(page)).toHaveAttribute("data-screen", "join");
    await expect(button(page, "levels")).toBeFocused();
    await expect(stage(page)).toContainText("Kościół katolicki");
    await expect(stage(page)).not.toContainText("Centrum handlowe");
  }
  await chooseWithKeyboard(page, "start");
  await expect(page.locator("#hud")).toContainText("Kościół katolicki");
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + level.blueprint.length,
  );
  await pressKey(page, "Enter");
  await expectHands(page, 1, true);
  const base = outerBase(level, "left");
  const framesToBase = (base.x - level.spawns[0].x) / 2;
  // Hold a real key for the trip and stop the frame clock at the brick.
  await page.keyboard.down("ArrowRight");
  await page.evaluate((count) => window.testFrames(count), framesToBase);
  await page.keyboard.up("ArrowRight");
  await expectWorkerAt(page, 1, base);
  await pressKey(page, "Enter");
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + level.blueprint.length,
  );
  await pressKey(page, "Escape");
  await expectCrewPause(page);
  await chooseWithKeyboard(page, "interrupt");
  await expectInterruption(page);
  await pressKey(page, "ArrowLeft");
  await expect(button(page, "exit")).toBeFocused();
  await pressKey(page, "Enter");
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await chooseWithKeyboard(page, "play");
  await chooseWithKeyboard(page, "levels");
  await chooseWithKeyboard(page, "level-1");
  await chooseWithKeyboard(page, "start");
  await expect(page.locator("#hud")).toContainText("Kościół katolicki");
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + level.blueprint.length,
  );
  await expectHands(page, 1, false);
});
