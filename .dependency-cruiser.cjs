module.exports = {
  forbidden: [
    { name: "no-cycles", severity: "error", from: {}, to: { circular: true } },
    {
      name: "pure-domain",
      severity: "error",
      from: { path: "^src/domain/" },
      to: { pathNot: "^src/domain/" },
    },
    {
      name: "application-inward",
      severity: "error",
      from: { path: "^src/application/" },
      to: { pathNot: "^src/(application|domain)/" },
    },
    {
      name: "only-public-apis",
      severity: "error",
      from: { path: "^src/(?!domain/)" },
      to: { path: "^src/domain/(?!index\\.ts$)" },
    },
    {
      name: "application-public-api",
      severity: "error",
      from: { path: "^src/(?!application/)" },
      to: { path: "^src/application/(?!index\\.ts$)" },
    },
    {
      name: "levels-public-api",
      severity: "error",
      from: { path: "^src/(?!levels/)" },
      to: { path: "^src/levels/(?!index\\.ts$)" },
    },
    ...["ui", "scenes"].map((group) => ({
      name: "entry-" + group,
      severity: "error",
      from: { path: "^src/(?!" + group + "/)" },
      to: { path: "^src/" + group + "/(?!index\\.ts$)" },
    })),
    ...["input", "storage", "audio", "art"].map((group) => ({
      name: "public-" + group,
      severity: "error",
      from: { path: "^src/(?!adapters/" + group + "/)" },
      to: { path: "^src/adapters/" + group + "/(?!index\\.ts$)" },
    })),
    {
      name: "scene-independence",
      severity: "error",
      from: { path: "^src/scenes/(?!index\\.ts$)" },
      to: { path: "^src/scenes/" },
    },
    {
      name: "no-test-imports",
      severity: "error",
      from: { path: "^src/" },
      to: { path: "^tests/" },
    },
    {
      name: "declared-production-deps",
      severity: "error",
      from: { path: "^src/" },
      to: {
        dependencyTypes: [
          "npm-no-pkg",
          "npm-unknown",
          "npm-dev",
          "unknown",
          "undetermined",
          "core",
        ],
      },
    },
    {
      name: "must-resolve",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      extensions: [".ts", ".js", ".json", ".css", ".png"],
    },
  },
};
