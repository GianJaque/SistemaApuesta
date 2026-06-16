const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
}

export class ApiClientError extends Error {
  statusCode: number;
  error: string;

  constructor(statusCode: number, message: string, error: string) {
    super(Array.isArray(message) ? message.join(", ") : message);
    this.statusCode = statusCode;
    this.error = error;
    this.name = "ApiClientError";
  }
}

// ---------------------------------------------------------------------------
// Token / user storage helpers
// ---------------------------------------------------------------------------

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

export function setAccessToken(token: string): void {
  localStorage.setItem("access_token", token);
}

export function removeAccessToken(): void {
  localStorage.removeItem("access_token");
}

export interface StoredUser {
  id: string;
  email: string;
  name: string;
}

export function getStoredUser(): StoredUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredUser(user: StoredUser): void {
  localStorage.setItem("user", JSON.stringify(user));
}

export function removeStoredUser(): void {
  localStorage.removeItem("user");
}

// ---------------------------------------------------------------------------
// JWT payload decoder (no verification — server handles that)
// ---------------------------------------------------------------------------

export function decodeJwtPayload(
  token: string
): { sub?: string; email?: string } | null {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Refresh queue — handles concurrent 401s while a refresh is in-flight
// ---------------------------------------------------------------------------

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error || !token) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
}

// ---------------------------------------------------------------------------
// Core request function
// ---------------------------------------------------------------------------

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAccessToken();

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: "include",
  });

  // If 401 and we have a token, attempt refresh (skip for /auth/refresh itself)
  if (response.status === 401 && token && endpoint !== "/auth/refresh") {
    if (isRefreshing) {
      // Queue this request while refresh is in progress
      return new Promise<T>((resolve, reject) => {
        failedQueue.push({ resolve: resolve as (t: string) => void, reject });
      }).then((newToken) => {
        const retryHeaders: HeadersInit = {
          "Content-Type": "application/json",
          ...options.headers,
          Authorization: `Bearer ${newToken}`,
        };
        return fetch(`${API_URL}${endpoint}`, {
          ...options,
          headers: retryHeaders,
          credentials: "include",
        }).then((res) => {
          if (!res.ok) {
            return res.json().then((err: ApiError) => {
              const msg = Array.isArray(err.message)
                ? err.message.join(", ")
                : err.message;
              throw new ApiClientError(
                res.status,
                msg || `HTTP error ${res.status}`,
                err.error || "Error"
              );
            });
          }
          return res.json();
        });
      });
    }

    isRefreshing = true;

    try {
      const refreshResponse = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      if (!refreshResponse.ok) {
        // Refresh failed — clear tokens
        removeAccessToken();
        removeStoredUser();
        processQueue(new Error("Refresh failed"), null);
        throw new ApiClientError(401, "Session expired", "Unauthorized");
      }

      const { access_token: newToken } = await refreshResponse.json();
      setAccessToken(newToken);
      processQueue(null, newToken);

      // Retry original request with new token
      const retryHeaders: HeadersInit = {
        "Content-Type": "application/json",
        ...options.headers,
        Authorization: `Bearer ${newToken}`,
      };
      const retryResponse = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: retryHeaders,
        credentials: "include",
      });

      if (!retryResponse.ok) {
        const error = await retryResponse.json().catch(() => ({
          message: `HTTP error ${retryResponse.status}`,
          error: "Error",
        }));
        const msg = Array.isArray(error.message)
          ? error.message.join(", ")
          : error.message;
        throw new ApiClientError(
          retryResponse.status,
          msg || `HTTP error ${retryResponse.status}`,
          error.error || "Error"
        );
      }

      return retryResponse.json();
    } catch (error) {
      if (error instanceof ApiClientError) throw error;
      processQueue(error, null);
      throw error;
    } finally {
      isRefreshing = false;
    }
  }

  // Normal error handling
  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: `HTTP error ${response.status}`,
      error: "Error",
    }));
    const msg = Array.isArray(error.message)
      ? error.message.join(", ")
      : error.message;
    throw new ApiClientError(
      response.status,
      msg || `HTTP error ${response.status}`,
      error.error || "Error"
    );
  }

  return response.json();
}

// ---------------------------------------------------------------------------
// Typed API helpers
// ---------------------------------------------------------------------------

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: "GET" }),

  post: <T>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, {
      method: "POST",
      body: body != null ? JSON.stringify(body) : undefined,
    }),

  put: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, { method: "PUT", body: JSON.stringify(body) }),

  patch: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, { method: "PATCH", body: JSON.stringify(body) }),

  delete: <T>(endpoint: string) => request<T>(endpoint, { method: "DELETE" }),
};
