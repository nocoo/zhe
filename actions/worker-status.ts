"use server";

import { getSession } from "@/lib/auth-context";
import { kvGetStatus } from "@/lib/kv/client";
import type { WorkerHealthStatus } from "@/models/overview";

interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Get live KV cache status for the overview dashboard via Worker /api/kv-status.
 */
export async function getWorkerHealth(): Promise<ActionResult<WorkerHealthStatus>> {
  try {
    const session = await getSession();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "Unauthorized" };
    }

    const { kvKeyCount } = await kvGetStatus();
    return { success: true, data: { mode: "edge", kvKeyCount } };
  } catch (error) {
    console.error("Failed to get KV cache status:", error);
    return { success: false, error: "Failed to get KV cache status" };
  }
}
