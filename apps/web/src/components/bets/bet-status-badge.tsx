"use client";

import type { BetStatus } from "@/lib/hooks/use-bets";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Status → color mapping
// ---------------------------------------------------------------------------

const statusStyles: Record<BetStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 border-amber-200",
  WON: "bg-green-100 text-green-800 border-green-200",
  LOST: "bg-red-100 text-red-800 border-red-200",
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface BetStatusBadgeProps {
  status: BetStatus;
  className?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function BetStatusBadge({ status, className }: BetStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        statusStyles[status],
        className
      )}
    >
      {status}
    </span>
  );
}
