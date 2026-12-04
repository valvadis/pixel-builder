import { expect, type Page } from "@playwright/test";

/** Both icons must present meaningful actions and remain a compact horizontal pair. */
export async function expectActionPair(
  page: Page,
  acceptId: string,
  acceptName: RegExp,
  cancelId: string,
  cancelName: RegExp,
) {
  const accept = page.locator(`[data-id="${acceptId}"]`);
  const cancel = page.locator(`[data-id="${cancelId}"]`);
  await expect(accept).toHaveAccessibleName(acceptName);
  await expect(cancel).toHaveAccessibleName(cancelName);
  const [yes, no, stage] = await Promise.all([
    accept.boundingBox(),
    cancel.boundingBox(),
    page.locator("#stage").boundingBox(),
  ]);
  if (!yes || !no || !stage) throw Error("Przyciski decyzji poza ekranem.");
  expect(yes.x + yes.width).toBeLessThan(no.x);
  expect(
    Math.abs(yes.y + yes.height / 2 - no.y - no.height / 2),
  ).toBeLessThanOrEqual(2);
  for (const box of [yes, no]) {
    expect(box.width).toBeLessThan(stage.width / 4);
    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);
  }
}

export async function expectCrewPause(page: Page, reason?: RegExp) {
  const ui = page.locator("#interface");
  await expect(page.locator("#stage")).toHaveAttribute("data-screen", "join");
  await expect(ui.getByRole("heading")).toHaveText("Ekipa");
  await expect(ui.locator('[data-id="resume"]')).toBeFocused();
  await expect(ui.locator('[data-id="keys"]')).toBeVisible();
  await expect(ui.locator('[data-id="levels"]')).toHaveCount(0);
  await expectActionPair(
    page,
    "resume",
    /^Wznów grę$/,
    "interrupt",
    /^Przerwij grę$/,
  );
  if (reason) await expect(ui).toContainText(reason);
}

export async function expectInterruption(page: Page) {
  const prompt = "Czy chcesz przerwać grę?";
  const ui = page.locator("#interface");
  await expect(page.locator("#stage")).toHaveAttribute("data-screen", "pause");
  await expect(ui.getByRole("heading")).toHaveText(prompt);
  await expect(ui.getByRole("button")).toHaveCount(2);
  await expect(ui.locator(".navhint")).toHaveCount(0);
  await expectActionPair(
    page,
    "exit",
    /^Tak, przerwij grę$/,
    "back",
    /^Nie, wróć do ekipy$/,
  );
  await expect(ui.locator('[data-id="back"]')).toBeFocused();
  await expect(ui).toHaveText(prompt);
}
