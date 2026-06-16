"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useUpsertBankrollConfig } from "@/lib/hooks/use-bankroll";
import { ApiClientError } from "@/lib/api";

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

const bankrollSchema = z.object({
  initial_amount: z
    .number({ required_error: "Initial amount is required" })
    .positive("Initial amount must be greater than 0")
    .min(1, "Initial amount must be at least $1"),
});

type BankrollFormData = z.infer<typeof bankrollSchema>;

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function BankrollConfigPage() {
  const router = useRouter();
  const upsertConfig = useUpsertBankrollConfig();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BankrollFormData>({
    resolver: zodResolver(bankrollSchema),
    defaultValues: {
      initial_amount: undefined,
    },
  });

  async function onSubmit(data: BankrollFormData) {
    setServerError(null);
    try {
      await upsertConfig.mutateAsync({ initial_amount: data.initial_amount });
      router.push("/");
    } catch (error) {
      if (error instanceof ApiClientError) {
        setServerError(error.message);
      } else {
        setServerError("Failed to save bankroll configuration");
      }
    }
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Setup Bankroll
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter your initial bankroll amount to get started
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {serverError && (
            <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">
              {serverError}
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="initial_amount"
              className="text-sm font-medium leading-none text-foreground"
            >
              Initial Bankroll Amount ($)
            </label>
            <input
              id="initial_amount"
              type="number"
              step="0.01"
              min="1"
              placeholder="1000.00"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              {...register("initial_amount", { valueAsNumber: true })}
            />
            {errors.initial_amount && (
              <p className="text-sm text-destructive">
                {errors.initial_amount.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : "Save Bankroll"}
          </button>
        </form>
      </div>
    </div>
  );
}
