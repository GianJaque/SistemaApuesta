// Auth types
export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterResponse {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: "Bearer";
}

export interface RefreshResponse {
  access_token: string;
}

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

// Bankroll types
export interface BankrollConfig {
  id: string;
  initial_amount: number;
  user_id: string;
  created_at: string;
}

export interface DashboardResponse {
  total_balance: number;
  total_profit: number;
  total_bets: number;
  resolved_bets: number;
  win_rate: number;
  best_win: number | null;
  worst_loss: number | null;
  monthly_data: Array<{ month: string; profit: number }>;
}

// Category types
export interface Category {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  created_at: string;
}

export interface CreateCategoryRequest {
  name: string;
  icon?: string;
  color?: string;
}

// Bet types
export type BetStatus = "PENDING" | "WON" | "LOST";

export interface Bet {
  id: string;
  amount: number;
  odds: number;
  status: BetStatus;
  net_result: number;
  description: string | null;
  category_id: string;
  created_at: string;
}

export interface CreateBetRequest {
  amount: number;
  odds: number;
  category_id: string;
  description?: string;
}

export interface UpdateBetStatusRequest {
  status: BetStatus;
}

export interface PaginatedBetsResponse {
  data: Bet[];
  total_count: number;
  page: number;
  limit: number;
}

// Report types
export interface ReportSummary {
  total_bets: number;
  resolved_bets: number;
  total_profit: number;
  win_rate: number;
  average_odds: number;
  average_amount: number;
}

export interface ReportResponse {
  data: Bet[];
  summary: ReportSummary;
}

// Error types
export interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  error: string;
}
