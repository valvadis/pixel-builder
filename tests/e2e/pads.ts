import type { Page } from "@playwright/test";

interface MockPads {
  connect(index: number, mapping?: string): void;
  drop(index: number): void;
  set(index: number, buttons: number[], axes?: number[]): void;
  nextPoll(): Promise<void>;
}
declare global {
  interface Window {
    testPads: MockPads;
  }
}

/** Install only the browser device boundary. The game loop still handles every input. */
export async function installPads(
  page: Page,
  initial: number[] = [],
): Promise<void> {
  await page.addInitScript((indices: number[]) => {
    interface Sample {
      connected: boolean;
      id: string;
      index: number;
      mapping: string;
      axes: number[];
      buttons: { pressed: boolean; touched: boolean; value: number }[];
    }
    const devices: (Sample | null)[] = [];
    let waiters: (() => void)[] = [];
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => {
        const notify = waiters;
        waiters = [];
        notify.forEach((resolve) => resolve());
        return devices.slice();
      },
    });
    window.testPads = {
      connect(index, mapping = "standard") {
        devices[index] = {
          connected: true,
          id: "Mock Standard Controller",
          index,
          mapping,
          axes: [0, 0],
          buttons: Array.from({ length: 17 }, () => ({
            pressed: false,
            touched: false,
            value: 0,
          })),
        };
      },
      set(index, buttons, axes = [0, 0]) {
        const device = devices[index];
        if (!device) throw Error("Odłączone urządzenie");
        device.axes = axes;
        device.buttons = device.buttons.map((_, i) => ({
          pressed: buttons.includes(i),
          touched: buttons.includes(i),
          value: Number(buttons.includes(i)),
        }));
      },
      drop(index) {
        const device = devices[index];
        if (!device) return;
        devices[index] = null;
        const event = new Event("gamepaddisconnected");
        Object.defineProperty(event, "gamepad", { value: device });
        window.dispatchEvent(event);
      },
      nextPoll() {
        return new Promise<void>((resolve) => waiters.push(resolve));
      },
    };
    indices.forEach((i) => window.testPads.connect(i));
  }, initial);
}

export async function connectPad(page: Page, index: number): Promise<void> {
  await page.evaluate(async (i) => {
    window.testPads.connect(i);
    await window.testPads.nextPoll();
  }, index);
}
export async function dropPad(page: Page, index: number): Promise<void> {
  await page.evaluate(async (i) => {
    window.testPads.drop(i);
    await window.testPads.nextPoll();
  }, index);
}
export async function setPad(
  page: Page,
  index: number,
  buttons: number[],
  axes = [0, 0],
): Promise<void> {
  await page.evaluate(
    async (p) => {
      window.testPads.set(p.index, p.buttons, p.axes);
      await window.testPads.nextPoll();
    },
    { index, buttons, axes },
  );
}
export async function tapPad(
  page: Page,
  index: number,
  button: number,
): Promise<void> {
  await setPad(page, index, [button]);
  await setPad(page, index, []);
}
