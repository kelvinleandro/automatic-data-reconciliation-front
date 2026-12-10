"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Play } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useImports } from "@/features/imports/hooks";
import { useReconciliationConfigs } from "@/features/reconciliation-configs/api";
import { useTriggerReconciliationRun } from "@/features/reconciliation/hooks";
import {
  toTriggerRunDto,
  triggerRunSchema,
  type TriggerRunFormInput,
  type TriggerRunFormValues,
} from "@/features/reconciliation/schemas";
import type { ReconciliationRunResponse } from "@/types/api";

interface TriggerRunDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (run: ReconciliationRunResponse) => void;
}

const INPUT_CLASS =
  "flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

export function TriggerRunDialog({
  open,
  onClose,
  onCreated,
}: TriggerRunDialogProps) {
  const [submitError, setSubmitError] = useState<unknown>(null);
  const triggerMutation = useTriggerReconciliationRun();

  const { data: configs = [] } = useReconciliationConfigs();
  const { data: bankImports } = useImports({
    sourceType: "BANK_STATEMENT",
    status: "NORMALIZED",
    limit: 50,
  });
  const { data: financialImports } = useImports({
    sourceType: "FINANCIAL_REPORT",
    status: "NORMALIZED",
    limit: 50,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TriggerRunFormInput, unknown, TriggerRunFormValues>({
    resolver: zodResolver(triggerRunSchema),
    defaultValues: {
      periodStart: "",
      periodEnd: "",
      configId: "",
      bankImportJobId: "",
      financialImportJobId: "",
    },
  });

  function handleClose() {
    setSubmitError(null);
    reset();
    onClose();
  }

  async function onSubmit(values: TriggerRunFormValues) {
    setSubmitError(null);
    try {
      const run = await triggerMutation.mutateAsync(toTriggerRunDto(values));
      reset();
      onCreated(run);
    } catch (err) {
      setSubmitError(err);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Run Reconciliation"
      description="Compare unmatched bank statement and financial report transactions within a date range."
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {submitError ? <ErrorBanner error={submitError} /> : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="run-periodStart" className="text-sm font-medium">
              Period Start *
            </label>
            <input
              id="run-periodStart"
              type="date"
              aria-invalid={!!errors.periodStart}
              className={INPUT_CLASS}
              {...register("periodStart")}
            />
            {errors.periodStart && (
              <p className="text-xs text-destructive">
                {errors.periodStart.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="run-periodEnd" className="text-sm font-medium">
              Period End *
            </label>
            <input
              id="run-periodEnd"
              type="date"
              aria-invalid={!!errors.periodEnd}
              className={INPUT_CLASS}
              {...register("periodEnd")}
            />
            {errors.periodEnd && (
              <p className="text-xs text-destructive">
                {errors.periodEnd.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="run-configId" className="text-sm font-medium">
            Reconciliation Configuration (optional)
          </label>
          <select
            id="run-configId"
            className={INPUT_CLASS}
            {...register("configId")}
          >
            <option value="">Default (Active Configuration)</option>
            {configs.map((cfg) => (
              <option key={cfg.id} value={cfg.id}>
                {cfg.name}
                {cfg.isActive ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="run-bankImportJobId" className="text-sm font-medium">
            Bank Statement Import (optional)
          </label>
          <select
            id="run-bankImportJobId"
            className={INPUT_CLASS}
            {...register("bankImportJobId")}
          >
            <option value="">All Normalized Bank Imports</option>
            {(bankImports?.items ?? []).map((job) => (
              <option key={job.id} value={job.id}>
                {job.fileName} ({job.processedRows} rows)
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="run-financialImportJobId"
            className="text-sm font-medium"
          >
            Financial Report Import (optional)
          </label>
          <select
            id="run-financialImportJobId"
            className={INPUT_CLASS}
            {...register("financialImportJobId")}
          >
            <option value="">All Normalized Financial Imports</option>
            {(financialImports?.items ?? []).map((job) => (
              <option key={job.id} value={job.id}>
                {job.fileName} ({job.processedRows} rows)
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Enqueuing...
              </>
            ) : (
              <>
                <Play className="size-4" />
                Start Run
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
