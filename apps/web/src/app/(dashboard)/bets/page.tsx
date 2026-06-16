"use client";

import { useState } from "react";
import Link from "next/link";
import { useBets, useCategories } from "@/lib/hooks/use-bets";
import { BetTable } from "@/components/bets/bet-table";
import type { BetFilters, BetStatus } from "@/lib/hooks/use-bets";

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function BetsSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {/* Filter bar skeleton */}
      <div className="flex flex-wrap gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-10 w-40 rounded-md border border-border bg-muted"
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

const PAGE_LIMIT = 20;

export default function BetsPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<BetFilters>({});

  const { data, isLoading, error, refetch } = useBets({
    ...filters,
    page,
    limit: PAGE_LIMIT,
  });

  const { data: categories } = useCategories();

  // -----------------------------------------------------------------------
  // Filter change helpers
  // -----------------------------------------------------------------------

  function updateFilter(key: keyof BetFilters, value: string | undefined) {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
  }

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Bets</h1>
        <Link
          href="/bets/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          + New Bet
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-4">
        {/* Category filter */}
        <div>
          <label
            htmlFor="filter-category"
            className="block text-sm font-medium text-foreground"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category_id || ""}
            onChange={(e) => updateFilter("category_id", e.target.value)}
            className="mt-1 block rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="">All categories</option>
            {categories?.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status filter */}
        <div>
          <label
            htmlFor="filter-status"
            className="block text-sm font-medium text-foreground"
          >
            Status
          </label>
          <select
            id="filter-status"
            value={filters.status || ""}
            onChange={(e) =>
              updateFilter("status", e.target.value as BetStatus | undefined)
            }
            className="mt-1 block rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="WON">Won</option>
            <option value="LOST">Lost</option>
          </select>
        </div>

        {/* Date from */}
        <div>
          <label
            htmlFor="filter-date-from"
            className="block text-sm font-medium text-foreground"
          >
            From
          </label>
          <input
            id="filter-date-from"
            type="date"
            value={filters.date_from || ""}
            onChange={(e) => updateFilter("date_from", e.target.value)}
            className="mt-1 block rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        {/* Date to */}
        <div>
          <label
            htmlFor="filter-date-to"
            className="block text-sm font-medium text-foreground"
          >
            To
          </label>
          <input
            id="filter-date-to"
            type="date"
            value={filters.date_to || ""}
            onChange={(e) => updateFilter("date_to", e.target.value)}
            className="mt-1 block rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        {/* Clear filters */}
        {(filters.category_id || filters.status || filters.date_from || filters.date_to) && (
          <button
            onClick={() => {
              setFilters({});
              setPage(1);
            }}
            className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Content */}
      {isLoading && <BetsSkeleton />}

      {error && (
        <ErrorState
          message={
            error instanceof Error ? error.message : "Failed to load bets"
          }
          onRetry={() => refetch()}
        />
      )}

      {data && (
        <BetTable
          bets={data.data}
          totalCount={data.total_count}
          page={data.page}
          limit={PAGE_LIMIT}
          onPageChange={setPage}
          categories={categories}
        />
      )}
    </div>
  );
}
