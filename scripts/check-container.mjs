import assert from "node:assert/strict";
import { setTimeout } from "node:timers/promises";

const expectedVersion = process.env.EXPECTED_VERSION;
assert(expectedVersion, "EXPECTED_VERSION is required");
const expectedActionId = process.env.EXPECTED_ACTION_ID;
const origin = process.env.BASE_URL || `http://127.0.0.1:${process.env.PORT || "7006"}`;

let response;
for (let attempt = 0; attempt < 30; attempt++) {
  response = await fetch(`${origin}/api/live`, {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  if (response) break;
  await setTimeout(500);
}
assert(response, "Standalone server did not start");
assert.equal(response.status, 503);
assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
assert.equal(response.headers.get("cache-control"), "no-store");
assert.equal(response.headers.get("x-robots-tag"), "noindex");
assert.equal(response.headers.get("x-content-type-options"), "nosniff");
const live = await response.json();
assert.equal(live.status, "down");
assert.equal(live.checks?.db, "error");
assert.equal(live.component, "zhe");
assert.equal(live.version, expectedVersion);
assert.equal(live.database.connected, false);

for (const method of ["GET", "POST"]) {
  const denied = await fetch(`${origin}/api/v1/links`, {
    method,
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(denied.status, 401);
}

for (const assetPath of ["/github-preview.jpg", "/logo-24.png"]) {
  const asset = await fetch(`${origin}${assetPath}`, {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(asset.status, 200, assetPath);
  assert((await asset.arrayBuffer()).byteLength > 0, assetPath);
}

const home = await fetch(origin, { redirect: "error", signal: AbortSignal.timeout(5000) });
assert.equal(home.status, 200);
const html = await home.text();
const paths = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+\.(?:js|css))"/g)].map(
  (match) => match[1],
);
assert(
  paths.some((path) => path.endsWith(".js")),
  "No Next JavaScript asset found",
);
assert(
  paths.some((path) => path.endsWith(".css")),
  "No Next stylesheet found",
);
for (const path of new Set(paths)) {
  const assetResponse = await fetch(`${origin}${path}`, {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(assetResponse.status, 200, path);
  assert((await assetResponse.arrayBuffer()).byteLength > 0, path);
}

if (expectedActionId) {
  const actionResponse = await fetch(`${origin}/dashboard`, {
    method: "POST",
    redirect: "manual",
    headers: {
      Host: "zhe.to",
      Origin: "https://zhe.to",
      "X-Forwarded-Host": "zhe.to",
      "X-Forwarded-Proto": "https",
      "Next-Action": expectedActionId,
      Accept: "text/x-component",
      "Content-Type": "text/plain;charset=UTF-8",
    },
    body: "[]",
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(actionResponse.status, 307);
  assert(
    ["/?callbackUrl=%2Fdashboard", "https://zhe.to/?callbackUrl=%2Fdashboard"].includes(
      actionResponse.headers.get("location") ?? "",
    ),
    `Unexpected Server Action redirect location: ${actionResponse.headers.get("location")}`,
  );
}

console.log(
  `Container acceptance passed: app ${expectedVersion}, isolated read-only health/auth/assets/actions`,
);
