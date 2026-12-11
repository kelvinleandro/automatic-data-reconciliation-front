"use client";

import {
  AlertTriangle,
  Link2,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useCreateManualMatch } from "@/features/divergences/hooks";
import { manualMatchSchema } from "@/features/divergences/schemas";
import { useTransactions } from "@/features/transactions/hooks";
import { ApiError } from "@/lib/api-client";
import { formatIsoDate } from "@/lib/dates";
import { formatCents, sumCents } from "@/lib/money";
import type { NormalizedTransactionResponse } from "@/types/api";

interface ManualMatchDialogProps {
  open: boolean;
  onClose: () => void;
  defaultRunId?: string;
}

const INPUT_CLASS =
  "flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function CandidateColumn({
  title,
  search,
  onSearchChange,
  items,
  isLoading,
  selectedIds,
  onToggle,
}: {
  title: string;
  search: string;
  onSearchChange: (val: string) => void;
  items: NormalizedTransactionResponse[];
  isLoading: boolean;
  selectedIds: string[];
  onToggle: (tx: NormalizedTransactionResponse) => void;
}) {
  return (
    <div className="border border-border rounded-lg overflow-hidden flex flex-col">
      <div className="bg-muted/50 px-3 py-2.5 border-b border-border space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            {title}
          </h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            {selectedIds.length} selected
          </span>
        </div>
        <div className="relative">
          <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
          <input
            aria-label={`Search ${title}`}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search reference, counterparty..."
            className="h-8 w-full rounded-md border border-input bg-card pl-8 pr-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <div className="divide-y divide-border/60 max-h-64 overflow-y-auto bg-card">
        {isLoading ? (
          <div className="p-4 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded bg-muted animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="p-4 text-xs text-muted-foreground text-center">
            No unmatched transactions found.
          </p>
        ) : (
          items.map((tx) => {
            const checked = selectedIds.includes(tx.id);
            return (
              <label
                key={tx.id}
                className={`flex items-start gap-2.5 p-3 text-xs cursor-pointer transition-colors ${
                  checked ? "bg-blue-50/70" : "hover:bg-muted/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(tx)}
                  className="mt-0.5 size-4 rounded border-input accent-primary"
                />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatCents(tx.amountCents, tx.currencyCode)}
                    </span>
                    <span className="text-muted-foreground">
                      {formatIsoDate(tx.transactionDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="font-mono truncate">
                      {tx.referenceCode || tx.externalId || tx.id.slice(0, 8)}
                    </span>
                    <span className="font-mono">{tx.currencyCode}</span>
                  </div>
                  {tx.counterpartyOriginal && (
                    <p className="text-[11px] text-muted-foreground truncate">
                      {tx.counterpartyOriginal}
                    </p>
                  )}
                </div>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}

export function ManualMatchDialog({
  open,
  onClose,
  defaultRunId = "",
}: ManualMatchDialogProps) {
  const [runId, setRunId] = useState(defaultRunId);
  const [bankSearch, setBankSearch] = useState("");
  const [erpSearch, setErpSearch] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("");
  const [selectedBank, setSelectedBank] = useState<
    Record<string, NormalizedTransactionResponse>
  >({});
  const [selectedErp, setSelectedErp] = useState<
    Record<string, NormalizedTransactionResponse>
  >({});
  const [justification, setJustification] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<unknown>(null);

  const manualMatchMutation = useCreateManualMatch();

  const bankQuery = useTransactions(
    {
      unmatched: true,
      sourceType: "BANK_STATEMENT",
      search: bankSearch.trim() || undefined,
      currencyCode: currencyFilter.trim() || undefined,
      limit: 20,
    },
    open,
  );

  const erpQuery = useTransactions(
    {
      unmatched: true,
      sourceType: "FINANCIAL_REPORT",
      search: erpSearch.trim() || undefined,
      currencyCode: currencyFilter.trim() || undefined,
      limit: 20,
    },
    open,
  );

  const bankList = Object.values(selectedBank);
  const erpList = Object.values(selectedErp);
  const bankIds = Object.keys(selectedBank);
  const erpIds = Object.keys(selectedErp);

  const isManyToMany = bankIds.length > 1 && erpIds.length > 1;

  const { isCrossCurrency, commonCurrency, bankTotalCents, erpTotalCents } =
    useMemo(() => {
      const all = [...bankList, ...erpList];
      const currencies = Array.from(new Set(all.map((t) => t.currencyCode)));
      if (currencies.length === 1) {
        return {
          isCrossCurrency: false,
          commonCurrency: currencies[0],
          bankTotalCents: sumCents(bankList.map((t) => t.amountCents)),
          erpTotalCents: sumCents(erpList.map((t) => t.amountCents)),
        };
      }
      return {
        isCrossCurrency: currencies.length > 1,
        commonCurrency: null,
        bankTotalCents: null,
        erpTotalCents: null,
      };
    }, [bankList, erpList]);

  function resetAll() {
    setSelectedBank({});
    setSelectedErp({});
    setJustification("");
    setValidationError(null);
    setConflictError(null);
    setApiError(null);
  }

  function handleClose() {
    resetAll();
    onClose();
  }

  function toggleBank(tx: NormalizedTransactionResponse) {
    setValidationError(null);
    setSelectedBank((prev) => {
      const next = { ...prev };
      if (next[tx.id]) {
        delete next[tx.id];
      } else {
        next[tx.id] = tx;
      }
      return next;
    });
  }

  function toggleErp(tx: NormalizedTransactionResponse) {
    setValidationError(null);
    setSelectedErp((prev) => {
      const next = { ...prev };
      if (next[tx.id]) {
        delete next[tx.id];
      } else {
        next[tx.id] = tx;
      }
      return next;
    });
  }

  async function handleSubmit() {
    setValidationError(null);
    setConflictError(null);
    setApiError(null);

    const parsed = manualMatchSchema.safeParse({
      runId: runId || defaultRunId,
      bankTransactionIds: bankIds,
      financialTransactionIds: erpIds,
      justification,
    });

    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? "Please review the selection.",
      );
      return;
    }

    try {
      await manualMatchMutation.mutateAsync(parsed.data);
      handleClose();
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 409) {
        setConflictError(
          err.message ||
            "One or more selected transactions already belong to an active match.",
        );
      } else {
        setApiError(err);
      }
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create Manual Match"
      description="Link unmatched bank statement and financial report transactions in 1:1, 1:N, or N:1 cardinality."
      size="xl"
    >
      <div className="space-y-4">
        {apiError ? <ErrorBanner error={apiError} /> : null}

        {conflictError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{conflictError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setConflictError(null);
                setSelectedBank({});
                setSelectedErp({});
                void bankQuery.refetch();
                void erpQuery.refetch();
              }}
            >
              <RefreshCw className="size-3.5" />
              Refresh Candidates
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="mm-runId" className="text-xs font-medium">
              Reconciliation Run ID *
            </label>
            <input
              id="mm-runId"
              value={runId || defaultRunId}
              onChange={(e) => setRunId(e.target.value)}
              placeholder="Run UUID"
              className={`${INPUT_CLASS} font-mono text-xs`}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="mm-currency" className="text-xs font-medium">
              Filter by Currency (optional)
            </label>
            <input
              id="mm-currency"
              value={currencyFilter}
              maxLength={3}
              onChange={(e) => setCurrencyFilter(e.target.value.toUpperCase())}
              placeholder="e.g. USD"
              className={`${INPUT_CLASS} font-mono uppercase text-xs`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CandidateColumn
            title="Bank Statement (Unmatched)"
            search={bankSearch}
            onSearchChange={setBankSearch}
            items={bankQuery.data?.items ?? []}
            isLoading={bankQuery.isLoading}
            selectedIds={bankIds}
            onToggle={toggleBank}
          />

          <CandidateColumn
            title="Financial Report (Unmatched)"
            search={erpSearch}
            onSearchChange={setErpSearch}
            items={erpQuery.data?.items ?? []}
            isLoading={erpQuery.isLoading}
            selectedIds={erpIds}
            onToggle={toggleErp}
          />
        </div>

        {isManyToMany && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <span>
              Many-to-many (M:N) matching is not allowed. Select 1:1, 1:N, or
              N:1.
            </span>
          </div>
        )}

        {isCrossCurrency && (
          <div
            role="note"
            className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <span>
              Cross-currency match detected. Variance will be recorded as N/A
              and amounts are not summed across currencies. Provide a clear
              justification.
            </span>
          </div>
        )}

        {commonCurrency &&
          bankTotalCents !== null &&
          erpTotalCents !== null &&
          bankIds.length > 0 &&
          erpIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/40 border border-border px-3 py-2 text-xs tabular-nums">
              <span>
                Bank Subtotal:{" "}
                <strong>{formatCents(bankTotalCents, commonCurrency)}</strong>
              </span>
              <span>
                Financial Subtotal:{" "}
                <strong>{formatCents(erpTotalCents, commonCurrency)}</strong>
              </span>
              <span>
                Difference:{" "}
                <strong>
                  {formatCents(bankTotalCents - erpTotalCents, commonCurrency)}
                </strong>
              </span>
            </div>
          )}

        <div className="space-y-1.5">
          <label htmlFor="mm-justification" className="text-sm font-medium">
            Justification (3–2000 characters) *
          </label>
          <textarea
            id="mm-justification"
            rows={2}
            value={justification}
            onChange={(e) => {
              setJustification(e.target.value);
              setValidationError(null);
            }}
            placeholder="Explain why these transactions should be manually matched..."
            className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {validationError && (
            <p role="alert" className="text-xs text-destructive">
              {validationError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isManyToMany || manualMatchMutation.isPending}
            onClick={() => void handleSubmit()}
          >
            {manualMatchMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Linking...
              </>
            ) : (
              <>
                <Link2 className="size-4" />
                Create Manual Match
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
