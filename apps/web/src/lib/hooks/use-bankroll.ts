"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

// ---------------------------------------------------------------------------
// Types — matches backend BankrollConfig / DashboardResponse
// ---------------------------------------------------------------------------

export interface BankrollConfig {
  id: string;
  initial_amount: number;
  created_at: string;
  updated_at: string;
}

export interface MonthlyData {
  month: string;
  profit: number;
}

export interface DashboardData {
  total_balance: number;
  total_profit: number;
  total_bets: number;
  resolved_bets: number;
  win_rate: number;
  best_win: number | null;
  worst_loss: number | null;
  monthly_data: MonthlyData[];
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/**
 * GET /bankroll/dashboard — fetch dashboard KPIs and monthly data.
 */
export function useDashboard() {
  return useQuery<DashboardData>({
    queryKey: ["dashboard"],
    queryFn: () => api.get<DashboardData>("/bankroll/dashboard"),
    staleTime: 30_000,
    retry: (failureCount, error: any) => {
      // Don't retry on 404 (bankroll not configured)
      if (error?.statusCode === 404) return false;
      return failureCount < 3;
    },
  });
}

/**
 * POST /bankroll/config — set or update initial bankroll amount.
 */
export function useUpsertBankrollConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: { initial_amount: number }) =>
      api.post<BankrollConfig>("/bankroll/config", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["bankroll-config"] });
    },
  });
}
