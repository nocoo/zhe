#!/usr/bin/env bun
/**
 * API E2E test runner — runs all L2 tests via real HTTP against a fully
 * local stack (wrangler dev + Miniflare D1/KV + native R2).
 *
 * No remote Cloudflare resources are required — `wrangler whoami` may report
 * "not logged in" and the tests still pass. See scripts/test-stack.ts.
 */
import { type ChildProcess, spawn } from "node:child_process";
import { executeD1, TEST_USER } from "../tests/playwright/helpers/d1";
import { shutdownL2, terminateChild } from "./lib/crash-shutdown";
import { prepareTestEnvironment } from "./lib/test-environment";
import {
  applyLocalStackEnv,
  D1_PROXY_SECRET,
  type LocalStack,
  setWorkerCrashHandler,
  startLocalStack,
  stopLocalStack,
  WORKER_URL,
  WRANGLER_LOG_PATH,
} from "./test-stack";

const PROJECT_ROOT = process.cwd();
const API_E2E_PORT = Number(process.env.ZHE_TEST_APP_PORT ?? 17006);
const ORIGIN_PORT = Number(process.env.ZHE_TEST_ORIGIN_PORT ?? 17007);
const BASE_URL = `http://localhost:${API_E2E_PORT}`;
const ORIGIN_URL = `http://127.0.0.1:${ORIGIN_PORT}`;
const HEALTH_TIMEOUT_MS = 60_000;
const HEALTH_POLL_MS = 100;

// ---------------------------------------------------------------------------
// Generic child process runner
// ---------------------------------------------------------------------------

// Track the vitest subprocess so a wrangler crash can kill it instead of
// letting it run to its ECONNREFUSED-driven timeout.
let vitestChild: ChildProcess | null = null;

function runCommand(args: string[], env?: Record<string, string>): Promise<number> {
  return new Promise((done) => {
    const child = spawn("bun", args, {
      env: { ...process.env, ...env },
      stdio: "inherit",
      cwd: PROJECT_ROOT,
    });
    vitestChild = child;
    child.on("close", (code: number | null) => {
      vitestChild = null;
      done(code ?? 1);
    });
  });
}

// ---------------------------------------------------------------------------
// _test_marker verification (against local stack)
// ---------------------------------------------------------------------------

async function verifyTestMarker(): Promise<boolean> {
  const res = await fetch(`${WORKER_URL}/api/d1-query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${D1_PROXY_SECRET}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ sql: "SELECT value FROM _test_marker WHERE key = 'env'", params: [] }),
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { success: boolean; results?: Array<{ value: string }> };
  return data.success && data.results?.[0]?.value === "test";
}

// ---------------------------------------------------------------------------
// Dev server lifecycle
// ---------------------------------------------------------------------------

function startServer(): ChildProcess {
  console.log(`[api-e2e] Starting built Next.js origin on port ${ORIGIN_PORT}...`);
  const child = spawn("bun", ["run", "next", "start", "-p", String(ORIGIN_PORT)], {
    env: {
      ...process.env,
      PLAYWRIGHT: "1",
      NODE_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
    cwd: PROJECT_ROOT,
  });

  child.stdout?.on("data", (chunk: Buffer) => {
    const text = chunk.toString().trim();
    if (text) console.log(`  [server] ${text}`);
  });

  child.stderr?.on("data", (chunk: Buffer) => {
    const text = chunk.toString().trim();
    if (text) console.log(`  [server:err] ${text}`);
  });

  return child;
}

async function waitForHealth(): Promise<boolean> {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) {
        console.log("[api-e2e] Server is ready.");
        return true;
      }
    } catch {
      // server not up yet
    }
    await new Promise((r) => setTimeout(r, HEALTH_POLL_MS));
  }
  return false;
}

function killServer(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null) return Promise.resolve();
  console.log("[api-e2e] Shutting down dev server...");
  return terminateChild(child, 5_000);
}

// ---------------------------------------------------------------------------
// Test execution
// ---------------------------------------------------------------------------

async function runHttpTests(): Promise<number> {
  return runCommand(["x", "vitest", "run", "--config", "vitest.api.config.ts"], {
    API_E2E_BASE_URL: BASE_URL,
    WORKER_SECRET: process.env.WORKER_SECRET ?? "",
  });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  prepareTestEnvironment();
  // Daily dev uses HTTPS cookies; this isolated HTTP stack must use its own origin.
  process.env.AUTH_URL = BASE_URL;

  console.log("\n━━━ L2: Real HTTP API E2E tests (local stack) ━━━\n");

  // Port-busy check before spawning anything heavy
  for (const checkUrl of [`${BASE_URL}/api/health`, `${ORIGIN_URL}/api/health`]) {
    try {
      const res = await fetch(checkUrl);
      if (res.ok) {
        console.warn(
          `⚠️  [api-e2e] ${checkUrl} already responding. Kill the existing server first.`,
        );
        process.exit(1);
      }
    } catch {
      // expected — port is free
    }
  }

  let stack: LocalStack | null = null;
  let server: ChildProcess | null = null;
  let exitCode = 1;
  // Fail fast: if wrangler dies mid-suite the D1 proxy is gone and every
  // downstream vitest test will ECONNREFUSED for the remaining timeout. Kill
  // vitest + the Next dev webServer first, THEN flush the wrangler log stream
  // to disk, THEN process.exit(1). Doing exit(1) synchronously from `exit`
  // truncated the tail (verified with a 20 MB pipe reproducer).
  setWorkerCrashHandler(async (message) => {
    console.error("");
    console.error("━━━ FATAL: wrangler dev crashed during L2 API E2E ━━━");
    console.error(message);
    console.error("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.error(`Full wrangler log: ${WRANGLER_LOG_PATH}`);
    // Ordered shutdown — see scripts/lib/crash-shutdown.ts. `startLocalStack`
    // itself now flushes the tee log inside the two-stage listener, so this
    // is defence in depth; the shutdown helper is fully covered by
    // fault-injection tests (tests/unit/lib/test-stack-crash-*).
    await shutdownL2({
      vitestChild,
      server,
      wranglerLogStream: stack?.wranglerLogStream,
    });
    process.exit(1);
  });
  try {
    stack = await startLocalStack();
    applyLocalStackEnv();

    if (!(await verifyTestMarker())) {
      throw new Error(
        "_test_marker check failed against the local stack — migrations may not have applied.",
      );
    }

    await executeD1("INSERT INTO users (id, name, email) VALUES (?, ?, ?)", [
      TEST_USER.id,
      TEST_USER.name,
      TEST_USER.email,
    ]);

    const build = await runCommand(["run", "next", "build"], { PLAYWRIGHT: "1" });
    if (build !== 0) throw new Error("Test server build failed");
    server = startServer();
    const ready = await waitForHealth();
    if (!ready) {
      throw new Error(`Server failed to start within ${HEALTH_TIMEOUT_MS / 1000}s`);
    }
    exitCode = await runHttpTests();
  } catch (err) {
    console.error(`❌ [api-e2e] ${err instanceof Error ? err.message : String(err)}`);
    exitCode = 1;
  } finally {
    if (server) await killServer(server);
    if (stack) await stopLocalStack(stack, exitCode === 0);
  }

  process.exit(exitCode);
}

main();
