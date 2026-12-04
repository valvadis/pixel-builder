import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { GameSession } from "../../src/application";
import { DAY_NIGHT_TICKS } from "../../src/domain";
import type { LevelDefinition } from "../../src/domain";
import { levels } from "../../src/levels";
import { planLevel, type CommandRun } from "../helpers/campaign";
import { installFrames } from "../e2e/frames";
import { boot, run, stage, tap } from "../e2e/game";
import { installPads } from "../e2e/pads";

declare global {
  interface Window {
    realFrame: typeof requestAnimationFrame;
    startMarks: { input?: number };
    reaction: Promise<number>;
  }
}

const report: Record<string, unknown> = {};
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/perf.json", JSON.stringify(report, null, 2));
});

const sorted = (values: number[]) => [...values].sort((a, b) => a - b);
function quantile(values: number[], q: number) {
  const list = sorted(values);
  return list[Math.min(list.length - 1, Math.floor(q * list.length))];
}
const ms = (value: number, digits = 0) => value.toFixed(digits);

test("rozmiar katalogu dist", () => {
  const groups = new Map<
    string,
    { files: number; raw: number; sent: number }
  >();
  for (const entry of readdirSync("dist", {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue;
    const data = readFileSync(join(entry.parentPath, entry.name));
    const type = extname(entry.name).slice(1);
    const text = ["js", "css", "html"].includes(type);
    const name =
      type === "js" && /phaser/i.test(entry.name)
        ? "js (silnik)"
        : type === "js"
          ? "js (gra)"
          : type;
    const group = groups.get(name) ?? { files: 0, raw: 0, sent: 0 };
    group.files++;
    group.raw += data.length;
    group.sent += text ? gzipSync(data, { level: 6 }).length : data.length;
    groups.set(name, group);
  }
  const total = { files: 0, raw: 0, sent: 0 };
  for (const group of groups.values()) {
    total.files += group.files;
    total.raw += group.raw;
    total.sent += group.sent;
  }
  groups.set("łącznie", total);
  console.log("\nSkładnik         pliki   w dist [B]   przesyłane [B]");
  for (const [name, { files, raw, sent }] of groups)
    console.log(
      name.padEnd(16),
      String(files).padStart(5),
      String(raw).padStart(12),
      String(sent).padStart(16),
    );
  report.bytes = Object.fromEntries(groups);
  expect(total.files).toBeGreaterThan(0);
});

const profiles = [
  { name: "bez ograniczeń", megabits: 0, latency: 0, cpu: 1 },
  { name: "5 Mb/s, 40 ms, procesor ×4", megabits: 5, latency: 40, cpu: 4 },
];
type Profile = (typeof profiles)[number];

async function shape(page: Page, profile: Profile) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (profile.megabits)
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: profile.latency,
      downloadThroughput: (profile.megabits * 1e6) / 8,
      uploadThroughput: (profile.megabits * 1e6) / 8,
    });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
}

