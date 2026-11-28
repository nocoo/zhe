import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { kvGetStatus } from "@/lib/kv/client";
import type { WorkerHealthStatus } from "@/models/overview";

/**
 * GET /api/worker-status
 *
 * Returns live KV cache status from the Worker binding proxy.
 * Auth-protected (dashboard only).
 */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { kvKeyCount } = await kvGetStatus();
  const health: WorkerHealthStatus = { mode: "edge", kvKeyCount };

  return NextResponse.json(health);
}
