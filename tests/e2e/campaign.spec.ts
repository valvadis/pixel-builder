import { expect, test, type Page } from "@playwright/test";
import { levels } from "../../src/levels";
import {
  BRICK_HEIGHT,
  BRICK_WIDTH,
  PLAN_PREVIEW_TICKS,
  FLIGHT_TICKS,
  planStation,
  type LevelDefinition,
  type Point,
} from "../../src/domain";
import { planLevel, walkTo } from "../helpers/campaign";
import { installPads } from "./pads";
import { installFrames } from "./frames";
import { expectHands, expectWorkerAt } from "./workers";
import {
  expectActionPair,
  expectCrewPause,
  expectInterruption,
} from "./actions";
import {
  stage,
  boot,
  chooseWithKeyboard,
  tap,
  run,
  screenshot,
  readPixels,
} from "./game";

async function missionCommands(page: Page, level: LevelDefinition) {
  return planLevel(
    level,
    await page.evaluate(() => window.testMissionFrames()),
  );
}
async function congratulations(page: Page, name: string) {
  const ui = page.locator("#interface");
  await expect(stage(page)).toHaveAttribute("data-screen", "result");
  await expect(ui.getByRole("heading")).toHaveText("Gratulacje!");
  await expect(ui).toContainText(name);
  await expect(ui.getByRole("button")).toHaveCount(1);
  const home = ui.locator('[data-id="home"]');
  await expect(home).toHaveAccessibleName("Wróć do menu głównego");
  await expect(home).toBeFocused();
  await expect(ui).not.toContainText(/wynik|rekord|punkt/i);
}
async function startNextMission(page: Page, missionIndex: number) {
  const control = (id: string) => page.locator(`[data-id="${id}"]`);
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await expect(control("play")).toBeFocused();
  await tap(page, 0, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await expect(control("levels")).toContainText("City Hall");
  await expect(stage(page)).toContainText("Pad 1");
  await expect(stage(page)).toContainText("Pad 2");
  await expect(control("start")).toBeFocused();
  if (missionIndex > 0) {
    await tap(page, 1, 12);
    await tap(page, 1, 0);
    await expect(control("level-0")).toBeFocused();
    for (let i = 0; i < missionIndex; i++) await tap(page, 1, 13);
    await expect(control("level-" + missionIndex)).toBeFocused();
    await tap(page, 1, 0);
    await expect(control("select-level")).toBeFocused();
    await tap(page, 1, 0);
    await expect(control("levels")).toContainText(levels[missionIndex].name);
    await expect(control("start")).toBeFocused();
  }
  await tap(page, 0, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
}
async function snapshotBuildings(
  page: Page,
  facades: { name: string; png: string }[],
) {
  // Compose unscaled production canvas frames from the end of the actual flights.
  const sheet = await page.evaluate(async (facades) => {
    const images = await Promise.all(
      facades.map(async ({ name, png }) => {
        const image = new Image();
        image.src = png;
        await image.decode();
        return { name, image };
      }),
    );
    const cols = 3;
    const { width, height } = images[0].image;
    const gap = 12;
    const caption = 20;
    const rows = Math.ceil(images.length / cols);
    const canvas = document.createElement("canvas");
    canvas.width = cols * width + (cols + 1) * gap;
    canvas.height = rows * (height + caption + gap) + gap;
    const p = canvas.getContext("2d")!;
    p.fillStyle = "#171a2a";
    p.fillRect(0, 0, canvas.width, canvas.height);
    p.fillStyle = "#fff1d2";
    p.font = "bold 13px monospace";
    p.textAlign = "center";
    images.forEach(({ name, image }, index) => {
      const row = Math.floor(index / cols);
      const count = Math.min(cols, images.length - row * cols);
      const left = (canvas.width - count * width - (count - 1) * gap) / 2;
      const x = left + (index % cols) * (width + gap);
      const y = gap + row * (height + caption + gap);
      p.drawImage(image, x, y);
      p.fillText(name, x + width / 2, y + height + 14);
    });
    return canvas.toDataURL("image/png");
  }, facades);
  const bytes = Buffer.from(sheet.split(",")[1], "base64");
  await test
    .info()
    .attach("buildings.png", { body: bytes, contentType: "image/png" });
  expect.soft(bytes).toMatchSnapshot("buildings.png");
}

// Crop the highest courses of the actual construction site, clear of the crew.
async function towerPixels(page: Page, level: LevelDefinition) {
  const xs = level.slots.map((s) => s.x);
  const x = Math.min(...xs) - BRICK_WIDTH / 2;
  const y = Math.min(...level.slots.map((s) => s.y)) - BRICK_HEIGHT / 2 - 1;
  const width = Math.max(...xs) - Math.min(...xs) + BRICK_WIDTH + 1;
  return readPixels(page, { x, y, width, height: 2 * BRICK_HEIGHT + 2 });
}

test("tablica, czas podglądu oraz odzyskanie i ponowny montaż prawidłowej cegły", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 720 });
  await installFrames(page);
  await installPads(page, [0]);
  await page.goto("./");
  await boot(page);
  await tap(page, 0, 0);
  await tap(page, 0, 0);
  await tap(page, 0, 0);
  const level = levels[0];
  const hud = page.locator("#hud"),
    progress = page.locator("#progress"),
    clock = page.getByRole("timer");
  let feet = level.spawns[0];
  const label = (n: number) => n + " / " + level.blueprint.length;
  const frames = (count: number) =>
    page.evaluate((n) => window.testFrames(n), count);
  const walk = async (target: Point) => {
    for (const { command, ticks } of walkTo(level, feet, target)) {
      const key =
        command.x < 0
          ? "ArrowLeft"
          : command.x > 0
            ? "ArrowRight"
            : command.y < 0
              ? "ArrowUp"
              : "ArrowDown";
      await page.keyboard.down(key);
      await frames(ticks);
      await page.keyboard.up(key);
    }
    await expectWorkerAt(page, 1, target);
    feet = target;
  };
  const keyAction = async () => {
    await page.keyboard.press("Enter");
    await frames(1);
  };
  await expect(
    page.locator("#actions,#objective,#p1-hint,#p2-hint,#score"),
  ).toHaveCount(0);
  await expect(hud).not.toContainText(/wynik|punkt/i);
  await expect(clock).toHaveText("00:00");
  await frames(120);
  await expect(clock).toHaveText("00:02");
  const hidden = await towerPixels(page, level);
  await keyAction();
  await expectHands(page, 1, true);
  await walk(planStation(level));
  expect(await towerPixels(page, level)).toEqual(hidden);

  await keyAction();
  await expectHands(page, 1, true);
  const visible = await towerPixels(page, level);
  expect(
    visible.filter((color, i) => color !== hidden[i]).length,
  ).toBeGreaterThan(BRICK_WIDTH);
  await screenshot(page, "plan.png");
  await frames(Math.floor(PLAN_PREVIEW_TICKS / 2));
  await tap(page, 0, 0);
  await frames(PLAN_PREVIEW_TICKS - 2);
  expect(await towerPixels(page, level)).toEqual(visible);
  await frames(1);
  expect(await towerPixels(page, level)).toEqual(hidden);

  // Unobstructed bases can be compared byte-for-byte, wherever the designer
  // places the first columns and openings. Check the actual rendered bricks.
  const exposed = level.slots.filter(
    (s) =>
      s.supportId === null &&
      Math.abs(level.ladder.x - s.x) > BRICK_WIDTH / 2 + 5,
  );
  const correct = exposed.find((s) => level.blueprint.includes(s.id));
  const spare = exposed.find((s) => !level.blueprint.includes(s.id));
  if (!correct || !spare)
    throw new Error(
      "Expected two unobstructed comparison sites in " + level.name,
    );
  const brickFaces = () =>
    page.locator("#world canvas").evaluate(
      (element, { cells, w, h }) => {
        const ctx = (element as HTMLCanvasElement).getContext("2d")!;
        return cells.map((s) =>
          Array.from(
            new Uint32Array(
              ctx.getImageData(s.x - w / 2, s.y - h / 2, w, h).data.buffer,
            ),
          ),
        );
      },
      { cells: [correct, spare], w: BRICK_WIDTH, h: BRICK_HEIGHT },
    );
  const emptyCells = await brickFaces();
  const depot = { x: level.stores[0].x, y: level.ground.y };
  await walk({ x: correct.x, y: correct.floorY });
  await keyAction();
  await expectHands(page, 1, false);
  await expect(progress).toHaveText(label(1));
  await tap(page, 0, 0);
  await expectHands(page, 1, true);
  await expect(progress).toHaveText(label(0));
  await keyAction();
  await expect(progress).toHaveText(label(1));
  await walk(depot);
  await keyAction();
  await expectHands(page, 1, true);
  await walk({ x: spare.x, y: spare.floorY });
  await keyAction();
  await expect(progress).toHaveText(label(2));
  await walk(depot);
  await frames(20);
  const masonry = await brickFaces();
  for (const [i, pixels] of masonry.entries()) {
    expect(pixels).not.toEqual(emptyCells[i]);
  }
  expect(new Set(masonry[0]).size).toBeGreaterThan(1);
  expect(masonry[1]).toEqual(masonry[0]);
  await frames(4);
  const pausedTime = await clock.textContent();
  await page.keyboard.press("Escape");
  await frames(2);
  await expectCrewPause(page);
  await screenshot(page, "crew-pause.png");
  await chooseWithKeyboard(page, "interrupt");
  await expectInterruption(page);
  await screenshot(page, "pause.png");
  await page.keyboard.press("Escape");
  await frames(2);
  await frames(300);
  await page.keyboard.press("Escape");
  await frames(1);
  await expect(clock).toHaveText(pausedTime!);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expect(progress).toHaveText(label(2));
  expect(await brickFaces()).toEqual(masonry);
});

