import { spawnSync } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  writeFile,
  rm,
  readdir,
  readFile,
  copyFile,
} from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import ts from "typescript";

const root = process.cwd();
async function sources(path: string): Promise<string[]> {
  const entries = await readdir(path, { withFileTypes: true });
  const groups = await Promise.all(
    entries.map((e) => {
      const file = join(path, e.name);
      return e.isDirectory()
        ? sources(file)
        : file.endsWith(".ts")
          ? [file]
          : [];
    }),
  );
  return groups.flat();
}

function findForbidden(file: string, text: string): string[] {
  const ast = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const violations: string[] = [];
  const core = /^src\/(domain|application)\//.test(file);
  const input = file.startsWith("src/adapters/input/");
  const browserGlobals = new Set([
    "window",
    "document",
    "navigator",
    "fetch",
    "localStorage",
    "sessionStorage",
    "Date",
    "performance",
    "crypto",
    "requestAnimationFrame",
    "setTimeout",
    "clearTimeout",
    "setInterval",
    "clearInterval",
    "queueMicrotask",
    "setImmediate",
  ]);
  const network = new Set([
    "fetch",
    "WebSocket",
    "EventSource",
    "XMLHttpRequest",
    "sendBeacon",
    "RTCPeerConnection",
  ]);
  const padApis = new Set([
    "getGamepads",
    "Gamepad",
    "GamepadEvent",
    "gamepadconnected",
    "gamepaddisconnected",
  ]);
  const note = (node: ts.Node) =>
    violations.push(
      file +
        ":" +
        (ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1) +
        " " +
        node.getText(ast),
    );
  function visit(node: ts.Node): void {
    if (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) {
      if (
        (!input && padApis.has(node.text)) ||
        (core && browserGlobals.has(node.text)) ||
        network.has(node.text)
      )
        note(node);
    }
    if (
      core &&
      (ts.isPropertyAccessExpression(node) ||
        ts.isElementAccessExpression(node))
    ) {
      const field = ts.isPropertyAccessExpression(node)
        ? node.name.text
        : node.argumentExpression.getText(ast).replace(/['"]/g, "");
      if (node.expression.getText(ast) === "Math" && field === "random")
        note(node);
    }
    if (
      ts.isStringLiteralLike(node) &&
      /^(?:https?:)?\/\//i.test(node.text) &&
      node.text !== "http://www.w3.org/2000/svg"
    )
      note(node);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return violations;
}

it("kod rdzenia jest niezależny od środowiska; sprzęt odczytuje wyłącznie adapter wejścia", async () => {
  const files = await sources(join(root, "src"));
  const problems = await Promise.all(
    files.map(async (file) =>
      findForbidden(
        relative(root, file).split("\\").join("/"),
        await readFile(file, "utf8"),
      ),
    ),
  );
  expect(problems.flat()).toEqual([]);
});

it("analiza AST wykrywa zegar, losowość, DOM, sieć, timery i dostęp do padów w niedozwolonym miejscu", () => {
  const sample =
    'Date.now(); Math["random"](); window.location; document.hidden; localStorage.clear(); fetch("/"); setTimeout(callback); navigator.getGamepads()';
  const diagnostics = findForbidden("src/domain/broken.ts", sample).join("\n");
  for (const identifier of [
    "Date",
    "Math",
    "window",
    "document",
    "localStorage",
    "fetch",
    "setTimeout",
    "getGamepads",
  ])
    expect(diagnostics).toContain(identifier);
  expect(
    findForbidden("src/scenes/menu.ts", 'navigator["getGamepads"]()'),
  ).toHaveLength(1);
});

it("dependency-cruiser odrzuca przykładowy import domeny do adaptera, cykl i dostęp do prywatnego modułu", async () => {
  const fixture = await mkdtemp(join(tmpdir(), "pixel-boundaries-"));
  try {
    await copyFile(
      join(root, ".dependency-cruiser.cjs"),
      join(fixture, ".dependency-cruiser.cjs"),
    );
    await writeFile(
      join(fixture, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { moduleResolution: "Bundler", module: "esnext" },
      }),
    );
    for (const [file, code] of Object.entries({
      "src/domain/rules.ts":
        'import {read} from "../adapters/storage"; export const rule=()=>read();',
      "src/adapters/storage/index.ts":
        'import {rule} from "../../domain/rules"; export const read=()=>rule();',
    })) {
      await mkdir(dirname(join(fixture, file)), { recursive: true });
      await writeFile(join(fixture, file), code);
    }
    const cli = resolve(
      "node_modules/dependency-cruiser/bin/dependency-cruise.mjs",
    );
    const result = spawnSync(
      process.execPath,
      [
        cli,
        "--config",
        ".dependency-cruiser.cjs",
        "--output-type",
        "err",
        "src",
      ],
      { cwd: fixture, encoding: "utf8" },
    );
    expect(result.status).toBeGreaterThan(0);
    expect(result.stdout + result.stderr).toContain("pure-domain");
    expect(result.stdout + result.stderr).toContain("no-cycles");
    expect(result.stdout + result.stderr).toContain("only-public-apis");
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});
