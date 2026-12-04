import { test, expect, type Page } from "./fixtures";
import { chooseWithKeyboard } from "./game";
import { levels } from "../../src/levels";
import { expectHands, expectWorkerAt } from "./workers";

async function safeArea(page: Page, selector: string) {
  const clipped = await page.locator(selector).evaluateAll((elements) => {
    const stage = document.querySelector("#stage")!.getBoundingClientRect();
    const left = stage.x + stage.width * 0.05 - 1,
      right = stage.right - stage.width * 0.05 + 1;
    const top = stage.y + stage.height * 0.05 - 1,
      bottom = stage.bottom - stage.height * 0.05 + 1;
    return elements
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          (r.left < left || r.right > right || r.top < top || r.bottom > bottom)
        );
      })
      .map((el) => el.textContent || el.tagName);
  });
  expect(clipped).toEqual([]);
}

for (const [width, height] of [
  [800, 600],
  [1920, 1080],
  [3840, 2160],
]) {
  test(`pełna plansza, fokus i obszar bezpieczny w ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const stage = page.locator("#stage"),
      canvas = stage.locator("canvas");
    await expect(canvas).toBeVisible();
    await expect(page.locator('[data-id="play"]')).toBeFocused();
    const body = page.locator("body");
    await expect(body).not.toContainText(/lokalna kooperacja/i);
    await expect(body.getByText(/^P[12]$/i)).toHaveCount(0);
    const focusStyle = await page.locator(":focus").evaluate((el) => {
      const active = getComputedStyle(el);
      const inactive = getComputedStyle(
        document.querySelector('[data-id="settings"]')!,
      );
      return (
        active.outline !== inactive.outline ||
        active.backgroundColor !== inactive.backgroundColor ||
        active.boxShadow !== inactive.boxShadow
      );
    });
    expect(focusStyle).toBe(true);
    const layout = await canvas.evaluate((canvas) => {
      const r = canvas.getBoundingClientRect(),
        s = document.querySelector("#stage")!.getBoundingClientRect();
      return {
        x: r.x,
        y: r.y,
        width: r.width,
        height: r.height,
        stageWidth: s.width,
        stageHeight: s.height,
        pixels: [canvas.getAttribute("width"), canvas.getAttribute("height")],
        page: [
          document.documentElement.scrollWidth,
          document.documentElement.scrollHeight,
        ],
      };
    });
    expect(layout.pixels).toEqual(["320", "240"]);
    expect(
      Math.abs(layout.width - (layout.height * 4) / 3),
    ).toBeLessThanOrEqual(1);
    expect(Math.abs(layout.width - layout.stageWidth)).toBeLessThanOrEqual(2);
    expect(Math.abs(layout.height - layout.stageHeight)).toBeLessThanOrEqual(2);
    expect(layout.y).toBeGreaterThanOrEqual(0);
    expect(layout.y + layout.height).toBeLessThanOrEqual(height + 1);
    expect(layout.page).toEqual([width, height]);
    if (width / height > 4 / 3) {
      expect(layout.x).toBeGreaterThan(0);
      expect(Math.abs(layout.x * 2 + layout.width - width)).toBeLessThanOrEqual(
        2,
      );
    }
    await safeArea(page, ".titleblock img,.homemenu button");
    await chooseWithKeyboard(page, "settings");
    await safeArea(page, ".panel button,.panel h2");
    await chooseWithKeyboard(page, "keys");
    await expect(page.locator('[data-id="bind-0-action"]')).toContainText(
      "Enter",
    );
    await expect(page.locator('[data-id="bind-1-action"]')).toContainText("F");
    await expect(page.locator('[data-id$="-grip"]')).toHaveCount(0);
    await safeArea(page, ".keygrid button,.panel-action,#keynotice");
    await page.keyboard.press("Escape");
    await expect(stage).toHaveAttribute("data-screen", "settings");
    await page.keyboard.press("Escape");
    await expect(page.locator('[data-id="play"]')).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(stage).toHaveAttribute("data-screen", "join");
    await expect(stage).not.toContainText("Naciśnij przycisk na padzie");
    await safeArea(page, ".panel button,.panel h2,.panel p");
    await page.keyboard.press("ArrowUp");
    await expect(page.locator('[data-id="levels"]')).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(stage).toHaveAttribute("data-screen", "levels");
    await safeArea(page, ".panel button,.panel h2");
    await page.keyboard.press("Escape");
    await expect(page.locator('[data-id="levels"]')).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator('[data-id="start"]')).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(stage).toHaveAttribute("data-screen", "play");
    await expect(page.locator("#hud")).toContainText("Ratusz");
    for (const [i, spawn] of levels[0].spawns.entries()) {
      await expectWorkerAt(page, i + 1, spawn);
      await expectHands(page, i + 1, false);
    }
    await expect(
      stage.getByText(/^P[12]$/i).filter({ visible: true }),
    ).toHaveCount(0);
    await expect(
      page.locator("#actions,#objective,#p1-hint,#p2-hint,.gamefoot"),
    ).toHaveCount(0);
    await safeArea(page, "#hud strong");
    await expect(page.locator(".visually-hidden")).toHaveCSS(
      "clip-path",
      "inset(50%)",
    );
    await expect(page.locator(".visually-hidden")).toHaveCSS("height", "1px");
  });
}

test("pełny ekran centruje planszę i zachowuje 4:3 w Full HD i 4K", async ({
  page,
}) => {
  for (const [width, height] of [
    [1920, 1080],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await expect(page.locator("#world canvas")).toBeVisible();
    await chooseWithKeyboard(page, "settings");
    await chooseWithKeyboard(page, "fullscreen");
    await expect(page.locator("#cabinet:fullscreen")).toHaveCount(1);
    const box = await page.locator("#world canvas").evaluate((canvas) => {
      const { x, y, width, height } = canvas.getBoundingClientRect();
      return {
        x,
        y,
        width,
        height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      };
    });
    expect(
      Math.abs(box.x * 2 + box.width - box.viewportWidth),
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(box.y * 2 + box.height - box.viewportHeight),
    ).toBeLessThanOrEqual(1);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.width / box.height).toBeCloseTo(4 / 3, 5);
    expect(box.width % 320).toBe(0);
    expect(box.height % 240).toBe(0);
    await chooseWithKeyboard(page, "fullscreen");
    await expect(page.locator("#cabinet:fullscreen")).toHaveCount(0);
  }
});

for (const path of ["./", "./gry/pixel-builders/"]) {
  test(`wszystkie pliki gry pod ścieżką ${path}; dalsza gra offline`, async ({
    page,
    context,
    baseURL,
  }) => {
    const base = new URL(path, baseURL);
    const errors: string[] = [];
    const requests: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("requestfailed", (request) =>
      errors.push(request.url() + " " + request.failure()?.errorText),
    );
    page.on("response", (response) => {
      if (response.status() >= 400)
        errors.push(response.status() + " " + response.url());
    });
    await context.route(/^https?:\/\//, async (route) => {
      const url = new URL(route.request().url());
      if (
        url.origin !== base.origin ||
        !url.pathname.startsWith(base.pathname)
      ) {
        errors.push("Poza katalogiem gry: " + url.href);
        await route.abort();
        return;
      }
      requests.push(url.pathname);
      await route.continue();
    });
    await page.goto(path);
    await expect(page.locator("canvas")).toBeVisible();
    await chooseWithKeyboard(page, "play");
    await expect(page.locator("#stage")).toHaveAttribute("data-screen", "join");
    await chooseWithKeyboard(page, "start");
    await expect(page.locator("#hud")).toContainText("Ratusz");
    // Art is bundled and every sound is computed in the browser, so nothing else is fetched.
    await context.setOffline(true);
    await page.keyboard.press("Enter");
    await expectHands(page, 1, true);
    await page.keyboard.press("Escape");
    await expect(page.locator('[data-id="resume"]')).toBeVisible();
    expect(requests.some((p) => p.endsWith(".js"))).toBe(true);
    expect(requests.filter((p) => /\.(wav|ogg|mp3|m4a)$/.test(p))).toEqual([]);
    expect(errors).toEqual([]);
  });
}
