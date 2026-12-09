"use client";

import { FileSpreadsheet, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { useTransactions } from "@/features/transactions/hooks";
import { formatDateTime, formatIsoDate } from "@/lib/dates";
import { formatCents } from "@/lib/money";
import type {
  ImportSourceType,
  NormalizedTransactionResponse,
} from "@/types/api";

const INPUT_CLASS =
  "h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function TransactionsContent() {
  const searchParams = useSearchParams();
  const initialImportJobId = searchParams.get("importJobId") ?? "";

  const [search, setSearch] = useState("");
  const [sourceType, setSourceType] = useState<ImportSourceType | "">("");
  const [unmatchedFilter, setUnmatchedFilter] = useState<"" | "true" | "false">(
    "",
  );
  const [currencyCode, setCurrencyCode] = useState("");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [importJobId, setImportJobId] = useState(initialImportJobId);
  const [page, setPage] = useState(1);
  const [selectedTx, setSelectedTx] =
    useState<NormalizedTransactionResponse | null>(null);

  const { data, isLoading, error } = useTransactions({
    search: search.trim() || undefined,
    sourceType: sourceType || undefined,
    unmatched:
      unmatchedFilter === "" ? undefined : unmatchedFilter === "true",
    currencyCode: currencyCode.trim() || undefined,
    periodStart: periodStart || undefined,
    periodEnd: periodEnd || undefined,
    importJobId: importJobId || undefined,
    page,
    limit: 20,
  });

  const hasFilters = Boolean(
    search ||
      sourceType ||
      unmatchedFilter ||
      currencyCode ||
      periodStart ||
      periodEnd ||
      importJobId,
  );

  function clearFilters() {
    setSearch("");
    setSourceType("");
    setUnmatchedFilter("");
    setCurrencyCode("");
    setPeriodStart("");
    setPeriodEnd("");
    setImportJobId("");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Normalized Transactions
        </h1>
        <p className="text-sm text-muted-foreground">
          Browse and filter standardized bank statement and ERP financial report
          transactions.
        </p>
      </div>

      <div className="bg-card border border-border rounded-lg shadow-xs p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="size-4 text-muted-foreground absolute left-3 top-2.5" />
            <input
              aria-label="Search transactions"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search reference, external ID, counterparty..."
              className={`${INPUT_CLASS} w-full pl-9`}
            />
          </div>

          <select
            aria-label="Filter by source type"
            value={sourceType}
            onChange={(e) => {
              setSourceType(e.target.value as ImportSourceType | "");
              setPage(1);
            }}
            className={INPUT_CLASS}
          >
            <option value="">All Sources</option>
            <option value="BANK_STATEMENT">Bank Statement</option>
            <option value="FINANCIAL_REPORT">Financial Report</option>
          </select>

          <select
            aria-label="Filter by match status"
            value={unmatchedFilter}
            onChange={(e) => {
              setUnmatchedFilter(e.target.value as "" | "true" | "false");
              setPage(1);
            }}
            className={INPUT_CLASS}
          >
            <option value="">All Match States</option>
            <option value="true">Unmatched Only</option>
            <option value="false">Matched Only</option>
          </select>

          <input
            aria-label="Filter by currency"
            value={currencyCode}
            maxLength={3}
            onChange={(e) => {
              setCurrencyCode(e.target.value.toUpperCase());
              setPage(1);
            }}
            placeholder="Currency (e.g. USD)"
            className={`${INPUT_CLASS} font-mono uppercase`}
          />

          <div className="flex items-center gap-2">
            <input
              aria-label="Period start"
              type="date"
              value={periodStart}
              onChange={(e) => {
                setPeriodStart(e.target.value);
                setPage(1);
              }}
              className={`${INPUT_CLASS} w-full`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="tx-period-end"
                className="text-xs text-muted-foreground"
              >
                To
              </label>
              <input
                id="tx-period-end"
                aria-label="Period end"
                type="date"
                value={periodEnd}
                onChange={(e) => {
                  setPeriodEnd(e.target.value);
                  setPage(1);
                }}
                className={INPUT_CLASS}
              />
            </div>

            {importJobId && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-mono text-blue-700">
                Import: {importJobId.slice(0, 8)}…
                <button
                  type="button"
                  aria-label="Clear import filter"
                  onClick={() => setImportJobId("")}
                  className="hover:text-blue-900"
                >
                  <X className="size-3" />
                </button>
              </span>
            )}
          </div>

          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {error ? <ErrorBanner error={error} /> : null}

      {isLoading ? (
        <div className="bg-card border border-border rounded-lg p-6 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-11 rounded bg-muted animate-pulse"
              aria-hidden="true"
            />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="bg-card border border-border rounded-lg shadow-xs p-12 text-center space-y-2">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FileSpreadsheet className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            No transactions found
          </h3>
          <p className="text-xs text-muted-foreground">
            Adjust your filters or import a bank statement / financial report.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted/50 border-b border-border text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Reference / ID</th>
                  <th className="px-4 py-3">Counterparty</th>
                  <th className="px-4 py-3">Currency</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-sm">
                {data.items.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => setSelectedTx(tx)}
                    className="hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">
                      {formatIsoDate(tx.transactionDate)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={tx.sourceType} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground">
                      <div>{tx.referenceCode || "—"}</div>
                      {tx.externalId && (
                        <div className="text-muted-foreground">
                          {tx.externalId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-foreground">
                      {tx.counterpartyOriginal || "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {tx.currencyCode}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums whitespace-nowrap">
                      {formatCents(tx.amountCents, tx.currencyCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={data.page}
            limit={data.limit}
            total={data.total}
            onPageChange={setPage}
          />
        </div>
      )}

      {selectedTx && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          role="dialog"
          aria-modal="true"
          aria-label="Transaction Details"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTx(null);
          }}
        >
          <div className="w-full max-w-md bg-card border-l border-border shadow-xl h-full overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Transaction Details
                </h2>
                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                  {selectedTx.id}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setSelectedTx(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <StatusBadge value={selectedTx.sourceType} />
              <span className="text-xl font-bold tabular-nums">
                {formatCents(selectedTx.amountCents, selectedTx.currencyCode)}
              </span>
            </div>

            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">
                  Transaction Date / Clearing Date
                </dt>
                <dd className="text-foreground">
                  {formatIsoDate(selectedTx.transactionDate)} /{" "}
                  {formatIsoDate(selectedTx.clearingDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Reference Code
                </dt>
                <dd className="font-mono text-xs text-foreground">
                  {selectedTx.referenceCode || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">External ID</dt>
                <dd className="font-mono text-xs text-foreground">
                  {selectedTx.externalId || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Counterparty</dt>
                <dd className="text-foreground">
                  {selectedTx.counterpartyOriginal || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Description</dt>
                <dd className="text-foreground">
                  {selectedTx.descriptionOriginal || "—"}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border">
                <div>
                  <dt className="text-xs text-muted-foreground">Row Number</dt>
                  <dd className="tabular-nums">{selectedTx.rowNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Direction</dt>
                  <dd className="font-mono text-xs">{selectedTx.direction}</dd>
                </div>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Fingerprint</dt>
                <dd className="font-mono text-xs text-muted-foreground break-all">
                  {selectedTx.fingerprint}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Created At</dt>
                <dd className="text-xs text-muted-foreground">
                  {formatDateTime(selectedTx.createdAt)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 rounded-lg border border-border bg-card animate-pulse" />
      }
    >
      <TransactionsContent />
    </Suspense>
  );
}
