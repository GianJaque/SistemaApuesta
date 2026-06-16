"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

// ---------------------------------------------------------------------------
// Types — matches backend BetResponse / PaginatedBetsResponse
// ---------------------------------------------------------------------------

export type BetStatus = "PENDING" | "WON" | "LOST";

export interface BetResponse {
  id: string;
  amount: number;
  odds: number;
  status: BetStatus;
  net_result: number;
  description: string | null;
  category_id: string;
  created_at: string;
}

export interface PaginatedBetsResponse {
  data: BetResponse[];
  total_count: number;
  page: number;
  limit: number;
}

export interface CategoryResponse {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------

export interface BetFilters {
  category_id?: string;
  status?: BetStatus;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

// ---------------------------------------------------------------------------
// Query-string builder
// ---------------------------------------------------------------------------

function buildQueryString(filters: BetFilters): string {
  const params = new URLSearchParams();
  if (filters.category_id) params.set("category_id", filters.category_id);
  if (filters.status) params.set("status", filters.status);
  if (filters.date_from) params.set("date_from", filters.date_from);
  if (filters.date_to) params.set("date_to", filters.date_to);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/**
 * GET /bets — paginated, filterable list of the user's bets.
 */
export function useBets(filters: BetFilters = {}) {
  return useQuery<PaginatedBetsResponse>({
    queryKey: ["bets", filters],
    queryFn: () => api.get<PaginatedBetsResponse>(`/bets${buildQueryString(filters)}`),
    staleTime: 30_000,
  });
}

/**
 * POST /bets — create a new bet. Invalidates the "bets" query on success.
 */
export function useCreateBet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      amount: number;
      odds: number;
      category_id: string;
      description?: string;
    }) => api.post<BetResponse>("/bets", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

/**
 * PATCH /bets/:id/status — transition a pending bet to WON or LOST.
 */
export function useUpdateBetStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "WON" | "LOST";
    }) => api.patch<BetResponse>(`/bets/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

/**
 * DELETE /bets/:id — delete a pending bet.
 */
export function useDeleteBet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/bets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

/**
 * GET /categories — list user categories (used by bet form dropdown).
 */
export function useCategories() {
  return useQuery<CategoryResponse[]>({
    queryKey: ["categories"],
    queryFn: () => api.get<CategoryResponse[]>("/categories"),
    staleTime: 60_000,
  });
}
