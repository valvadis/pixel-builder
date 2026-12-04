// Local static fixture exposing the same production files at two mount points.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";
const root = resolve("dist");
// The measuring profile adds what a static host does: compressed text, no
// reuse between cold starts and a precise clock for the page.
const measuring = process.env.PERF === "1";
const text = new Set([".html", ".js", ".css"]);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".wav": "audio/wav",
  ".svg": "image/svg+xml",
};
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    ).replace(/^\/gry\/pixel-builders\//, "/");
    const file = resolve(
      root,
      "." + path + (path.endsWith("/") ? "index.html" : ""),
    );
    if (!file.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    const data = await readFile(file);
    const type = types[extname(file)] ?? "application/octet-stream";
    if (!measuring) {
      res.writeHead(200, { "Content-Type": type }).end(data);
      return;
    }
    const packed = text.has(extname(file));
    res
      .writeHead(200, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
        ...(packed ? { "Content-Encoding": "gzip" } : {}),
      })
      .end(packed ? gzipSync(data, { level: 6 }) : data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(Number(process.env.PORT ?? 4178), "127.0.0.1");
