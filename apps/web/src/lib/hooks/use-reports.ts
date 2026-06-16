"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { BetResponse } from "./use-bets";

// ---------------------------------------------------------------------------
// Types — matches backend ReportResponse / ReportSummary
// ---------------------------------------------------------------------------

export interface ReportFilters {
  month?: string;
  category_id?: string;
  status?: "PENDING" | "WON" | "LOST";
  date_from?: string;
  date_to?: string;
}

export interface ReportSummary {
  total_bets: number;
  resolved_bets: number;
  total_profit: number;
  win_rate: number;
  average_odds: number;
  average_amount: number;
}

export interface ReportResponse {
  data: BetResponse[];
  summary: ReportSummary;
}

// ---------------------------------------------------------------------------
// Query-string builder
// ---------------------------------------------------------------------------

function buildReportQueryString(filters: ReportFilters): string {
  const params = new URLSearchParams();
  if (filters.month) params.set("month", filters.month);
  if (filters.category_id) params.set("category_id", filters.category_id);
  if (filters.status) params.set("status", filters.status);
  if (filters.date_from) params.set("date_from", filters.date_from);
  if (filters.date_to) params.set("date_to", filters.date_to);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * GET /reports — filtered report with summary stats.
 */
export function useReport(filters: ReportFilters = {}) {
  return useQuery<ReportResponse>({
    queryKey: ["reports", filters],
    queryFn: () =>
      api.get<ReportResponse>(`/reports${buildReportQueryString(filters)}`),
    staleTime: 30_000,
  });
}
