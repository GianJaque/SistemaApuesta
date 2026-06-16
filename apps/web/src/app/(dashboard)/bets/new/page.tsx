"use client";

import { useCategories } from "@/lib/hooks/use-bets";
import { BetForm } from "@/components/bets/bet-form";

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function FormSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i}>
          <div className="h-4 w-24 rounded bg-muted" />
          <div className="mt-2 h-10 w-full rounded-md border border-border bg-muted" />
        </div>
      ))}
      <div className="flex gap-3">
        <div className="h-10 w-28 rounded-md bg-muted" />
        <div className="h-10 w-20 rounded-md border border-border bg-muted" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-16">
      <p className="text-sm text-muted-foreground">{message}</p>
      <p className="mt-2 text-xs text-muted-foreground">
        Please try refreshing the page.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function NewBetPage() {
  const { data: categories, isLoading, error } = useCategories();

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold text-foreground">New Bet</h1>

      {isLoading && <FormSkeleton />}

      {error && (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Failed to load categories"
          }
        />
      )}

      {categories && <BetForm categories={categories} />}
    </div>
  );
}