/** One cold start on the real clock, played from the keyboard. */
async function coldStart(browser: Browser, profile: Profile) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await shape(page, profile);
  await page.addInitScript(() => {
    const marks: Window["startMarks"] = (window.startMarks = {});
    // The game is usable from the first time its loop reads the controllers.
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => {
        marks.input ??= performance.now();
        return [];
      },
    });
  });
  await page.goto("./", { waitUntil: "commit" });
  await page.waitForFunction(
    () => window.startMarks.input !== undefined,
    null,
    { timeout: 120000 },
  );
  const start = await page.evaluate(() => {
    const entries = [
      ...performance.getEntriesByType("navigation"),
      ...performance.getEntriesByType("resource"),
    ] as PerformanceResourceTiming[];
    return {
      input: window.startMarks.input!,
      paint:
        performance.getEntriesByName("first-contentful-paint")[0]?.startTime ??
        NaN,
      requests: entries.length,
      bytes: entries.reduce((sum, entry) => sum + entry.encodedBodySize, 0),
    };
  });
  // The isolated measuring origin starts in a new process without focus.
  await page.bringToFront();
  await expect(page.locator('[data-id="play"]')).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-id="start"]')).toBeFocused();
  const spawn = levels[0].spawns[0];
  // Arms a watcher, then reports the time from the key press to its effect.
  const react = async (code: string, moved: boolean) => {
    await page.evaluate(
      ({ code, moved, spawn }) => {
        const paper = document
          .querySelector<HTMLCanvasElement>("#world canvas")!
          .getContext("2d")!;
        const look = () =>
          paper.getImageData(spawn.x - 24, spawn.y - 28, 48, 30).data.join();
        const playing = () =>
          document.getElementById("stage")!.dataset.screen === "play";
        let still = look();
        let pressed: number | undefined;
        const listen = (event: KeyboardEvent) => {
          if (event.code !== code) return;
          pressed = performance.now();
          removeEventListener("keydown", listen, true);
        };
        addEventListener("keydown", listen, true);
        window.reaction = new Promise<number>((resolve) => {
          const watch = () => {
            if (pressed === undefined) still = look();
            else if (moved ? look() !== still : playing())
              return resolve(performance.now() - pressed);
            requestAnimationFrame(watch);
          };
          requestAnimationFrame(watch);
        });
      },
      { code, moved, spawn },
    );
    await page.keyboard.down(code);
    const elapsed = await page.evaluate(() => window.reaction);
    await page.keyboard.up(code);
    return elapsed;
  };
  const mission = await react("Enter", false);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
  await page.waitForTimeout(300);
  const movement = await react("ArrowRight", true);
  await context.close();
  return { ...start, mission, movement };
}

test("zimny start do działającego menu i pierwszego ruchu", async ({
  browser,
}) => {
  const rows: Record<string, unknown>[] = [];
  for (const profile of profiles) {
    const runs: Awaited<ReturnType<typeof coldStart>>[] = [];
    for (let attempt = 0; attempt < 5; attempt++)
      runs.push(await coldStart(browser, profile));
    const span = (pick: (r: (typeof runs)[number]) => number) => {
      const values = sorted(runs.map(pick));
      return `${ms(values[2])} (${ms(values[0])}–${ms(values[4])})`;
    };
    rows.push({
      profil: profile.name,
      "pierwsza treść [ms]": span((r) => r.paint),
      "menu czyta wejście [ms]": span((r) => r.input),
      "Enter → plac [ms]": span((r) => r.mission),
      "kierunek → ruch [ms]": span((r) => r.movement),
      żądania: runs[0].requests,
      "treść odpowiedzi [B]": runs[0].bytes,
    });
  }
  console.log("\nZimny start, mediana (zakres) z 5 prób");
  console.table(rows);
  report.start = rows;
});

/** Shifts the mission start so that eight bricks remain as dusk begins. */
function duskPlan(level: LevelDefinition, earliest: number) {
  const dusk = DAY_NIGHT_TICKS / 2 - 15 * 60;
  const last = earliest + 2 * DAY_NIGHT_TICKS;
  for (let elapsed = earliest; elapsed < last; elapsed += 100) {
    const runs = planLevel(level, elapsed, 2);
    const session = new GameSession([level]);
    session.start(0, 2);
    for (let n = 0; n < elapsed; n++) session.tick();
    const missing = () => {
      const built = new Set(session.state.filled);
      return level.blueprint.filter((id) => !built.has(id)).length;
    };
    search: for (const [index, part] of runs.entries())
      for (let n = 0; n < part.ticks; n++) {
        if (missing() <= 8) {
          const phase = session.state.ticks % DAY_NIGHT_TICKS;
          if (phase < dusk + 20 || phase > dusk + 250) break search;
          return {
            elapsed,
            before: [...runs.slice(0, index), { ...part, ticks: n }],
            after: [
              { ...part, ticks: part.ticks - n },
              ...runs.slice(index + 1),
            ],
          };
        }
        session.tick(part.commands);
      }
  }
  throw new Error("Brak planu kończącego budowę o zmierzchu");
}

