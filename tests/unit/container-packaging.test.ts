import { readdirSync, readFileSync } from "node:fs";
import { dirname, matchesGlob, resolve } from "node:path";
import { describe, expect, it } from "bun:test";

const source = (file: string) => readFileSync(resolve(file), "utf8");
const dockerfile = source("Dockerfile");
const rules = source(".dockerignore").trim().split("\n");
const sourceDirectories = [
  "actions",
  "app",
  "components",
  "contexts",
  "hooks",
  "lib",
  "models",
  "viewmodels",
  "public",
];
const connectorFiles = ["core", "dns", "github-core", "screenshot-core", "sources", "types"];
const scriptFiles = ["environment-mode", "local-client-script", "provider-fixtures"];

const allowlist = [
  "package.json",
  "bun.lock",
  "patches/",
  "patches/**",
  "next.config.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "auth.ts",
  "proxy.ts",
  "instrumentation.ts",
  ...sourceDirectories.flatMap((directory) => [`${directory}/`, `${directory}/**`]),
  "cli/",
  "cli/src/",
  "cli/src/connector/",
  ...connectorFiles.map((name) => `cli/src/connector/${name}.ts`),
  "scripts/",
  "scripts/container-main.ts",
  "scripts/lib",
  ...scriptFiles.map((name) => `scripts/lib/${name}.ts`),
];

const directoryExclusions = [
  "cli/*",
  "cli/src/*",
  "cli/src/connector/*",
  "scripts/*",
  "scripts/lib/*",
];
const exclusions = [
  "**/.env*",
  "**/.dev.vars*",
  "**/*.pem",
  "**/*.key",
  "**/.npmrc",
  "**/.git",
  "**/node_modules",
  "**/.next",
  "**/.next-*",
  "**/*.tsbuildinfo",
  "**/.cloudflare",
  "**/.demo-storage",
  "**/.test-storage",
  "**/.artifacts",
  "**/.connector",
  "**/.auth",
  "**/coverage",
  "**/dist",
  "**/playwright-report",
  "**/test-results",
  "**/*.test.*",
  "**/*.spec.*",
];

