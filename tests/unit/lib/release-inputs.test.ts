import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "bun:test";

it("ships the production compatibility contract with the local stack", () => {
  const stack = readFileSync(resolve("scripts/test-stack.ts"), "utf8");
  const config = readFileSync(resolve("worker/cloudflare.config.ts"), "utf8");
  expect(stack).toContain('"cloudflare.config.ts"');
  expect(stack).not.toContain("wrangler.toml");
  const matches = [...config.matchAll(/compatibilityDate:\s*COMPATIBILITY_DATE/g)];
  expect(matches.length).toBe(2);
});

it("includes all runtime script imports in the Docker build context", () => {
  const rules = readFileSync(resolve(".dockerignore"), "utf8").split("\n");
  expect(rules).not.toContain("scripts");
  expect(rules).toContain("!scripts/lib");
  for (const source of [
    "app/layout.tsx",
    "viewmodels/useEnvironmentViewModel.ts",
    "instrumentation.ts",
  ]) {
    const content = readFileSync(resolve(source), "utf8");
    const imports = [...content.matchAll(/["'](?:@\/|\.\/)scripts\/lib\/([^"']+)["']/g)];
    expect(imports.length).toBeGreaterThan(0);
    for (const [, name] of imports) expect(rules).toContain(`!scripts/lib/${name}.ts`);
  }
});
