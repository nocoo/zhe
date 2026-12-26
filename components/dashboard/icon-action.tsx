"use client";

import { Button, type ButtonProps } from "@nocoo/basalt/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@nocoo/basalt/components/tooltip";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export type IconActionDensity = "card" | "toolbar";

const DENSITY_CLASS: Record<IconActionDensity, string> = {
  card: "size-8 [@media(pointer:coarse)]:size-11",
  toolbar: "size-7 [@media(pointer:coarse)]:size-11",
};

export const IconAction = forwardRef<
  HTMLButtonElement,
  ButtonProps & { label: string; shortcut?: string; density?: IconActionDensity }
>(function IconAction(
  { label, shortcut, className, density = "card", variant, children, ...props },
  ref,
) {
  const resolvedVariant = variant ?? (density === "toolbar" ? "ghost" : "outline");
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            ref={ref}
            variant={resolvedVariant}
            size="sm"
            {...props}
            aria-label={label}
            className={cn(DENSITY_CLASS[density], "shrink-0 p-0 [&_svg]:stroke-[1.5]", className)}
          >
            {children}
          </Button>
        </TooltipTrigger>
        {/* Closed tooltip layers must not intercept Escape in a newly opened dialog. */}
        <TooltipContent className="data-[state=closed]:animate-none">
          {label}
          {shortcut && <kbd className="ml-2 text-xs">{shortcut}</kbd>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});