describe("production container packaging", () => {
  it("pins official Bun, Node 26 builder, and distroless runtime images with a frozen install", () => {
    expect(dockerfile.match(/^FROM .*$/gm)).toEqual([
      "FROM oven/bun:1.5.0@sha256:01967713f1169462f5d7a800801b3371a1061262bb44b9425a9049cee5d8eed8 AS bun",
      "FROM node:26.15.1-bookworm-slim@sha256:7aca44a7e957ff8170d0ea1fcfdc4c5828cd31927abd829007d4e5b668ad207e AS base",
      "FROM base AS deps",
      "FROM base AS builder",
      "FROM gcr.io/distroless/cc-debian13:nonroot@sha256:147226966a55b5d45e282d5c504872f2b0abcc2ef2a3a7eba44f8e175f872bdd AS runtime",
    ]);
    expect(dockerfile).toContain("COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun");
    expect(dockerfile).toContain(
      "COPY package.json bun.lock ./\nCOPY patches ./patches\nRUN bun install --frozen-lockfile",
    );
    expect(dockerfile).toContain("COPY --from=deps /app/node_modules ./node_modules");
    expect(dockerfile).toContain("COPY . .");
    expect(dockerfile).toContain("RUN node node_modules/next/dist/bin/next build");
    expect(dockerfile).toContain("bun build --compile --aot --trim");
    expect(dockerfile).toContain("--external sharp");
    expect(dockerfile).toContain("--no-compile-autoload-dotenv");
    expect(dockerfile).toContain("--no-compile-autoload-bunfig");
    expect(dockerfile).toContain("--asset .next");
    expect(dockerfile).toContain("--asset public");
    expect(dockerfile).toContain("--asset package.json");
    expect(dockerfile).toContain("--outfile /app/zhe");
    expect(dockerfile).not.toMatch(/bun (?:run |--bun )?next|--(?:production|omit|ignore-scripts)/);
  });

  it("has no build arguments, credentials or test-mode overrides", () => {
    expect(dockerfile).not.toMatch(/^ARG\s|--mount=type=secret|COPY[^\n]*\.env/gm);
    expect(dockerfile.match(/^ENV [^\n]*(?:\n[ \t]+[^\n]+)*/gm)).toEqual([
      "ENV NEXT_TELEMETRY_DISABLED=1",
      "ENV NEXT_WORKER_COUNT=2",
      "ENV NODE_OPTIONS=--max-old-space-size=2048",
      "ENV NODE_ENV=production \\\n    NEXT_TELEMETRY_DISABLED=1 \\\n    PORT=7006 \\\n    HOSTNAME=0.0.0.0",
    ]);
  });

  it("ships a single AOT binary on distroless nonroot with unoptimized images and zero memory cache", () => {
    const runtime = dockerfile.split("AS runtime\n")[1] ?? "";
    expect(runtime).toContain("COPY --from=builder --chown=1000:1000 /app/zhe /app/zhe");
    expect(runtime).toContain("USER 1000:1000");
    expect(runtime).toContain("PORT=7006");
    expect(runtime).toContain("HOSTNAME=0.0.0.0");
    expect(runtime).toContain("EXPOSE 7006");
    expect(runtime).toContain('CMD ["/app/zhe", "--healthcheck"]');
    expect(runtime.trim().endsWith('ENTRYPOINT ["/app/zhe"]')).toBe(true);
    expect(source("next.config.ts")).toMatch(/output:\s*"standalone"/);
    expect(source("next.config.ts")).toMatch(/unoptimized:\s*true/);
    expect(source("next.config.ts")).toMatch(/cacheMaxMemorySize:\s*0/);
  });

  it("allowlists only build inputs, then excludes nested secrets and host state", () => {
    expect(rules[0]).toBe("**");
    expect(rules.filter((rule) => rule.startsWith("!"))).toEqual(
      allowlist.map((file) => `!${file}`),
    );
    expect(rules.filter((rule) => !rule.startsWith("!"))).toEqual([
      "**",
      ...directoryExclusions,
      ...exclusions,
    ]);
    expect(rules.slice(-exclusions.length)).toEqual(exclusions);
    const included = (file: string) => {
      const parts = file.split("/");
      const parents = parts.map((_, index) => parts.slice(0, index + 1).join("/"));
      return rules.reduce((allowed, rule) => {
        const negated = rule.startsWith("!");
        const pattern = rule.replace(/^!/, "").replace(/\/$/, "");
        return parents.some((parent) => matchesGlob(parent, pattern)) ? negated : allowed;
      }, true);
    };
    for (const file of allowlist.filter((entry) => !entry.endsWith("/") && !entry.endsWith("/**")))
      expect(included(file), file).toBe(true);
    for (const file of [
      "app/layout.tsx",
      "public/logo-80.png",
      "lib/db/schema.ts",
      "components/animated-card-list.tsx",
    ])
      expect(included(file), file).toBe(true);
    for (const file of [
      ".env.local",
      "next-env.d.ts",
      "node_modules/next/package.json",
      ".next/standalone/server.js",
      ".next-local/cache/data",
      ".next-test/run/server.js",
      ".demo-storage/data.sqlite",
      ".test-storage/runs/data.sqlite",
      ".artifacts/build.log",
      ".git/config",
      ".npmrc",
      "worker/src/index.ts",
      "cli/package.json",
      "cli/node_modules/package/index.js",
      "cli/src/index.ts",
      "cli/src/connector/runtime.ts",
      "cli/src/connector/eagle-native.py",
      "scripts/release.ts",
      "scripts/lib/local-run.ts",
      "app/.env.production",
      "public/.dev.vars",
      "lib/nested/private.key",
      "public/nested/cert.pem",
      "lib/node_modules/package/index.js",
      "public/.test-storage/data",
      "lib/example.test.ts",
    ])
      expect(included(file), file).toBe(false);
    expect(allowlist).not.toContain("next-env.d.ts");
    const tsconfig = JSON.parse(source("tsconfig.json"));
    expect(tsconfig.compilerOptions.paths["@/*"]).toEqual(["./*"]);
    expect(tsconfig.exclude).toEqual(expect.arrayContaining(["node_modules", "worker", "cli"]));
  });

  it("retains imported CLI/script modules and their transitive relative imports", () => {
    const files = [
      "auth.ts",
      "proxy.ts",
      "instrumentation.ts",
      ...sourceDirectories.flatMap((directory) =>
        readdirSync(directory, { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isFile() && /\.[cm]?[jt]sx?$/.test(entry.name))
          .map((entry) => resolve(entry.parentPath, entry.name)),
      ),
      ...connectorFiles.map((name) => `cli/src/connector/${name}.ts`),
      ...scriptFiles.map((name) => `scripts/lib/${name}.ts`),
    ];
    for (const file of files) {
      for (const [, specifier = ""] of source(file).matchAll(
        /(?:\bfrom\s*|\bimport\s*\(\s*)["']([^"']+)["']/g,
      )) {
        const imported = specifier.startsWith("@/")
          ? resolve(specifier.slice(2))
          : specifier.startsWith(".")
            ? resolve(dirname(resolve(file)), specifier)
            : "";
        for (const directory of ["cli", "scripts"]) {
          const prefix = `${resolve(directory)}/`;
          if (!imported.startsWith(prefix)) continue;
          const relative = `${directory}/${imported.slice(prefix.length)}`.replace(/\.[jt]s$/, "");
          expect(rules, `${file} imports ${specifier}`).toContain(`!${relative}.ts`);
          expect(() => source(`${relative}.ts`)).not.toThrow();
        }
      }
    }
  });
});
