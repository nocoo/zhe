"use client";

import { SectionRule } from "@nocoo/basalt/components/section-rule";
import { Database, Globe } from "@nocoo/basalt/icons";
import type { WorkerHealthStatus } from "@/models/overview";
import { StatCard, StatSkeleton } from "./charts";

export function KVCacheSection({
  health,
  loading: isLoading,
}: {
  health: WorkerHealthStatus | null;
  loading: boolean;
}) {
  if (isLoading) {
    return (
      <SectionRule title="KV 缓存" data-testid="section-kv">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
          <StatSkeleton />
          <StatSkeleton />
        </div>
      </SectionRule>
    );
  }

  if (!health) {
    return (
      <SectionRule title="KV 缓存" data-testid="section-kv">
        <div className="flex h-32 items-center justify-center text-sm text-basalt-muted-foreground">
          无法加载 KV 缓存状态
        </div>
      </SectionRule>
    );
  }

  return (
    <SectionRule title="KV 缓存" data-testid="section-kv">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
        <StatCard label="运行模式" value="纯边缘直连" icon={Globe} index={0} />
        <StatCard
          label="KV 键数"
          value={health.kvKeyCount !== null ? String(health.kvKeyCount) : "—"}
          icon={Database}
          index={1}
        />
      </div>
    </SectionRule>
  );
}
