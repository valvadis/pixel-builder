import { expect, test } from "@playwright/test";
import { installFrames } from "./frames";
import { boot, chooseWithKeyboard, stage } from "./game";

type Playback = {
  effect: "music" | "bark";
  action: "start" | "stop";
  queued: boolean;
  notice: string | null;
};

declare global {
  interface Window {
    testPlayback: Playback[];
  }
}

test("muzyka zapętla się, zapisuje i działa niezależnie od efektów", async ({
  page,
}) => {
  await installFrames(page);
  await page.addInitScript(() => {
    window.testPlayback = [];
    const sources = AudioBufferSourceNode.prototype;
    const { start, stop } = sources;
    function observe(
      node: AudioBufferSourceNode,
      action: Playback["action"],
      when = 0,
    ) {
      const duration = node.buffer?.duration ?? 0;
      const effect =
        duration === 20
          ? "music"
          : duration > 0.9 && duration < 0.92
            ? "bark"
            : null;
      if (effect)
        window.testPlayback.push({
          effect,
          action,
          queued: when - node.context.currentTime > 18,
          notice: document.querySelector("#dog-status")?.textContent ?? null,
        });
    }
    sources.start = function (...args) {
      observe(this, "start", args[0]);
      return start.apply(this, args);
    };
    sources.stop = function (...args) {
      observe(this, "stop");
      return stop.apply(this, args);
    };
  });

  const load = async () => {
    await page.goto("./");
    await boot(page);
    await chooseWithKeyboard(page, "settings");
  };
  const frames = (n: number) => page.evaluate((n) => window.testFrames(n), n);
  const log = () => page.evaluate(() => window.testPlayback);

  await load();
  await expect
    .poll(async () => {
      await frames(1);
      return log();
    })
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          effect: "music",
          action: "start",
          queued: true,
        }),
        expect.objectContaining({
          effect: "music",
          action: "start",
          queued: false,
        }),
      ]),
    );
  const musicStarts = await log();
  await chooseWithKeyboard(page, "mute");
  const visit = async () => {
    await chooseWithKeyboard(page, "back");
    await chooseWithKeyboard(page, "play");
    await chooseWithKeyboard(page, "start");
    await frames(325);
    await expect(page.locator("#dog-status")).toContainText(
      "Słychać szczekanie",
    );
  };
  await visit();
  expect(await log()).toEqual(musicStarts);

  await page.keyboard.press("Escape");
  await frames(2);
  await expect(stage(page)).toHaveAttribute("data-screen", "join");
  await chooseWithKeyboard(page, "interrupt");
  await chooseWithKeyboard(page, "exit");
  await chooseWithKeyboard(page, "settings");
  await chooseWithKeyboard(page, "music");
  await expect(page.locator('[data-id="music"] kbd')).toHaveText("WYŁ.");
  expect(await log()).toContainEqual(
    expect.objectContaining({ effect: "music", action: "stop" }),
  );
  await chooseWithKeyboard(page, "mute");

  await load();
  await expect(page.locator('[data-id="music"] kbd')).toHaveText("WYŁ.");
  await expect(page.locator('[data-id="mute"] kbd')).toHaveText("WŁ.");
  await visit();
  expect(await log()).toEqual([
    expect.objectContaining({
      effect: "bark",
      action: "start",
      notice: expect.stringContaining("Słychać szczekanie"),
    }),
  ]);
});
