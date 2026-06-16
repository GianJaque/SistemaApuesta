"use client";

import type { DashboardData } from "@/lib/hooks/use-dashboard";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface KpiCardsProps {
  data: DashboardData;
}

// ---------------------------------------------------------------------------
// KPI Card
// ---------------------------------------------------------------------------

interface KpiItem {
  label: string;
  value: string;
  colorClass?: string;
}

function Card({ label, value, colorClass }: KpiItem) {
  return (
    <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${colorClass ?? "text-card-foreground"}`}>
        {value}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function KpiCards({ data }: KpiCardsProps) {
  const profitColor =
    data.total_profit > 0
      ? "text-green-600"
      : data.total_profit < 0
        ? "text-red-600"
        : undefined;

  const items: KpiItem[] = [
    {
      label: "Total Balance",
      value: formatCurrency(data.total_balance),
    },
    {
      label: "Total Profit",
      value: formatCurrency(data.total_profit),
      colorClass: profitColor,
    },
    {
      label: "Win Rate",
      value: formatPercent(data.win_rate),
    },
    {
      label: "Total Bets",
      value: data.total_bets.toLocaleString(),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} {...item} />
      ))}
    </div>
  );
}
