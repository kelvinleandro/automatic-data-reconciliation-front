"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  useCreateColumnMapping,
  useUpdateColumnMapping,
} from "@/features/mappings/hooks";
import {
  columnMappingFormSchema,
  toColumnMappingDto,
  type ColumnMappingFormInput,
  type ColumnMappingFormValues,
} from "@/features/mappings/schemas";
import { ApiError } from "@/lib/api-client";
import type { ColumnMappingResponse } from "@/types/api";

interface MappingFormDialogProps {
  open: boolean;
  onClose: () => void;
  editingMapping: ColumnMappingResponse | null;
}

const INPUT_CLASS =
  "flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

export function MappingFormDialog({
  open,
  onClose,
  editingMapping,
}: MappingFormDialogProps) {
  const createMutation = useCreateColumnMapping();
  const updateMutation = useUpdateColumnMapping();
  const [submitError, setSubmitError] = useState<unknown>(null);

  const isEditing = editingMapping !== null;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ColumnMappingFormInput, unknown, ColumnMappingFormValues>({
    resolver: zodResolver(columnMappingFormSchema),
    defaultValues: {
      name: "",
      sourceType: "BANK_STATEMENT",
      movementType: "GENERAL",
      dateFormat: "AUTO",
      numberFormat: "AUTO",
      transactionDate: "",
      amount: "",
      currencyCode: "",
      referenceCode: "",
      externalId: "",
      clearingDate: "",
      counterparty: "",
      description: "",
      direction: "",
    },
  });

  function handleClose() {
    setSubmitError(null);
    onClose();
  }

  useEffect(() => {
    if (!open) return;
    if (editingMapping) {
      const cols = editingMapping.mappingConfig.columns;
      reset({
        name: editingMapping.name,
        sourceType: editingMapping.sourceType,
        movementType: editingMapping.movementType,
        dateFormat: editingMapping.mappingConfig.dateFormat,
        numberFormat: editingMapping.mappingConfig.numberFormat,
        transactionDate: cols.transactionDate,
        amount: cols.amount,
        currencyCode: cols.currencyCode,
        referenceCode: cols.referenceCode ?? "",
        externalId: cols.externalId ?? "",
        clearingDate: cols.clearingDate ?? "",
        counterparty: cols.counterparty ?? "",
        description: cols.description ?? "",
        direction: cols.direction ?? "",
      });
    } else {
      reset({
        name: "",
        sourceType: "BANK_STATEMENT",
        movementType: "GENERAL",
        dateFormat: "AUTO",
        numberFormat: "AUTO",
        transactionDate: "",
        amount: "",
        currencyCode: "",
        referenceCode: "",
        externalId: "",
        clearingDate: "",
        counterparty: "",
        description: "",
        direction: "",
      });
    }
  }, [editingMapping, open, reset]);

  async function onSubmit(values: ColumnMappingFormValues) {
    setSubmitError(null);
    const dto = toColumnMappingDto(values);

    try {
      if (isEditing && editingMapping) {
        await updateMutation.mutateAsync({ id: editingMapping.id, dto });
      } else {
        await createMutation.mutateAsync(dto);
      }
      handleClose();
    } catch (err) {
      setSubmitError(err);
      if (err instanceof ApiError && err.details?.length) {
        for (const detail of err.details) {
          const leaf = detail.path.split(".").pop();
          if (leaf && leaf in values) {
            setError(leaf as keyof ColumnMappingFormInput, {
              message: detail.message,
            });
          }
        }
      }
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEditing ? "Edit Column Mapping" : "New Column Mapping"}
      description="Map raw CSV/XLSX header names to canonical transaction fields."
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {submitError ? <ErrorBanner error={submitError} /> : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="mapping-name" className="text-sm font-medium">
              Template Name *
            </label>
            <input
              id="mapping-name"
              placeholder="e.g. Bank Statement Standard"
              aria-invalid={!!errors.name}
              className={INPUT_CLASS}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="mapping-sourceType" className="text-sm font-medium">
              Source Type *
            </label>
            <select
              id="mapping-sourceType"
              className={INPUT_CLASS}
              {...register("sourceType")}
            >
              <option value="BANK_STATEMENT">Bank Statement</option>
              <option value="FINANCIAL_REPORT">Financial Report</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="mapping-movementType"
              className="text-sm font-medium"
            >
              Movement Type
            </label>
            <select
              id="mapping-movementType"
              className={INPUT_CLASS}
              {...register("movementType")}
            >
              <option value="GENERAL">General</option>
              <option value="PAYABLE">Payable</option>
              <option value="RECEIVABLE">Receivable</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="mapping-dateFormat" className="text-sm font-medium">
              Date Format
            </label>
            <select
              id="mapping-dateFormat"
              className={INPUT_CLASS}
              {...register("dateFormat")}
            >
              <option value="AUTO">Auto-detect</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="mapping-numberFormat"
              className="text-sm font-medium"
            >
              Number Format
            </label>
            <select
              id="mapping-numberFormat"
              className={INPUT_CLASS}
              {...register("numberFormat")}
            >
              <option value="AUTO">Auto-detect</option>
              <option value="EN_US">EN_US (1,234.56)</option>
              <option value="PT_BR">PT_BR (1.234,56)</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-border">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Required Columns
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="col-transactionDate"
                className="text-sm font-medium"
              >
                Transaction Date *
              </label>
              <input
                id="col-transactionDate"
                placeholder="TransactionDate"
                aria-invalid={!!errors.transactionDate}
                className={`${INPUT_CLASS} font-mono text-xs`}
                {...register("transactionDate")}
              />
              {errors.transactionDate && (
                <p className="text-xs text-destructive">
                  {errors.transactionDate.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="col-amount" className="text-sm font-medium">
                Amount *
              </label>
              <input
                id="col-amount"
                placeholder="BankAmount"
                aria-invalid={!!errors.amount}
                className={`${INPUT_CLASS} font-mono text-xs`}
                {...register("amount")}
              />
              {errors.amount && (
                <p className="text-xs text-destructive">
                  {errors.amount.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="col-currencyCode" className="text-sm font-medium">
                Currency Code *
              </label>
              <input
                id="col-currencyCode"
                placeholder="CurrencyCode"
                aria-invalid={!!errors.currencyCode}
                className={`${INPUT_CLASS} font-mono text-xs`}
                {...register("currencyCode")}
              />
              {errors.currencyCode && (
                <p className="text-xs text-destructive">
                  {errors.currencyCode.message}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-border">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Optional Columns
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(
              [
                ["referenceCode", "Reference Code", "BankReference"],
                ["externalId", "External ID", "BankTransactionID"],
                ["clearingDate", "Clearing Date", "ClearingDate"],
                ["counterparty", "Counterparty", "Counterparty"],
                ["description", "Description", "Narrative"],
                ["direction", "Direction", "DebitCredit"],
              ] as const
            ).map(([field, label, placeholder]) => (
              <div key={field} className="space-y-1.5">
                <label htmlFor={`col-${field}`} className="text-sm font-medium">
                  {label}
                </label>
                <input
                  id={`col-${field}`}
                  placeholder={placeholder}
                  className={`${INPUT_CLASS} font-mono text-xs`}
                  {...register(field)}
                />
              </div>
            ))}
          </div>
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
              "Create Mapping"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
