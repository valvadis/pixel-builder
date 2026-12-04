import { defineConfig } from "vite";
import { proveLevels } from "./tools/prove-levels";
export default defineConfig({
  base: "./",
  plugins: [proveLevels()],
  build: { modulePreload: { polyfill: false } },
});
