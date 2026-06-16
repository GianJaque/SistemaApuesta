"use client";

import { useState } from "react";
import { BetStatusBadge } from "./bet-status-badge";
import { useUpdateBetStatus, useDeleteBet } from "@/lib/hooks/use-bets";
import type { BetResponse, BetStatus } from "@/lib/hooks/use-bets";
import type { ApiClientError } from "@/lib/api";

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
// Props
// ---------------------------------------------------------------------------

interface BetTableProps {
  bets: BetResponse[];
  totalCount: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  categories?: { id: string; name: string }[];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function BetTable({
  bets,
  totalCount,
  page,
  limit,
  onPageChange,
  categories = [],
}: BetTableProps) {
  const updateStatus = useUpdateBetStatus();
  const deleteBet = useDeleteBet();
  const [actionError, setActionError] = useState<string | null>(null);

  const totalPages = Math.ceil(totalCount / limit);

  // -----------------------------------------------------------------------
  // Category name lookup
  // -----------------------------------------------------------------------

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  function categoryName(id: string): string {
    return categoryMap.get(id) || id;
  }

  // -----------------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------------

  async function handleStatusUpdate(id: string, status: "WON" | "LOST") {
    setActionError(null);
    try {
      await updateStatus.mutateAsync({ id, status });
    } catch (err) {
      const apiErr = err as ApiClientError;
      setActionError(apiErr?.message || "Failed to update status");
    }
  }

  async function handleDelete(id: string) {
    setActionError(null);
    try {
      await deleteBet.mutateAsync(id);
    } catch (err) {
      const apiErr = err as ApiClientError;
      setActionError(apiErr?.message || "Failed to delete bet");
    }
  }

  // -----------------------------------------------------------------------
  // Empty state
  // -----------------------------------------------------------------------

  if (bets.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card py-12 text-center">
        <p className="text-sm text-muted-foreground">No bets found.</p>
      </div>
    );
  }

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <div className="space-y-4">
      {/* Action error */}
      {actionError && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-700 border border-red-200">
          {actionError}
          <button
            onClick={() => setActionError(null)}
            className="ml-2 font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Table */}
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
              <th className="px-4 py-3 font-medium text-muted-foreground">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {bets.map((bet) => (
              <tr key={bet.id} className="bg-card">
                <td className="px-4 py-3 text-foreground">
                  {formatDate(bet.created_at)}
                </td>
                <td className="px-4 py-3 text-foreground">
                  {categoryName(bet.category_id)}
                </td>
                <td className="px-4 py-3 text-foreground">
                  {formatCurrency(bet.amount)}
                </td>
                <td className="px-4 py-3 text-foreground">{bet.odds}</td>
                <td
                  className={`px-4 py-3 font-medium ${
                    bet.net_result > 0
                      ? "text-green-600"
                      : bet.net_result < 0
                        ? "text-red-600"
                        : "text-foreground"
                  }`}
                >
                  {bet.net_result === 0 ? "—" : formatCurrency(bet.net_result)}
                </td>
                <td className="px-4 py-3">
                  <BetStatusBadge status={bet.status} />
                </td>
                <td className="px-4 py-3">
                  {bet.status === "PENDING" && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleStatusUpdate(bet.id, "WON")}
                        disabled={updateStatus.isPending}
                        className="rounded-md bg-green-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        Won
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(bet.id, "LOST")}
                        disabled={updateStatus.isPending}
                        className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Lost
                      </button>
                      <button
                        onClick={() => handleDelete(bet.id)}
                        disabled={deleteBet.isPending}
                        className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages} ({totalCount} bets)
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
