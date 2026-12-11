import { z } from "zod";
import { DIVERGENCE_STATUSES, type DivergenceStatus } from "@/types/api";

export const justificationSchema = z
  .string()
  .trim()
  .min(3, "Justification must be at least 3 characters")
  .max(2000, "Justification must be at most 2000 characters");

export function requiresStatusJustification(
  currentStatus: DivergenceStatus,
  nextStatus: DivergenceStatus,
): boolean {
  const isClosing = nextStatus === "RESOLVED" || nextStatus === "IGNORED";
  const isReopening =
    (currentStatus === "RESOLVED" || currentStatus === "IGNORED") &&
    (nextStatus === "OPEN" || nextStatus === "IN_REVIEW");
  return isClosing || isReopening;
}

export const statusFormSchema = z.object({
  status: z.enum(DIVERGENCE_STATUSES),
  justification: z.string().trim().max(2000).optional(),
});

export const manualMatchSchema = z
  .object({
    runId: z.string().trim().min(1, "Reconciliation Run ID is required"),
    bankTransactionIds: z
      .array(z.string())
      .min(1, "Select at least one bank statement transaction"),
    financialTransactionIds: z
      .array(z.string())
      .min(1, "Select at least one financial report transaction"),
    justification: justificationSchema,
  })
  .refine(
    (data) =>
      !(
        data.bankTransactionIds.length > 1 &&
        data.financialTransactionIds.length > 1
      ),
    {
      message:
        "Many-to-many (M:N) matching is not allowed. At least one side must have exactly 1 transaction.",
      path: ["bankTransactionIds"],
    },
  );

export type ManualMatchFormValues = z.infer<typeof manualMatchSchema>;
