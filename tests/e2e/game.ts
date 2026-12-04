import { expect, type Page } from "@playwright/test";
import type { CommandRun } from "../helpers/campaign";
import "./frames";
import "./pads";

export const stage = (page: Page) => page.locator("#stage");

export async function pressKey(page: Page, key: string) {
  await page.keyboard.press(key);
  await page.evaluate(async () => {
    if (window.testFrames) window.testFrames(2);
    else
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
  });
}

export async function chooseWithKeyboard(page: Page, id: string) {
  const items = page.locator("#interface button[data-id]");
  const selected = page.locator(`#interface [data-id="${id}"]`);
  await expect(selected).toBeVisible();
  const { current, target, total } = await items.evaluateAll(
    (buttons, id) => ({
      current: buttons.findIndex((b) => b === document.activeElement),
      target: buttons.findIndex((b) => b.getAttribute("data-id") === id),
      total: buttons.length,
    }),
    id,
  );
  const forward = (target - current + total) % total;
  const backward = (current - target + total) % total;
  const next = current === -1 || forward <= backward;
  const steps = next ? forward : backward;
  for (let n = 0; n < steps; n++)
    await pressKey(page, next ? "ArrowDown" : "ArrowUp");
  await expect(selected).toBeFocused();
  await pressKey(page, "Enter");
}
export async function boot(page: Page) {
  // Resource decoding happens on the real browser event loop.
  await expect
    .poll(() =>
      page.evaluate(() => {
        window.testFrames(3);
        const canvas = document.querySelector("canvas");
        const context = canvas?.getContext("2d");
        if (!canvas || !context || !document.querySelector('[data-id="play"]'))
          return false;
        const pixels = context.getImageData(0, 0, 320, 240).data;
        const colors = new Set<number>();
        for (let i = 0; i < pixels.length; i += 160)
          colors.add(pixels[i] * 65536 + pixels[i + 1] * 256 + pixels[i + 2]);
        return colors.size > 4;
      }),
    )
    .toBe(true);
}
export async function tap(page: Page, index: number, key: number) {
  await page.evaluate(
    ({ index, key }) => {
      window.testPads.set(index, [key]);
      window.testFrames();
      window.testPads.set(index, []);
      window.testFrames();
    },
    { index, key },
  );
}
export async function run(page: Page, commands: CommandRun[], crew: 1 | 2 = 2) {
  await page.evaluate(
    ({ runs, crew }) => {
      for (const run of runs) {
        for (const i of ([0, 1] as const).slice(0, crew)) {
          const input = run.commands[i];
          const buttons = input.actionHeld || input.action ? [0] : [];
          window.testPads.set(i, buttons, [input.x, input.y]);
        }
        window.testFrames(run.ticks);
      }
    },
    { runs: commands, crew },
  );
}
export async function screenshot(page: Page, name: string) {
  await stage(page)
    .locator("img")
    .evaluateAll((images) =>
      Promise.all(images.map((image) => (image as HTMLImageElement).decode())),
    );
  const box = await stage(page).boundingBox();
  if (!box) throw new Error("Plac budowy poza ekranem");
  expect
    .soft(await page.screenshot({ clip: box, animations: "disabled" }))
    .toMatchSnapshot(name);
}

export async function canvasSnapshot(page: Page, name: string) {
  const scene = await page.locator("#world canvas").evaluate((canvas) => {
    return (canvas as HTMLCanvasElement).toDataURL();
  });
  expect.soft(Buffer.from(scene.split(",")[1], "base64")).toMatchSnapshot(name);
}

export function readPixels(
  page: Page,
  region: { x: number; y: number; width: number; height: number },
) {
  return page.locator("#world canvas").evaluate((element, region) => {
    const ctx = (element as HTMLCanvasElement).getContext("2d")!;
    return Array.from(
      new Uint32Array(
        ctx.getImageData(
          region.x,
          region.y,
          region.width,
          region.height,
        ).data.buffer,
      ),
    );
  }, region);
}
