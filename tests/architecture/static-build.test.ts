import { access, readFile, readdir, mkdtemp, rm } from "node:fs/promises";
import { join, relative, extname } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import { build } from "vite";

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
      ".wav",
      ".woff2",
      ".webp",
      ".ogg",
    ]);
    expect(
      entries.filter(
        (entry) => entry.isFile() && !extensions.has(extname(entry.name)),
      ),
    ).toEqual([]);
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
}, 60_000);
