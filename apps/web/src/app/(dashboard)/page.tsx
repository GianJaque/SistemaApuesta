"use client";

import { useRouter } from "next/navigation";
import { useDashboard } from "@/lib/hooks/use-bankroll";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { MonthlyChart } from "@/components/dashboard/monthly-chart";

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* KPI cards skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-lg border border-border bg-muted"
          />
        ))}
      </div>
      {/* Chart skeleton */}
      <div className="h-96 rounded-lg border border-border bg-muted" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bankroll not configured state
// ---------------------------------------------------------------------------

function BankrollNotConfigured({ onSetup }: { onSetup: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-16">
      <div className="text-4xl mb-4">💰</div>
      <h2 className="text-lg font-semibold text-foreground">
        Bankroll Not Configured
      </h2>
      <p className="mt-2 text-sm text-muted-foreground text-center max-w-md">
        Set up your initial bankroll amount to start tracking your bets and
        viewing performance metrics.
      </p>
      <button
        onClick={onSetup}
        className="mt-6 rounded-md bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Setup Bankroll
      </button>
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

export default function DashboardPage() {
  const router = useRouter();
  const { data, isLoading, error, refetch } = useDashboard();

  // Check if error is 404 (bankroll not configured)
  const isBankrollNotConfigured =
    error && "statusCode" in error && (error as any).statusCode === 404;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>

      {isLoading && <DashboardSkeleton />}

      {isBankrollNotConfigured && (
        <BankrollNotConfigured onSetup={() => router.push("/bankroll/config")} />
      )}

      {error && !isBankrollNotConfigured && (
        <ErrorState
          message={
            error instanceof Error ? error.message : "Failed to load dashboard"
          }
          onRetry={() => refetch()}
        />
      )}

      {data && (
        <>
          <KpiCards data={data} />
          <MonthlyChart monthlyData={data.monthly_data} />
        </>
      )}
    </div>
  );
}
