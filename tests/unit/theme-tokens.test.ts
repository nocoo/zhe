import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "bun:test";

const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("theme tokens", () => {
  it("declares color-scheme for light and dark html modes", () => {
    expect(css).toMatch(
      /html\.light,\s*\n\s*html\[data-mode="light"\] \{\s*\n\s*color-scheme:\s*light;/,
    );
    expect(css).toMatch(
      /html\.dark,\s*\n\s*html\[data-mode="dark"\] \{\s*\n\s*color-scheme:\s*dark;/,
    );
  });

  it("keeps Zhe purple in the supported Basalt accent provider", () => {
    const src = readFileSync(resolve(process.cwd(), "components/basalt-providers.tsx"), "utf8");
    expect(src).toContain('primary: { light: "262 83% 58%", dark: "262 83% 63%" }');
    expect(src).toContain("paletteOverrides={ZHE_ACCENT}");
  });

  it("does not redeclare Basalt primary or ring tokens in app CSS", () => {
    expect(css).not.toContain("--basalt-primary:");
    expect(css).not.toContain("--basalt-primary-foreground:");
    expect(css).not.toContain("--basalt-ring:");
  });

  it("never uses dead basalt-destructive classes or strips AlertDialogAction background", () => {
    const uiFiles = [
      ...collectSourceFiles(resolve(process.cwd(), "components")),
      ...collectSourceFiles(resolve(process.cwd(), "app")),
    ];
    for (const file of uiFiles) {
      const content = readFileSync(file, "utf8");
      expect(content, `${file} contains dead basalt-destructive token`).not.toContain(
        "basalt-destructive",
      );
      const actionTags = content.match(/<AlertDialogAction\b[\s\S]*?>/g) ?? [];
      for (const tag of actionTags) {
        expect(tag, `${file} overrides AlertDialogAction bg-*`).not.toMatch(/\bbg-/);
      }
    }
  });
});
