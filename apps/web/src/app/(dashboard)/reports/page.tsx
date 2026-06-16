"use client";

import { useState } from "react";
import { useReport } from "@/lib/hooks/use-reports";
import { useCategories } from "@/lib/hooks/use-bets";
import { ReportFiltersBar } from "@/components/reports/report-filters";
import { ExportButtons } from "@/components/reports/export-buttons";
import { BetStatusBadge } from "@/components/bets/bet-status-badge";
import type { ReportFilters } from "@/lib/hooks/use-reports";

// ---------------------------------------------------------------------------
// Currency formatter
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

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function ReportSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {/* Summary skeleton */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-lg border border-border bg-muted"
          />
        ))}
      </div>
      {/* Table skeleton */}
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-12 rounded-md border border-border bg-muted"
          />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-16">
      <p className="text-sm text-muted-foreground">{message}</p>
      <button
        onClick={onRetry}
        className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Retry
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function ReportsPage() {
  const [filters, setFilters] = useState<ReportFilters>({});

  const { data, isLoading, error, refetch } = useReport(filters);
  const { data: categories } = useCategories();

  // Category name lookup
  const categoryMap = new Map(
    (categories || []).map((c) => [c.id, c.name]),
  );
  function categoryName(id: string): string {
    return categoryMap.get(id) || id;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Reports</h1>
        <ExportButtons filters={filters} />
      </div>

      {/* Filters */}
      <ReportFiltersBar
        filters={filters}
        onApply={setFilters}
        onClear={() => setFilters({})}
      />

      {/* Content */}
      {isLoading && <ReportSkeleton />}

      {error && (
        <ErrorState
          message={
            error instanceof Error ? error.message : "Failed to load report"
          }
          onRetry={() => refetch()}
        />
      )}

      {data && (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <SummaryCard
              label="Total Bets"
              value={String(data.summary.total_bets)}
            />
            <SummaryCard
              label="Resolved"
              value={String(data.summary.resolved_bets)}
            />
            <SummaryCard
              label="Total Profit"
              value={formatCurrency(data.summary.total_profit)}
              color={
                data.summary.total_profit > 0
                  ? "text-green-600"
                  : data.summary.total_profit < 0
                    ? "text-red-600"
                    : "text-foreground"
              }
            />
            <SummaryCard
              label="Win Rate"
              value={`${(data.summary.win_rate * 100).toFixed(1)}%`}
            />
            <SummaryCard
              label="Avg Odds"
              value={data.summary.average_odds.toFixed(2)}
            />
            <SummaryCard
              label="Avg Amount"
              value={formatCurrency(data.summary.average_amount)}
            />
          </div>

          {/* Results table */}
          {data.data.length === 0 ? (
            <div className="rounded-lg border border-border bg-card py-12 text-center">
              <p className="text-sm text-muted-foreground">
                No bets found matching your filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 font-medium text-muted-foreground">
                      Date
                    </th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">
                      Category
                    </th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">
                      Description
                    </th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">
                      Amount
                    </th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">
                      Odds
                    </th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">
                      Net Result
                    </th>
                    <th className="px-4 py-3 font-medium text-muted-foreground">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.data.map((bet) => (
                    <tr key={bet.id} className="bg-card">
                      <td className="px-4 py-3 text-foreground">
                        {formatDate(bet.created_at)}
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {categoryName(bet.category_id)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {bet.description || "—"}
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {formatCurrency(bet.amount)}
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {bet.odds}
                      </td>
                      <td
                        className={`px-4 py-3 font-medium ${
                          bet.net_result > 0
                            ? "text-green-600"
                            : bet.net_result < 0
                              ? "text-red-600"
                              : "text-foreground"
                        }`}
                      >
                        {bet.net_result === 0
                          ? "—"
                          : formatCurrency(bet.net_result)}
                      </td>
                      <td className="px-4 py-3">
                        <BetStatusBadge status={bet.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Summary card
// ---------------------------------------------------------------------------

function SummaryCard({
  label,
  value,
  color = "text-foreground",
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${color}`}>{value}</p>
    </div>
  );
}
