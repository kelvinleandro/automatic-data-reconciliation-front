"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  useCreateReconciliationConfig,
  useUpdateReconciliationConfig,
} from "@/features/reconciliation-configs/api";
import {
  DEFAULT_CONFIG_VALUES,
  reconciliationConfigSchema,
  type ReconciliationConfigFormInput,
  type ReconciliationConfigFormValues,
} from "@/features/reconciliation-configs/schemas";
import type { ReconciliationConfigResponse } from "@/types/api";

interface ConfigFormDialogProps {
  open: boolean;
  onClose: () => void;
  editingConfig: ReconciliationConfigResponse | null;
}

const INPUT_CLASS =
  "flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive tabular-nums";

export function ConfigFormDialog({
  open,
  onClose,
  editingConfig,
}: ConfigFormDialogProps) {
  const createMutation = useCreateReconciliationConfig();
  const updateMutation = useUpdateReconciliationConfig();
  const [submitError, setSubmitError] = useState<unknown>(null);

  const isEditing = editingConfig !== null;

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<
    ReconciliationConfigFormInput,
    unknown,
    ReconciliationConfigFormValues
  >({
    resolver: zodResolver(reconciliationConfigSchema),
    defaultValues: DEFAULT_CONFIG_VALUES,
  });

  const isActiveChecked = useWatch({ control, name: "isActive" });
  const enableOneToManyChecked = useWatch({ control, name: "enableOneToMany" });

  function handleClose() {
    setSubmitError(null);
    onClose();
  }

  useEffect(() => {
    if (!open) return;
    if (editingConfig) {
      reset({
        name: editingConfig.name,
        autoMatchThreshold: editingConfig.autoMatchThreshold,
        suggestionThreshold: editingConfig.suggestionThreshold,
        amountTolerancePercent: editingConfig.amountTolerancePercent,
        dateWindowDays: editingConfig.dateWindowDays,
        enableOneToMany: editingConfig.enableOneToMany,
        maxAggregateGroupSize: editingConfig.maxAggregateGroupSize,
        isActive: editingConfig.isActive,
        rulesWeights: { ...editingConfig.rulesWeights },
      });
    } else {
      reset(DEFAULT_CONFIG_VALUES);
    }
  }, [editingConfig, open, reset]);

  async function onSubmit(values: ReconciliationConfigFormValues) {
    setSubmitError(null);
    try {
      if (isEditing && editingConfig) {
        await updateMutation.mutateAsync({ id: editingConfig.id, dto: values });
      } else {
        await createMutation.mutateAsync(values);
      }
      handleClose();
    } catch (err) {
      setSubmitError(err);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        isEditing
          ? "Edit Reconciliation Configuration"
          : "New Reconciliation Configuration"
      }
      description="Configure confidence thresholds, tolerances, and scoring weights for automated matching."
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {submitError ? <ErrorBanner error={submitError} /> : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="cfg-name" className="text-sm font-medium">
              Configuration Name *
            </label>
            <input
              id="cfg-name"
              placeholder="e.g. Tight Tolerance V1"
              aria-invalid={!!errors.name}
              className={INPUT_CLASS}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cfg-autoMatchThreshold"
              className="text-sm font-medium"
            >
              Auto-Match Threshold (0–100) *
            </label>
            <input
              id="cfg-autoMatchThreshold"
              type="number"
              aria-invalid={!!errors.autoMatchThreshold}
              className={INPUT_CLASS}
              {...register("autoMatchThreshold")}
            />
            {errors.autoMatchThreshold && (
              <p className="text-xs text-destructive">
                {errors.autoMatchThreshold.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cfg-suggestionThreshold"
              className="text-sm font-medium"
            >
              Suggestion Threshold (0–100) *
            </label>
            <input
              id="cfg-suggestionThreshold"
              type="number"
              aria-invalid={!!errors.suggestionThreshold}
              className={INPUT_CLASS}
              {...register("suggestionThreshold")}
            />
            {errors.suggestionThreshold && (
              <p className="text-xs text-destructive">
                {errors.suggestionThreshold.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cfg-amountTolerancePercent"
              className="text-sm font-medium"
            >
              Amount Tolerance (%) *
            </label>
            <input
              id="cfg-amountTolerancePercent"
              type="number"
              step="0.01"
              aria-invalid={!!errors.amountTolerancePercent}
              className={INPUT_CLASS}
              {...register("amountTolerancePercent")}
            />
            {errors.amountTolerancePercent && (
              <p className="text-xs text-destructive">
                {errors.amountTolerancePercent.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-dateWindowDays" className="text-sm font-medium">
              Date Window (days) *
            </label>
            <input
              id="cfg-dateWindowDays"
              type="number"
              aria-invalid={!!errors.dateWindowDays}
              className={INPUT_CLASS}
              {...register("dateWindowDays")}
            />
            {errors.dateWindowDays && (
              <p className="text-xs text-destructive">
                {errors.dateWindowDays.message}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              id="cfg-enableOneToMany"
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              {...register("enableOneToMany")}
            />
            <label
              htmlFor="cfg-enableOneToMany"
              className="text-sm font-medium"
            >
              Enable 1:N / N:1 aggregate matching
            </label>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cfg-maxAggregateGroupSize"
              className="text-sm font-medium"
            >
              Max Aggregate Group Size
            </label>
            <input
              id="cfg-maxAggregateGroupSize"
              type="number"
              disabled={!enableOneToManyChecked}
              aria-invalid={!!errors.maxAggregateGroupSize}
              className={`${INPUT_CLASS} disabled:opacity-50`}
              {...register("maxAggregateGroupSize")}
            />
            {errors.maxAggregateGroupSize && (
              <p className="text-xs text-destructive">
                {errors.maxAggregateGroupSize.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-border">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Scoring Rule Weights
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(
              [
                ["referenceExact", "Reference Exact"],
                ["amountExact", "Amount Exact"],
                ["amountWithinTolerance", "Amount Within Tolerance"],
                ["dateExact", "Date Exact"],
                ["dateWithinWindow", "Date Within Window"],
                ["counterpartySimilarity", "Counterparty Similarity"],
                ["descriptionSimilarity", "Description Similarity"],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="space-y-1.5">
                <label htmlFor={`weight-${field}`} className="text-sm font-medium">
                  {label}
                </label>
                <input
                  id={`weight-${field}`}
                  type="number"
                  className={INPUT_CLASS}
                  {...register(`rulesWeights.${field}`)}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-border">
          <div className="flex items-center gap-2">
            <input
              id="cfg-isActive"
              type="checkbox"
              className="size-4 rounded border-input accent-primary"
              {...register("isActive")}
            />
            <label htmlFor="cfg-isActive" className="text-sm font-medium">
              Set as active configuration
            </label>
          </div>

          {isActiveChecked && (!isEditing || !editingConfig?.isActive) && (
            <div
              role="note"
              className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
            >
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span>
                Activating this configuration will atomically deactivate the
                currently active configuration.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              "Save Changes"
            ) : (
              "Create Configuration"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
