import { expect, test, type Page } from "./fixtures";
import { BRICK_WIDTH } from "../../src/domain";
import { levels } from "../../src/levels";
import { installFrames } from "./frames";
import {
  boot,
  chooseWithKeyboard,
  readPixels,
  screenshot,
  stage,
} from "./game";
import { expectHands, expectWorkerAt } from "./workers";

const level = levels[0];
const [first, second] = level.spawns;
const ground = level.ground.y;

async function site(page: Page) {
  await page.setViewportSize({ width: 960, height: 720 });
  await installFrames(page);
  await page.goto("./");
  await boot(page);
  await chooseWithKeyboard(page, "play");
  await chooseWithKeyboard(page, "start");
  const step = (ticks: number) =>
    page.evaluate((n) => window.testFrames(n), ticks);
  const until = async (ticks: number) => {
    const elapsed = await page.evaluate(() => window.testMissionFrames());
    expect(ticks).toBeGreaterThanOrEqual(elapsed);
    await step(ticks - elapsed);
  };
  const press = async (key: string) => {
    await page.keyboard.press(key);
    await step(1);
  };
  const walk = async (
    key: "ArrowLeft" | "ArrowRight" | "ArrowUp",
    ticks: number,
  ) => {
    await page.keyboard.down(key);
    await step(ticks);
    await page.keyboard.up(key);
  };
  return { press, step, until, walk };
}

test("dwie minuty prowadzą od dnia przez noc z powrotem do dnia, a pauza zatrzymuje przejście", async ({
  page,
}) => {
  const { press, step, until, walk } = await site(page);
  const slot = level.slots.find(
    (s) => s.floorY === ground && s.supportId === null,
  )!;
  const sky = () => readPixels(page, { x: 20, y: 40, width: 4, height: 4 });
  const brick = () =>
    readPixels(page, { x: slot.x - 6, y: slot.y, width: 12, height: 2 });
  const day = await sky();
  await press("Enter");
  await expectHands(page, 1, true);
  const distance = (slot.x - first.x) / 2;
  await walk("ArrowRight", distance);
  await press("Enter");
  await expect(page.locator("#progress")).toHaveText(
    "1 / " + level.blueprint.length,
  );
  await walk("ArrowLeft", distance);
  const masonry = await brick();

  // Step toward the thief while he eyes the brick, then return to the rack.
  await until(2640);
  await walk("ArrowRight", 2);
  await walk("ArrowLeft", 2);
  await until(2700);
  expect(await sky()).toEqual(day);
  await until(3150);
  const dusk = await sky();
  expect(dusk).not.toEqual(day);
  await press("Escape");
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await step(900);
  expect(await sky()).toEqual(dusk);
  await press("Escape");
  await expect(stage(page)).toHaveAttribute("data-screen", "play");

  await until(3600);
  const night = await sky();
  expect(night).not.toEqual(dusk);
  // The chosen patch is clear sky at both ends of the transition.
  expect(night[0] & 255).toBeLessThan(dusk[0] & 255);
  expect(dusk[0] & 255).toBeLessThan(day[0] & 255);
  expect(await brick()).toEqual(masonry);
  await expectWorkerAt(page, 1, first);
  await expectWorkerAt(page, 2, second);
  await expect(page.getByRole("timer")).toHaveText("01:00");
  await screenshot(page, "night.png");

  await until(6300);
  expect(await sky()).toEqual(night);
  await until(6750);
  expect(await sky()).toEqual(dusk);
  await until(7200);
  expect(await sky()).toEqual(day);
  await expect(page.getByRole("timer")).toHaveText("02:00");
});

test("ptaki lądują na podeście i wzbijają się, gdy budowniczy wejdzie na ich piętro", async ({
  page,
}) => {
  const { step, until, walk } = await site(page);
  const bird = 0xffc6bba7;
  const count = async (x: number, y: number, width: number, height: number) =>
    (await readPixels(page, { x, y, width, height })).filter(
      (color) => color === bird,
    ).length;
  const floor = level.platforms[0];
  const perch = () => count(floor.left, floor.y - 8, 18, 8);

  await until(1079);
  expect(await count(0, 100, 320, ground - 100)).toBe(0);
  await until(1126);
  expect(await count(0, 100, 320, ground - 100)).toBeGreaterThan(0);
  expect(await perch()).toBe(0);
  await until(1208);
  const settled = await perch();
  expect(settled).toBeGreaterThan(4);
  expect(await count(0, ground - 8, 320, 8)).toBe(0);
  await screenshot(page, "birds.png");

  const beneath = floor.left + 6;
  await walk("ArrowRight", (beneath - first.x) / 2);
  await expectWorkerAt(page, 1, { x: beneath, y: ground });
  expect(await perch()).toBe(settled);
  const movedLadder = level.ladder.x + BRICK_WIDTH;
  await walk("ArrowRight", (movedLadder - beneath) / 2);
  await walk("ArrowUp", (ground - floor.y) / 2);
  await expectWorkerAt(page, 1, { x: movedLadder, y: floor.y });
  await step(12);
  expect(await count(0, floor.y - 55, floor.left + 10, 47)).toBeGreaterThan(0);
  expect(await perch()).toBeLessThan(settled);
  await step(42);
  expect(await count(0, 100, 320, ground - 100)).toBe(0);
});
