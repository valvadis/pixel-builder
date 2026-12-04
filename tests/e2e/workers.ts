import { expect, type Page } from "@playwright/test";
import type { Point } from "../../src/domain";

export async function expectHands(page: Page, id: number, carrying: boolean) {
  const name = `Gracz ${id}, ${carrying ? "niesie cegłę" : "wolne ręce"}`;
  await expect(page.getByRole("img", { name, exact: true })).toHaveCount(1);
}

/** Look for the cap crown, both sides of its brim and the face, at a foot
 * position or within a range crossed while ordinary gameplay is running. */
export async function expectWorkerAt(
  page: Page,
  id: number,
  from: Point,
  to = from,
) {
  await page.waitForFunction(
    ({ id, from, to }) => {
      const ctx = document
        .querySelector<HTMLCanvasElement>("#world canvas")
        ?.getContext("2d");
      if (!ctx) return false;
      const left = from.x - 3,
        top = from.y - 18;
      const pixels = ctx.getImageData(
        left,
        top,
        to.x - left + 4,
        to.y - top + 1,
      );
      const rgb = (x: number, y: number) => {
        const i = ((y - top) * pixels.width + x - left) * 4;
        return (
          (pixels.data[i] << 16) |
          (pixels.data[i + 1] << 8) |
          pixels.data[i + 2]
        );
      };
      const cap = id === 1 ? 0x29adff : 0xffa300;
      for (let x = from.x; x <= to.x; x++) {
        for (let y = from.y - 1; y <= to.y; y++) {
          // Each walking cycle lifts the head by one pixel.
          if (
            rgb(x, y - 17) === cap &&
            rgb(x - 3, y - 13) === cap &&
            rgb(x + 3, y - 13) === cap &&
            rgb(x, y - 11) === 0xffccaa
          )
            return true;
        }
      }
      return false;
    },
    { id, from, to },
    { polling: 16, timeout: 5000 },
  );
}
