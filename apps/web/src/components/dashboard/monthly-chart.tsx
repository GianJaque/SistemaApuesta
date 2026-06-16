"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { MonthlyData } from "@/lib/hooks/use-dashboard";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MonthlyChartProps {
  monthlyData: MonthlyData[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function barColor(value: number): string {
  return value >= 0 ? "#22c55e" : "#ef4444";
}

// ---------------------------------------------------------------------------
// Custom Tooltip
// ---------------------------------------------------------------------------

interface TooltipPayloadItem {
  value: number;
  payload: MonthlyData;
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;

  const { month, profit } = payload[0].payload;

  return (
    <div className="rounded-md border border-border bg-card p-3 shadow-md">
      <p className="text-sm font-medium text-card-foreground">{month}</p>
      <p
        className={`text-sm font-semibold ${
          profit >= 0 ? "text-green-600" : "text-red-600"
        }`}
      >
        {profit >= 0 ? "+" : ""}
        {profit.toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
        })}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MonthlyChart({ monthlyData }: MonthlyChartProps) {
  if (!monthlyData.length) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-card-foreground">
          Monthly Profit
        </h3>
        <p className="py-12 text-center text-sm text-muted-foreground">
          No monthly data available yet.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-semibold text-card-foreground">
        Monthly Profit
      </h3>
      <ResponsiveContainer width="100%" height={350}>
        <BarChart data={monthlyData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
            tickFormatter={(v: number) =>
              v >= 0 ? `$${v}` : `-$${Math.abs(v)}`
            }
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "hsl(var(--muted))" }} />
          <Bar dataKey="profit" radius={[4, 4, 0, 0]}>
            {monthlyData.map((entry, index) => (
              <Cell key={index} fill={barColor(entry.profit)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
