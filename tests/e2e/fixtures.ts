import { test as base } from "@playwright/test";

export { expect, type Page } from "@playwright/test";

/** A controller attached to the test machine reaches headless browsers too.
 * Every page starts with no pads; installPads replaces this stand-in. */
export const test = base.extend<{ noPhysicalPads: void }>({
  noPhysicalPads: [
    async ({ page }, use) => {
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "getGamepads", {
          configurable: true,
          value: () => [],
        }),
      );
      await use();
    },
    { auto: true },
  ],
});
