import type { Page } from "@playwright/test";
declare global {
  interface Window {
    testFrames(count?: number): void;
    testMissionFrames(): number;
  }
}

/** Deliver normal RAF callbacks at exactly 60 Hz. The tested game still runs
 * its Phaser loop, polls devices, simulates and draws every requested frame. */
export async function installFrames(page: Page) {
  await page.addInitScript(() => {
    let time = 0;
    let id = 0;
    let activeFrames = 0;
    window.testMissionFrames = () => activeFrames;
    const pending = new Map<number, FrameRequestCallback>();
    window.requestAnimationFrame = (callback) => {
      pending.set(++id, callback);
      return id;
    };
    window.cancelAnimationFrame = (key) => {
      pending.delete(key);
    };
    window.testFrames = (count = 1) => {
      for (let i = 0; i < count; i++) {
        const stage = document.getElementById("stage");
        const before = stage?.dataset.screen;
        time += 1000 / 60;
        const batch = [...pending];
        for (const [k, fn] of batch) {
          if (pending.delete(k)) fn(time);
        }
        // The script may pause or take screenshots before replaying inputs.
        // Keep the independent planner on the same obstacle schedule.
        const after = stage?.dataset.screen;
        if (after === "home") activeFrames = 0;
        if (before === "play" && after === "play") activeFrames++;
      }
    };
  });
}
