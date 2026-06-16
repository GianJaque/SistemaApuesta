"use client";

import { useState } from "react";
import { useCategories } from "@/lib/hooks/use-bets";
import type { ReportFilters } from "@/lib/hooks/use-reports";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ReportFiltersBarProps {
  filters: ReportFilters;
  onApply: (filters: ReportFilters) => void;
  onClear: () => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ReportFiltersBar({
  filters,
  onApply,
  onClear,
}: ReportFiltersBarProps) {
  const { data: categories } = useCategories();

  const [month, setMonth] = useState(filters.month || "");
  const [categoryId, setCategoryId] = useState(filters.category_id || "");
  const [status, setStatus] = useState(filters.status || "");
  const [dateFrom, setDateFrom] = useState(filters.date_from || "");
  const [dateTo, setDateTo] = useState(filters.date_to || "");

  function handleApply() {
    onApply({
      month: month || undefined,
      category_id: categoryId || undefined,
      status: (status as ReportFilters["status"]) || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    });
  }

  function handleClear() {
    setMonth("");
    setCategoryId("");
    setStatus("");
    setDateFrom("");
    setDateTo("");
    onClear();
  }

  const hasFilters = month || categoryId || status || dateFrom || dateTo;

  return (
    <div className="flex flex-wrap items-end gap-4">
      {/* Month picker */}
      <div>
        <label
          htmlFor="report-month"
          className="block text-sm font-medium text-foreground"
        >
          Month
        </label>
        <input
          id="report-month"
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="mt-1 block rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Category select */}
      <div>
        <label
          htmlFor="report-category"
          className="block text-sm font-medium text-foreground"
        >
          Category
        </label>
        <select
          id="report-category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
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

      {/* Status select */}
      <div>
        <label
          htmlFor="report-status"
          className="block text-sm font-medium text-foreground"
        >
          Status
        </label>
        <select
          id="report-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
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
          htmlFor="report-date-from"
          className="block text-sm font-medium text-foreground"
        >
          From
        </label>
        <input
          id="report-date-from"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="mt-1 block rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Date to */}
      <div>
        <label
          htmlFor="report-date-to"
          className="block text-sm font-medium text-foreground"
        >
          To
        </label>
        <input
          id="report-date-to"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="mt-1 block rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Apply button */}
      <button
        onClick={handleApply}
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Apply filters
      </button>

      {/* Clear button */}
      {hasFilters && (
        <button
          onClick={handleClear}
          className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
