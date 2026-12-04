import {
  access,
  readFile,
  readdir,
  mkdtemp,
  rm,
  writeFile,
} from "node:fs/promises";
import { join, relative, extname } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import { gzipSync } from "node:zlib";
import { build } from "vite";
import { proveLevels } from "../../tools/prove-levels";
import cityHall from "../../src/levels/city-hall.json" with { type: "json" };

it("Vite tworzy samodzielny katalog statyczny; ścieżki działają w / i /gry/budowa/", async () => {
  const outDir = await mkdtemp(join(tmpdir(), "pixel-static-"));
  try {
    const output = await build({
      logLevel: "silent",
      mode: "production",
      build: { outDir },
    });
    if (!("output" in output))
      throw Error("Oczekiwano pojedynczego statycznego bundla.");
    const html = await readFile(join(outDir, "index.html"), "utf8");
    const refs = [
      ...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi),
    ].map((m) => m[1]);
    expect(refs.some((s) => s.endsWith(".js"))).toBe(true);
    for (const prefix of ["/", "/gry/budowa/"]) {
      for (const ref of refs) {
        if (/^data:image\/(?:svg\+xml|png|x-icon)(?:;[^,]+)?,/i.test(ref))
          continue;
        expect(ref).not.toMatch(/^(?:[a-z]+:|\/)/i);
        const url = new URL(ref, "https://static.invalid" + prefix);
        expect(url.pathname.startsWith(prefix)).toBe(true);
        await access(join(outDir, url.pathname.slice(prefix.length)));
      }
    }
    for (const file of output.output) {
      if (file.type !== "chunk") continue;
      for (const dependency of [
        ...file.imports,
        ...file.dynamicImports,
        ...file.referencedFiles,
      ])
        await access(join(outDir, dependency));
      expect(file.code.includes("testPads")).toBe(false);
      // The movement-graph proof runs at build time, never when the menu opens.
      expect(file.code.includes("nieosiągaln")).toBe(false);
      for (const module of Object.keys(file.modules))
        expect(relative(process.cwd(), module)).not.toMatch(
          /(?:^|\/)tests\/|playwright\/test|vitest\/dist/,
        );
    }
    const entries = await readdir(outDir, {
      recursive: true,
      withFileTypes: true,
    });
    const extensions = new Set([
      ".js",
      ".css",
      ".html",
      ".svg",
      ".png",
      ".ico",
      ".woff2",
      ".webp",
    ]);
    expect(
      entries.filter(
        (entry) => entry.isFile() && !extensions.has(extname(entry.name)),
      ),
    ).toEqual([]);
    const files = entries.filter((entry) => entry.isFile());
    expect(files).toHaveLength(3);
    const size = async (extension: string, compress: boolean) => {
      let total = 0;
      for (const entry of files.filter((f) => extname(f.name) === extension)) {
        const data = await readFile(join(entry.parentPath, entry.name));
        total += compress ? gzipSync(data, { level: 6 }).length : data.length;
      }
      return total;
    };
    expect(await size(".js", true)).toBeLessThanOrEqual(40_000);
    expect(await size(".css", true)).toBeLessThanOrEqual(5_000);
    let all = 0;
    for (const extension of extensions) all += await size(extension, false);
    expect(all).toBeLessThanOrEqual(120_000);
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
}, 60_000);

it("produkcyjny build odrzuca uszkodzoną planszę z nazwą pliku", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pixel-levels-"));
  try {
    await writeFile(join(dir, "ok.json"), JSON.stringify(cityHall));
    await writeFile(
      join(dir, "broken.json"),
      JSON.stringify({ ...cityHall, spawns: [cityHall.spawns[0]] }),
    );
    await writeFile(join(dir, "entry.js"), "export default 1;");
    await expect(
      build({
        configFile: false,
        logLevel: "silent",
        root: dir,
        plugins: [proveLevels(dir)],
        build: {
          write: false,
          rollupOptions: { input: join(dir, "entry.js") },
        },
      }),
    ).rejects.toThrow(/broken\.json: Niepoprawna plansza/);
    await rm(join(dir, "broken.json"));
    await expect(
      build({
        configFile: false,
        logLevel: "silent",
        root: dir,
        plugins: [proveLevels(dir)],
        build: {
          write: false,
          rollupOptions: { input: join(dir, "entry.js") },
        },
      }),
    ).resolves.toBeDefined();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}, 60_000);
