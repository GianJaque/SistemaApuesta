"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateBet, useCategories } from "@/lib/hooks/use-bets";
import type { ApiClientError } from "@/lib/api";

// ---------------------------------------------------------------------------
// Zod schema — matches backend create-bet.dto.ts
// ---------------------------------------------------------------------------

const betSchema = z.object({
  amount: z
    .number({ required_error: "Amount is required" })
    .positive("Amount must be greater than 0"),
  odds: z
    .number({ required_error: "Odds are required" })
    .min(1.0, "Odds must be at least 1.0"),
  category_id: z.string().min(1, "Category is required"),
  description: z.string().optional(),
});

type BetFormValues = z.infer<typeof betSchema>;

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface BetFormProps {
  categories: { id: string; name: string }[];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function BetForm({ categories }: BetFormProps) {
  const router = useRouter();
  const createBet = useCreateBet();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<BetFormValues>({
    resolver: zodResolver(betSchema),
    defaultValues: {
      amount: undefined,
      odds: undefined,
      category_id: "",
      description: "",
    },
  });

  // -----------------------------------------------------------------------
  // Submit handler
  // -----------------------------------------------------------------------

  async function onSubmit(values: BetFormValues) {
    try {
      await createBet.mutateAsync({
        amount: values.amount,
        odds: values.odds,
        category_id: values.category_id,
        description: values.description || undefined,
      });
      router.push("/bets");
    } catch (err) {
      const apiErr = err as ApiClientError;
      setError("root", {
        message: apiErr?.message || "Failed to create bet. Please try again.",
      });
    }
  }

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Global error */}
      {errors.root && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700 border border-red-200">
          {errors.root.message}
        </div>
      )}

      {/* Category */}
      <div>
        <label
          htmlFor="category_id"
          className="block text-sm font-medium text-foreground"
        >
          Category
        </label>
        <select
          id="category_id"
          {...register("category_id")}
          className="mt-1 block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">Select a category</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        {errors.category_id && (
          <p className="mt-1 text-sm text-red-600">
            {errors.category_id.message}
          </p>
        )}
      </div>

      {/* Amount */}
      <div>
        <label
          htmlFor="amount"
          className="block text-sm font-medium text-foreground"
        >
          Amount ($)
        </label>
        <input
          id="amount"
          type="number"
          step="0.01"
          min="0.01"
          {...register("amount", { valueAsNumber: true })}
          className="mt-1 block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          placeholder="100.00"
        />
        {errors.amount && (
          <p className="mt-1 text-sm text-red-600">
            {errors.amount.message}
          </p>
        )}
      </div>

      {/* Odds */}
      <div>
        <label
          htmlFor="odds"
          className="block text-sm font-medium text-foreground"
        >
          Odds
        </label>
        <input
          id="odds"
          type="number"
          step="0.01"
          min="1.0"
          {...register("odds", { valueAsNumber: true })}
          className="mt-1 block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          placeholder="2.50"
        />
        {errors.odds && (
          <p className="mt-1 text-sm text-red-600">{errors.odds.message}</p>
        )}
      </div>

      {/* Description (optional) */}
      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-foreground"
        >
          Description
          <span className="ml-1 text-muted-foreground font-normal">
            (optional)
          </span>
        </label>
        <textarea
          id="description"
          rows={3}
          {...register("description")}
          className="mt-1 block w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          placeholder="Champions League Final"
        />
        {errors.description && (
          <p className="mt-1 text-sm text-red-600">
            {errors.description.message}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {isSubmitting ? "Creating..." : "Create Bet"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