async function openSite(page: Page) {
  await page.addInitScript(() => {
    window.realFrame = window.requestAnimationFrame.bind(window);
  });
  await installFrames(page);
  await installPads(page, [0, 1]);
  await page.goto("./");
  await page.bringToFront();
  await boot(page);
  await tap(page, 0, 0);
  await expect(page.locator('[data-id="start"]')).toBeFocused();
  // The first press on this screen seats a controller.
  await tap(page, 0, 0);
  await tap(page, 1, 0);
  await expect(stage(page)).toContainText("Pad 2");
  await tap(page, 1, 0);
  await expect(stage(page)).toHaveAttribute("data-screen", "play");
}

/** Plays whole frames from the browser's own animation callbacks. Game time
 * advances one tick per frame, so every variant does the same work. */
async function sample(page: Page, frames: number, runs: CommandRun[] = []) {
  const { work, stamps } = await page.evaluate(
    ({ frames, runs }) =>
      new Promise<{ work: number[]; stamps: number[] }>((resolve) => {
        const work: number[] = [];
        const stamps: number[] = [];
        let next = 0;
        let left = 0;
        const step = (now: number) => {
          stamps.push(now);
          while (left === 0 && next < runs.length) {
            const part = runs[next++];
            left = part.ticks;
            for (const i of [0, 1]) {
              const input = part.commands[i];
              window.testPads.set(
                i,
                input.actionHeld || input.action ? [0] : [],
                [input.x, input.y],
              );
            }
          }
          if (left) left--;
          const started = performance.now();
          window.testFrames(1);
          work.push(performance.now() - started);
          if (work.length < frames) window.realFrame(step);
          else resolve({ work, stamps });
        };
        window.realFrame(step);
      }),
    { frames, runs },
  );
  const gaps = stamps.slice(1).map((stamp, i) => stamp - stamps[i]);
  return {
    "gra w klatce, mediana [ms]": ms(quantile(work, 0.5), 2),
    "gra w klatce, p95 [ms]": ms(quantile(work, 0.95), 2),
    "gra w klatce, maks. [ms]": ms(quantile(work, 1), 2),
    "odstęp klatek, p95 [ms]": ms(quantile(gaps, 0.95), 1),
    "odstępy > 25 ms [%]": ms(
      (100 * gaps.filter((gap) => gap > 25).length) / gaps.length,
      1,
    ),
  };
}

test("czas klatki na placu budowy", async ({ browser }) => {
  const level = levels[0];
  const frames = 600;
  const plan = duskPlan(level, frames + 100);
  const rows: Record<string, unknown>[] = [];
  for (const cpu of [1, 4])
    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 3840, height: 2160 },
    ]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
      await openSite(page);
      const full = viewport.width === 1920;
      const screen = `${viewport.width} × ${viewport.height}, procesor ×${cpu}`;
      const note = async (scena: string, runs?: CommandRun[]) => {
        rows.push({
          scena,
          ekran: screen,
          ...(await sample(page, frames, runs)),
        });
      };
      if (full) await note("pusty plac, dwie postacie stoją");
      const played = await page.evaluate(() => window.testMissionFrames());
      await page.evaluate(
        (idle) => window.testFrames(idle),
        plan.elapsed - played,
      );
      await run(page, plan.before);
      await expect(page.locator("#progress")).toHaveText(
        new RegExp(`^1[23]\\d / ${level.blueprint.length}$`),
      );
      await note("zmierzch, budowa w parze, brakuje 8 cegieł", plan.after);
      await expect(stage(page)).toHaveAttribute("data-screen", "play");
      if (full) {
        await page.keyboard.press("Escape");
        await page.evaluate(() => window.testFrames(2));
        await expect(stage(page)).toHaveAttribute("data-screen", "join");
        await note("pauza");
      }
      await context.close();
    }
  console.log(`\nCzas klatki, ${frames} klatek na scenę`);
  console.table(rows);
  report.frames = rows;
});