test("dwa pady kończą pięć osobno wybranych misji i zatwierdzają gratulacje", async ({
  page,
}) => {
  test.setTimeout(180000);
  const facades: { name: string; png: string }[] = [];
  await page.setViewportSize({ width: 960, height: 720 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => errors.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await installFrames(page);
  await installPads(page, [0, 1]);
  await page.goto("./");
  await boot(page);
  await screenshot(page, "menu.png");
  await tap(page, 0, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  await expect(stage(page)).toContainText("Pad 1");
  await expect(stage(page)).toContainText("Pad 2");
  await tap(page, 1, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await page.evaluate(() => window.testFrames(2));
  await screenshot(page, "board.png");
  await tap(page, 1, 9);
  await expectCrewPause(page);
  await tap(page, 0, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  for (const [index, level] of levels.entries()) {
    if (index > 0) await startNextMission(page, index);
    const hud = page.locator("#hud");
    // Whitespace between HUD blocks depends on the browser's layout.
    const hudText = await hud.innerText();
    expect(hudText.replace(/\s+/g, " ").trim()).toBe(
      level.name + " 00:00 0 / " + level.blueprint.length,
    );
    await expect(hud).not.toContainText(
      /REKORD|wynik|punkt|poza obrysem|błęd|brakując|nadmiar|poprawn/i,
    );
    await expect(
      page.locator("#actions,#objective,#p1-hint,#p2-hint,#score"),
    ).toHaveCount(0);
    await expect(page.locator("#progress")).toHaveText(
      "0 / " + level.blueprint.length,
    );
    const helmetColors: number[] = [];
    for (const id of [1, 2] as const) {
      const spawn = level.spawns[id - 1];

      await expectHands(page, id, false);
      await expectWorkerAt(page, id, spawn);
      const [color] = await readPixels(page, {
        x: spawn.x,
        y: spawn.y - 15,
        width: 1,
        height: 1,
      });
      helmetColors.push(color);
    }
    expect(new Set(helmetColors).size).toBe(2);
    await expect(page.getByText(/^P[12]$/)).toHaveCount(0);
    const runs = await missionCommands(page, level);
    if (index === 0) {
      const progress = page.locator("#progress");
      let next = 0;
      const untilCount = async (count: number) => {
        const label = count + " / " + level.blueprint.length;
        while (next < runs.length && (await progress.textContent()) !== label) {
          await run(page, [runs[next++]]);
        }
        await expect(progress).toHaveText(label);
      };
      await untilCount(1); // The first brick deliberately sits outside City Hall.
      await expectHands(page, 1, false);
      await untilCount(2); // P2 installs a required base on the right.
      await untilCount(1); // P1 recovers the first brick.
      await expectHands(page, 1, true);
      await run(page, runs.slice(next, -1));
    } else if (level.id === "memorial-building") {
      let next = Math.floor(runs.length * 0.65);
      await run(page, runs.slice(0, next));
      const carriers = page.getByRole("img", {
        name: /^Gracz [12], niesie cegłę$/,
      });
      while (!(await carriers.count()) && next < runs.length) {
        await run(page, [runs[next++]]);
      }
      await expect(carriers.first()).toHaveCount(1);
      await screenshot(page, "masonry.png");
      await run(page, runs.slice(next, -1));
    } else {
      await run(page, runs.slice(0, -1));
    }
    // Reach the pickup zone in the real renderer, then observe the crew boarding.
    const flight = runs[runs.length - 1];
    expect(flight.commands.every((c) => !c.action && !c.x && !c.y)).toBe(true);
    expect(flight.ticks).toBe(FLIGHT_TICKS - 1);
    await expect(page.locator("#progress")).toHaveText(
      level.blueprint.length + " / " + level.blueprint.length,
    );
    const crew = page.getByRole("img", {
      name: /^Gracz [12], (wolne ręce|niesie cegłę)$/,
    });
    await expect(crew).toHaveCount(2);
    const zone = level.evacuation;
    // At the two ends of the flight the helicopter is clear of the landing pad.
    // The change on the pad itself records the workers leaving the roof.
    const padRegion = {
      x: zone.left - BRICK_WIDTH / 2,
      y: zone.y - 18,
      width: zone.right - zone.left + BRICK_WIDTH + 1,
      height: 18,
    };
    const occupiedRoof = await readPixels(page, padRegion);
    const buildTime = await page.getByRole("timer").textContent();
    await run(page, [{ ...flight, ticks: 29 }]);
    await expect(crew).toHaveCount(2);
    await run(page, [{ ...flight, ticks: flight.ticks - 2 - 29 }]);
    await expect(stage(page)).toHaveAttribute("data-screen", "play");
    await expect(crew).toHaveCount(0);
    const clearRoof = await readPixels(page, padRegion);
    const departing = occupiedRoof.filter((pixel, i) => pixel !== clearRoof[i]);
    expect(departing.length).toBeGreaterThan(BRICK_WIDTH);
    for (const color of helmetColors) expect(departing).toContain(color);
    await expect(
      page.locator("#actions,#objective,#p1-hint,#p2-hint"),
    ).toHaveCount(0);
    const png = await page
      .locator("#world canvas")
      .evaluate((el) => (el as HTMLCanvasElement).toDataURL());
    facades.push({ name: level.name, png });
    await run(page, [{ ...flight, ticks: 2 }]);
    await congratulations(page, level.name);
    await expect(
      page.locator("#actions,#objective,#p1-hint,#p2-hint,#score"),
    ).toHaveCount(0);
    await expect(page.locator("#result-time")).toHaveText(buildTime!);
    if (index === levels.length - 1)
      await screenshot(page, "congratulations.png");
    await page.evaluate(() => window.testFrames(300));
    await expect(stage(page)).toHaveAttribute("data-screen", "result");
    await tap(page, 0, 0);
    await expect(stage(page)).toHaveAttribute("data-screen", "home");
    await expect(page.locator('[data-id="play"]')).toBeFocused();
  }
  await snapshotBuildings(page, facades);
  await startNextMission(page, 0);
  await expect(page.locator("#hud")).toContainText("City Hall");
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[0].blueprint.length,
  );
  await expect(
    page.getByRole("img", { name: /^Gracz [12], wolne ręce$/ }),
  ).toHaveCount(2);
  await page.reload();
  await boot(page);
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await expect(stage(page)).not.toContainText(
    /rekord|razem zbudujcie miasto|wspólna klawiatura/i,
  );
  await expect(stage(page).getByRole("button")).toHaveCount(3);
  await expect(
    stage(page).getByRole("button", { name: "Instrukcja" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("piąta budowa czeka na potwierdzenie gratulacji mimo B i Esc", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 720 });
  await installFrames(page);
  await installPads(page, [0, 1]);
  await page.goto("./");
  await boot(page);
  await tap(page, 0, 0);
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  const control = (id: string) => page.locator(`[data-id="${id}"]`);
  await expect(control("start")).toBeFocused();
  await expectActionPair(
    page,
    "start",
    /rozpocznij budowę/i,
    "back",
    /wróć do menu/i,
  );
  await tap(page, 1, 12); // The level picker is directly above the confirmation row.
  await expect(control("levels")).toBeFocused();
  await tap(page, 1, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "levels");
  await expect(control("level-0")).toBeFocused();
  for (const [i, level] of levels.entries()) {
    await expect(control("level-" + i)).toHaveAccessibleName(
      new RegExp(level.name),
    );
    await expect(control("level-" + i)).toHaveAttribute(
      "aria-pressed",
      String(i === 0),
    );
  }
  for (let i = 1; i < levels.length; i++) await tap(page, 0, 13);
  await expect(control("level-4")).toBeFocused();
  await tap(page, 0, 0);
  await expect(control("level-4")).toHaveAttribute("aria-pressed", "true");
  await expect(control("level-0")).toHaveAttribute("aria-pressed", "false");
  await expect(control("select-level")).toBeFocused();
  await expectActionPair(
    page,
    "select-level",
    /zatwierdź poziom/i,
    "back",
    /anuluj|wróć/i,
  );
  await screenshot(page, "levels.png");
  await tap(page, 1, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await expect(stage(page)).toContainText("Memorial Building");
  await expect(control("start")).toBeFocused();
  await tap(page, 1, 0);
  await expect(page.locator("#hud")).toContainText("Memorial Building");
  await expect(page.locator("#hud")).not.toContainText(/poziom|5\s*\/\s*5/i);
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[4].blueprint.length,
  );
  await run(page, await missionCommands(page, levels[4]));
  await congratulations(page, "Memorial Building");
  await expect(stage(page)).not.toContainText(
    /(?:wszystk\S*\s+)?(?:pięć|5)\s+(?:bud|obiekt)|miasto gotowe|wynik|punkt/i,
  );
  await expect(stage(page).locator(".completed-city")).toHaveCount(0);
  await tap(page, 1, 1);
  await congratulations(page, "Memorial Building");
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.testFrames(2));
  await congratulations(page, "Memorial Building");
  await page.keyboard.press("Enter");
  await page.evaluate(() => window.testFrames(2));
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await expect(control("play")).toBeFocused();
});

test("niestandardowy pad, ukrycie karty i przerwanie gry na drugim poziomie", async ({
  page,
}) => {
  await installFrames(page);
  await installPads(page, [0, 1]);
  await page.goto("./");
  await boot(page);
  await page.evaluate(() => window.testPads.connect(2, ""));
  await tap(page, 0, 0);
  await expect(stage(page)).toContainText(/niestandardowy pad/i);
  await tap(page, 2, 0);
  await expect(stage(page)).not.toContainText("Pad 3");
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  await tap(page, 1, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await run(page, await missionCommands(page, levels[0]));
  await congratulations(page, "City Hall");
  await tap(page, 0, 0);
  await startNextMission(page, 1);
  await expect(page.locator("#hud")).toContainText("Catholic Church");
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[1].blueprint.length,
  );
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    Object.defineProperty(document, "hidden", {
      value: false,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    window.testFrames(5);
  });
  await expectCrewPause(page);
  await expect(stage(page)).not.toContainText(/opuszczeniu okna/i);
  await tap(page, 0, 15);
  await tap(page, 0, 0);
  await expectInterruption(page);
  await tap(page, 0, 14);
  await expect(page.locator('[data-id="exit"]')).toBeFocused();
  await tap(page, 0, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
  await tap(page, 0, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await tap(page, 0, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expect(page.locator("#hud")).toContainText("City Hall");
  await expect(page.locator("#progress")).toHaveText(
    "0 / " + levels[0].blueprint.length,
  );
  await run(page, await missionCommands(page, levels[0]));
  await congratulations(page, "City Hall");
  await tap(page, 1, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "home");
});

test("wybiera spośród pięciu postaci i kończy misję przy wyłączonym drugim graczu", async ({
  page,
}) => {
  await installFrames(page);
  await installPads(page, [0, 1]);
  await page.goto("./");
  await boot(page);
  await tap(page, 0, 0);
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  const seat = (i: number) => page.locator(`[data-id="appearance-${i}"]`);
  await expect(seat(1)).toContainText("Pad 2");
  await chooseWithKeyboard(page, "crew");
  await expect(seat(1)).toHaveCount(0);
  const portraits = new Set([await seat(0).locator("img").getAttribute("src")]);
  for (const name of ["Górniczka", "Ogrodnik", "Mechaniczka", "Ratownik"]) {
    await chooseWithKeyboard(page, "appearance-0");
    await expect(seat(0)).toContainText(name);
    portraits.add(await seat(0).locator("img").getAttribute("src"));
  }
  expect(portraits.size).toBe(5);
  await screenshot(page, "solo.png");
  await chooseWithKeyboard(page, "start");
  await page.evaluate(() => {
    window.testPads.drop(1);
    window.testFrames(2);
  });
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await expect(page.getByRole("img", { name: /^Gracz 2, / })).toHaveCount(0);
  const level = levels[0];
  const spawn = level.spawns[0];
  const [cap] = await readPixels(page, {
    x: spawn.x,
    y: spawn.y - 15,
    width: 1,
    height: 1,
  });
  expect(Array.from(new Uint8Array(new Uint32Array([cap]).buffer))).toEqual([
    249, 87, 98, 255,
  ]);
  const construction = planLevel(
    level,
    await page.evaluate(() => window.testMissionFrames()),
    1,
  );
  await run(page, construction, 1);
  await congratulations(page, level.name);
});
