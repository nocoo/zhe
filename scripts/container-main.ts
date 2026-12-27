import { readFileSync } from "node:fs";
import path from "node:path";

const command = process.argv[2];

if (command === "--version") {
  const pkg = JSON.parse(readFileSync(path.join(import.meta.dir, "package.json"), "utf8")) as {
    version: string;
  };
  console.log(pkg.version);
  process.exit(0);
}

if (command === "--uid") {
  console.log(String(process.getuid?.() ?? ""));
  process.exit(0);
}

if (command === "--healthcheck") {
  const port = process.env.PORT || "7006";
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/live`, {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    process.exit(response.ok ? 0 : 1);
  } catch {
    process.exit(1);
  }
}

if (command === "--server-actions") {
  const manifest = JSON.parse(
    readFileSync(path.join(import.meta.dir, ".next/server/server-reference-manifest.json"), "utf8"),
  ) as { node: Record<string, unknown> };
  console.log(JSON.stringify(manifest.node));
  process.exit(0);
}

const serverEntry = "./server.js";
await import(serverEntry);
