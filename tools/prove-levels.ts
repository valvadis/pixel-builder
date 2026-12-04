import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { Plugin } from "vite";
import { validateLevel } from "../src/levels/validate";

/** Fails the production build when a level is malformed or cannot be completed. */
export function proveLevels(dir = "src/levels"): Plugin {
  return {
    name: "prove-levels",
    apply: "build",
    async buildStart() {
      const files = (await readdir(dir)).filter((f) => f.endsWith(".json"));
      for (const file of files) {
        try {
          validateLevel(JSON.parse(await readFile(join(dir, file), "utf8")));
        } catch (error) {
          this.error(`${file}: ${(error as Error).message}`);
        }
      }
    },
  };
}
