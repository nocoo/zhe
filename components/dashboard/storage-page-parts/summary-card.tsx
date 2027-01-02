"use client";

import { LayerCard } from "@nocoo/basalt";
import { cn } from "@/lib/utils";

interface SummaryCardProps {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  variant?: "default" | "warning" | "success";
  index?: number;
}

export function SummaryCard({
  label,
  value,
  sub,
  icon: Icon,
  variant = "default",
  index = 0,
}: SummaryCardProps) {
  return (
    <LayerCard
      className="min-w-0 animate-fade-up"
      style={{ animationDelay: `calc(var(--motion-stagger) * ${index})` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-basalt-muted-foreground">{label}</span>
        <Icon
          className={cn(
            "h-4 w-4",
            variant === "warning"
              ? "text-basalt-warning"
              : variant === "success"
                ? "text-basalt-success"
                : "text-basalt-muted-foreground",
          )}
          strokeWidth={1.5}
        />
      </div>
      <p className="mt-2 text-xl font-semibold font-display tabular-nums tracking-tight">{value}</p>
      {sub && (
        <p
          className={cn(
            "mt-1 text-xs",
            variant === "warning"
              ? "text-basalt-warning"
              : variant === "success"
                ? "text-basalt-success"
                : "text-basalt-muted-foreground",
          )}
        >
          {sub}
        </p>
      )}
    </LayerCard>
  );
}
