import { expect, test, type Page } from "@playwright/test";
import {
  BRICK_WIDTH,
  dogSpot,
  IDLE,
  INVULNERABLE_TICKS,
  type Axis,
  type InputCommand,
} from "../../src/domain";
import { levels } from "../../src/levels";
import { installFrames } from "./frames";
import { boot, readPixels, run, screenshot, stage, tap } from "./game";
import { installPads } from "./pads";
import { expectHands, expectWorkerAt } from "./workers";

const level = levels[0];
const ground = level.ground.y;
const home = level.ladder.x;
const [first, second] = level.spawns;
const firstDeck = Math.max(...level.platforms.map((p) => p.y));
const total = level.blueprint.length;

async function site(page: Page) {
  await page.setViewportSize({ width: 960, height: 720 });
  await installFrames(page);
  await installPads(page, [0, 1]);
  await page.goto("./");
  await boot(page);
  await tap(page, 0, 0);
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  await tap(page, 1, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  const step = async (
    ticks: number,
    p1: Partial<InputCommand> = {},
    p2: Partial<InputCommand> = {},
  ) => {
    await run(page, [
      {
        ticks,
        commands: [
          { ...IDLE, ...p1 },
          { ...IDLE, ...p2 },
        ],
      },
    ]);
    await page.evaluate(() => {
      window.testPads.set(0, []);
      window.testPads.set(1, []);
    });
  };
  const walk = (seat: 0 | 1, from: number, to: number) => {
    const x: Axis = from === to ? 0 : from < to ? 1 : -1;
    return step(
      Math.abs(to - from) / 2,
      seat === 0 ? { x } : {},
      seat === 1 ? { x } : {},
    );
  };
  const until = async (
    id: string,
    message: RegExp,
    limit: number,
    interval = 12,
  ) => {
    const notice = page.locator(id);
    for (
      let n = 0;
      n < limit && !message.test((await notice.textContent()) ?? "");
      n += interval
    )
      await step(interval);
    await expect(notice).toContainText(message);
  };
  const progress = (count: number) =>
    expect(page.locator("#progress")).toHaveText(count + " / " + total);
  return { step, walk, until, progress };
}

const rgba = (r: number, g: number, b: number) =>
  new Uint32Array(Uint8Array.from([r, g, b, 255]).buffer)[0];

// Read the painted top rail. A second ladder would create another separated run of teal pixels.
async function railX(page: Page) {
  const row = await readPixels(page, {
    x: 0,
    y: level.ladder.top - 2,
    width: 320,
    height: 1,
  });
  const ends = row.flatMap((color, x) =>
    color === rgba(112, 198, 185) ? [x] : [],
  );
  expect(ends.length).toBeGreaterThanOrEqual(4);
  expect(ends.at(-1)! - ends[0] + 1).toBe(ends.length);
  return (ends[0] + ends.at(-1)! + 1) / 2;
}

async function coloredPixels(
  page: Page,
  x: number,
  y: number,
  width: number,
  height: number,
  color: number,
) {
  return (await readPixels(page, { x, y, width, height })).filter(
    (pixel) => pixel === color,
  ).length;
}

test("przytrzymanie Enter albo A przesuwa drabinę, a hamulec chroni partnera", async ({
  page,
}) => {
  const { step, walk } = await site(page);
  expect(await railX(page)).toBe(home);
  await tap(page, 0, 1);
  await expectHands(page, 1, false);
  await page.keyboard.down("Enter");
  await page.keyboard.down("ArrowRight");
  await step(13);
  expect(await railX(page)).toBe(home + 26);
  await expect(
    page.getByRole("img", { name: "Gracz 1, trzyma drabinę", exact: true }),
  ).toHaveCount(1);
  await page.keyboard.up("Enter");
  await page.keyboard.up("ArrowRight");
  await step(1);
  const parked = home + 2 * BRICK_WIDTH;
  expect(await railX(page)).toBe(parked);

  await walk(0, first.x + 26, parked);
  await step(4, { y: -1 });
  await expectWorkerAt(page, 1, { x: parked, y: ground - 8 });
  const handle = parked + 6;
  await walk(1, second.x, handle);
  await step(8, {}, { actionHeld: true, x: 1 });
  expect(await railX(page)).toBe(parked);
  await expect(
    page.getByRole("img", { name: "Gracz 2, trzyma drabinę", exact: true }),
  ).toHaveCount(1);
  await expectWorkerAt(page, 1, { x: parked, y: ground - 8 });
  await step(4, { y: -1 }, { actionHeld: true, x: 1 });
  await step(8, {}, { actionHeld: true, x: 1 });
  await step(1);
  const moved = parked + BRICK_WIDTH;
  expect(await railX(page)).toBe(moved);
  await expectWorkerAt(page, 1, { x: parked, y: firstDeck });
  // The upstairs builder can reach the same ladder at its new position.
  await walk(1, handle + BRICK_WIDTH, moved + 32);
  await walk(0, parked, moved);
  await step(8, { y: 1 });
  await expectWorkerAt(page, 1, { x: moved, y: ground });
});

test("szczeknięcie zapowiada wyjście psa, który potem wraca do magazynu", async ({
  page,
}) => {
  const { step, walk, until } = await site(page);
  const ladder = home + 4 * BRICK_WIDTH;
  await step((ladder - home) / 2, { actionHeld: true, x: 1 });
  await step(1);
  expect(await railX(page)).toBe(ladder);
  await walk(1, second.x, ladder);
  const scarf = (x: number) =>
    coloredPixels(page, x - 8, ground - 12, 16, 12, rgba(255, 0, 77));
  const dog = "#dog-status";
  const left = dogSpot(level, "left");
  const right = dogSpot(level, "right");
  expect(await scarf(left)).toBe(0);
  await until(dog, /szczekanie przy lewym magazynie/, 450);
  expect(await scarf(left)).toBe(0);
  await step(42);
  expect(await scarf(left)).toBe(0);
  await until(dog, /blokuje wejście do lewego magazynu/, 90);
  await step(24);
  expect(await scarf(left)).toBeGreaterThan(2);
  expect(await scarf(ladder)).toBe(0);
  expect(await scarf(right)).toBe(0);
  await screenshot(page, "dog.png");

  await step(8, {}, { y: -1 });
  await expectWorkerAt(page, 2, { x: ladder, y: firstDeck });

  await step(250);
  await expect(page.locator(dog)).toBeEmpty();
  expect(await scarf(left)).toBe(0);
  await until(dog, /szczekanie przy prawym magazynie/, 1500);
  expect(await scarf(right)).toBe(0);
  await until(dog, /blokuje wejście do prawego magazynu/, 90);
  await step(24);
  expect(await scarf(right)).toBeGreaterThan(2);
  expect(await scarf(ladder)).toBe(0);
  await step(250);
  await expect(page.locator(dog)).toBeEmpty();
  expect(await scarf(right)).toBe(0);
});

test("pies przesuwa drabinę, choć drugi budowniczy stoi na ziemi", async ({
  page,
}) => {
  const { step, walk, until } = await site(page);
  await tap(page, 0, 0);
  await expectHands(page, 1, true);
  await walk(0, first.x, home);
  await step((ground - firstDeck) / 2, { y: -1 });
  await until("#site-status", /Pies jest przy kołach drabiny/, 1080);
  const height = 56;
  await step((height - (ground - firstDeck)) / 2, { y: -1 });
  await expectWorkerAt(page, 1, { x: home, y: ground - height });
  await expectWorkerAt(page, 2, second);
  expect(await railX(page)).toBe(home);
  await expect(page.locator("#site-status").locator("..")).toHaveCSS(
    "clip-path",
    "inset(50%)",
  );
  expect(
    await coloredPixels(page, home - 20, ground - 12, 20, 12, rgba(255, 0, 77)),
  ).toBeGreaterThan(2);
  await screenshot(page, "dog-ladder.png");
  await step(76);
  expect(await railX(page)).toBe(home + BRICK_WIDTH);
  await step(Math.ceil(height / 3));
  await expectWorkerAt(page, 1, { x: home, y: ground });
  await expectHands(page, 1, true);
});

test("złodziej cegieł podskakuje i ucieka po zejściu budowniczego", async ({
  page,
}) => {
  const { step, walk, until, progress } = await site(page);
  const bottom = home + 3 * BRICK_WIDTH;
  await tap(page, 0, 0);
  await walk(0, first.x, bottom);
  await tap(page, 0, 0);
  await progress(1);
  await walk(0, bottom, home);
  await walk(1, second.x, home);
  await step(8, { y: -1 }, { y: -1 });
  await until("#site-status", /Złodziej czai się przy cegłach/, 2800);
  const purple = rgba(185, 144, 223);
  const capRow = (y: number) => coloredPixels(page, bottom, y, 80, 1, purple);
  expect(await capRow(ground - 15)).toBeGreaterThan(0);
  await step(8, {}, { y: 1 });
  await expect(page.locator("#site-status")).toContainText("Złodziej ucieka.");
  await step(4);
  expect(await capRow(ground - 18)).toBeGreaterThan(0);
  await screenshot(page, "prankster.png");
  await step(60);
  await expect(page.locator("#site-status")).not.toContainText(/Złodziej/);
  await progress(1);
});

test("złodziej wynosi cegłę spod drugiej, a budowniczy naprawia dziurę", async ({
  page,
}) => {
  const { step, walk, until, progress } = await site(page);
  const bottom = level.slots.find(
    (slot) =>
      slot.floorY === ground &&
      slot.supportId === null &&
      slot.x === home + 3 * BRICK_WIDTH,
  )!;
  const top = level.slots.find((slot) => slot.supportId === bottom.id)!;
  const pixel = (slot: typeof bottom) =>
    readPixels(page, { x: slot.x, y: slot.y, width: 1, height: 1 });
  const original = await pixel(bottom);
  const buildHere = async () => {
    await tap(page, 0, 0);
    await expectHands(page, 1, true);
    await walk(0, first.x, bottom.x);
    await tap(page, 0, 0);
    await expectHands(page, 1, false);
    await walk(0, bottom.x, first.x);
  };
  await buildHere();
  await buildHere();
  await progress(2);
  const upperBrick = await pixel(top);
  expect(await pixel(bottom)).not.toEqual(original);

  await walk(0, first.x, home);
  await walk(1, second.x, home);
  await step(8, { y: -1 }, { y: -1 });
  await until("#site-status", /Złodziej czai się przy cegłach/, 2800);
  await until("#site-status", /Złodziej ucieka z cegłą/, 120);
  await progress(1);
  expect(await pixel(bottom)).toEqual(original);
  expect(await pixel(top)).toEqual(upperBrick);
  await screenshot(page, "brick-thief.png");

  await step(60);
  await expect(page.locator("#site-status")).toBeEmpty();
  const nextRail = await railX(page);
  await walk(0, home, nextRail);
  await step(8, { y: 1 });
  await walk(0, nextRail, first.x);
  await buildHere();
  await progress(2);
  expect(await pixel(bottom)).not.toEqual(original);
  expect(await pixel(top)).toEqual(upperBrick);
});

test("paleta zajmuje dwa pola i zwalnia je po podniesieniu, reszta placu działa", async ({
  page,
}) => {
  const { step, walk, until, progress } = await site(page);
  const siteStatus = "#site-status";
  await tap(page, 1, 0);
  // Press at the supply rack, then keep the same A held walking past the handle.
  const rack = level.stores[0].x;
  await walk(0, first.x, rack);
  await step(1, { actionHeld: true });
  await step((home - rack) / 2, { x: 1, actionHeld: true });
  await expectHands(page, 1, true);
  expect(await railX(page)).toBe(home);
  await step(8, { y: -1 });
  await expectWorkerAt(page, 1, { x: home, y: firstDeck });
  // P2 waits with a brick under the cable. P1 stays clear of the marked area.
  await walk(1, second.x, home);
  await step(8, {}, { y: -1 });
  const firstSite = level.slots.find(
    (s) => s.floorY === firstDeck && s.supportId === null,
  )!;
  await walk(1, home, firstSite.x);
  await until(siteStatus, /Paleta zaraz opadnie na piętrze 1/, 360);

  await until(siteStatus, /Paleta zajmuje dwa miejsca na piętrze 1/, 120, 1);

  await expectHands(page, 2, false);
  const cap = (y: number) =>
    coloredPixels(page, firstSite.x - 3, y - 18, 7, 7, rgba(255, 163, 0));
  await step(3);
  expect(await cap(firstDeck + 9)).toBe(0);
  await step(9);
  expect(await cap(ground)).toBeGreaterThan(3);
  await expectWorkerAt(page, 2, { x: firstSite.x, y: ground });
  const supplyApproach = firstSite.x + 3 * BRICK_WIDTH;
  await walk(1, firstSite.x, supplyApproach);
  // Locate the two painted steel straps after the hit.
  const stripes = await readPixels(page, {
    x: 0,
    y: firstDeck - 6,
    width: 320,
    height: 1,
  });
  const bands = stripes.flatMap((color, x) =>
    color === rgba(84, 186, 174) ? [x] : [],
  );
  expect(bands.length).toBeGreaterThanOrEqual(4);
  const cells = level.slots.filter(
    (s) =>
      s.floorY === firstDeck &&
      s.supportId === null &&
      s.x >= bands[0] &&
      s.x <= bands.at(-1)!,
  );
  expect(cells).toHaveLength(2);
  await screenshot(page, "pallet.png");
  await walk(0, home, cells[0].x);
  await tap(page, 0, 0);
  await expectHands(page, 1, true);
  await progress(0);
  await walk(0, cells[0].x, cells[1].x);
  await tap(page, 0, 0);
  await expectHands(page, 1, true);
  await progress(0);
  const spare = level.slots
    .filter((s) => s.floorY === ground && s.supportId === null)
    .at(-1)!;
  await walk(1, supplyApproach, second.x);
  await tap(page, 1, 0);
  await expectHands(page, 2, true);
  await walk(1, second.x, spare.x);
  await tap(page, 1, 0);
  await progress(1);
  await step(180);
  await expect(page.locator(siteStatus)).not.toContainText(/Paleta zajmuje/);
  await tap(page, 0, 0);
  await expectHands(page, 1, false);
  await progress(2);
});

test("pies zamyka odwiedzany magazyn, a po drugiej stronie można pobrać cegłę", async ({
  page,
}) => {
  const { step, walk, until } = await site(page);
  await walk(1, second.x, second.x + 14);
  await until("#dog-status", /blokuje wejście do lewego/, 480);
  await step(3);
  const pushed = first.x + 12;
  await expectWorkerAt(page, 1, { x: pushed, y: ground });
  await tap(page, 0, 0);
  await expectHands(page, 1, false);
  await walk(0, pushed, second.x);
  await tap(page, 0, 0);
  await expectHands(page, 1, true);
  await expectWorkerAt(page, 1, second);
  await step(250);
  await expect(page.locator("#dog-status")).toBeEmpty();
});

test("błysk ekranu strąca budowniczego z dachu, który spada i miga", async ({
  page,
}) => {
  const { step, walk, until } = await site(page);
  const weather = "#storm-status";
  await step(2960);
  const ladder = await railX(page);
  await walk(0, first.x + 12, first.x);
  await tap(page, 0, 0);
  await expectHands(page, 1, true);
  await walk(0, first.x, ladder);
  await step((ground - level.ladder.top) / 2, { y: -1 });
  await expectWorkerAt(page, 1, { x: ladder, y: level.ladder.top });
  await expect(page.locator(weather)).toContainText("Nadciąga burza");
  const sky = () => readPixels(page, { x: 10, y: 38, width: 1, height: 1 });
  const before = await sky();
  await until(weather, /Piorun na dachu/, 120, 1);
  expect(await sky()).not.toEqual(before);
  await expectHands(page, 1, false);
  await screenshot(page, "lightning.png");
  await step(12);
  expect(await sky()).toEqual(before);
  const belowRoof = level.ladder.top + 36;
  await expectWorkerAt(page, 1, { x: ladder, y: belowRoof });
  const cap = () =>
    coloredPixels(
      page,
      ladder - 3,
      belowRoof + 36 - 18,
      7,
      7,
      rgba(41, 173, 255),
    );
  await step(12);
  expect(await cap()).toBe(0);
  await step(INVULNERABLE_TICKS);
  await expectWorkerAt(page, 1, { x: ladder, y: ground });
  await expectWorkerAt(page, 2, { x: second.x - 12, y: ground });
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
});
