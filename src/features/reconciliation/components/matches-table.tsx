"use client";

import { GitCompareArrows } from "lucide-react";
import { useMemo, useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { useRunMatches } from "@/features/reconciliation/hooks";
import { useTransactionsByIds } from "@/features/transactions/hooks";
import { formatIsoDate } from "@/lib/dates";
import { formatCents, formatPercent } from "@/lib/money";
import {
  MATCH_CARDINALITIES,
  MATCH_STATUSES,
  MATCH_TYPES,
  type MatchCardinality,
  type MatchStatus,
  type MatchType,
  type NormalizedTransactionResponse,
  type ReconciliationMatchItem,
} from "@/types/api";

interface MatchesTableProps {
  runId: string;
}

const SELECT_CLASS =
  "h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function TransactionSideList({
  items,
  txMap,
}: {
  items: ReconciliationMatchItem[];
  txMap: Map<string, NormalizedTransactionResponse> | undefined;
}) {
  if (items.length === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  return (
    <div className="space-y-1.5">
      {items.map((item) => {
        const tx = txMap?.get(item.transactionId);
        if (!tx) {
          return (
            <div
              key={item.id}
              className="text-xs font-mono text-muted-foreground"
            >
              {item.transactionId.slice(0, 8)}…
            </div>
          );
        }

        return (
          <div
            key={item.id}
            className="rounded border border-border/70 bg-muted/20 px-2.5 py-1.5 text-xs space-y-0.5"
          >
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
              {tx.counterpartyOriginal && (
                <span className="truncate max-w-[140px]">
                  {tx.counterpartyOriginal}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MatchesTable({ runId }: MatchesTableProps) {
  const [status, setStatus] = useState<MatchStatus | "">("");
  const [matchType, setMatchType] = useState<MatchType | "">("");
  const [cardinality, setCardinality] = useState<MatchCardinality | "">("");
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useRunMatches(runId, {
    status: status || undefined,
    matchType: matchType || undefined,
    cardinality: cardinality || undefined,
    page,
    limit: 20,
  });

  const transactionIds = useMemo(() => {
    const items = data?.items ?? [];
    return items.flatMap((m) => m.items.map((it) => it.transactionId));
  }, [data?.items]);

  const { data: txMap } = useTransactionsByIds(transactionIds);

  const hasFilters = Boolean(status || matchType || cardinality);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">
          Reconciliation Matches
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter matches by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as MatchStatus | "");
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Statuses</option>
            {MATCH_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter matches by type"
            value={matchType}
            onChange={(e) => {
              setMatchType(e.target.value as MatchType | "");
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Match Types</option>
            {MATCH_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter matches by cardinality"
            value={cardinality}
            onChange={(e) => {
              setCardinality(e.target.value as MatchCardinality | "");
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Cardinalities</option>
            {MATCH_CARDINALITIES.map((c) => (
              <option key={c} value={c}>
                {c.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatus("");
                setMatchType("");
                setCardinality("");
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {error ? <ErrorBanner error={error} /> : null}

      {isLoading ? (
        <div className="bg-card border border-border rounded-lg p-6 space-y-3">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-14 rounded bg-muted animate-pulse"
              aria-hidden="true"
            />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="bg-card border border-border rounded-lg shadow-xs p-12 text-center space-y-2">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <GitCompareArrows className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            No matches found
          </h3>
          <p className="text-xs text-muted-foreground">
            Try clearing your filters or inspect open divergences for this run.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted/50 border-b border-border text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">Status & Type</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3">Bank Statement</th>
                  <th className="px-4 py-3">Financial Report</th>
                  <th className="px-4 py-3">Variance</th>
                  <th className="px-4 py-3">Matched Rules</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-sm align-top">
                {data.items.map((match) => {
                  const bankItems = match.items.filter(
                    (i) => i.side === "BANK_STATEMENT",
                  );
                  const financialItems = match.items.filter(
                    (i) => i.side === "FINANCIAL_REPORT",
                  );
                  const firstCurrency =
                    txMap?.get(bankItems[0]?.transactionId ?? "")
                      ?.currencyCode ??
                    txMap?.get(financialItems[0]?.transactionId ?? "")
                      ?.currencyCode ??
                    "USD";

                  const isCrossCurrency =
                    match.amountVarianceCents === null ||
                    match.matchType === "CURRENCY_MISMATCH";

                  return (
                    <tr
                      key={match.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 space-y-1.5">
                        <div className="flex flex-wrap gap-1">
                          <StatusBadge value={match.status} />
                          <StatusBadge value={match.matchType} />
                        </div>
                        <div>
                          <StatusBadge value={match.cardinality} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        {match.confidenceScore}
                      </td>
                      <td className="px-4 py-3 min-w-[220px]">
                        <TransactionSideList items={bankItems} txMap={txMap} />
                      </td>
                      <td className="px-4 py-3 min-w-[220px]">
                        <TransactionSideList
                          items={financialItems}
                          txMap={txMap}
                        />
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap space-y-1">
                        {isCrossCurrency ? (
                          <span className="inline-flex items-center rounded border border-violet-200 bg-violet-50 px-2 py-0.5 font-medium text-violet-700">
                            N/A (Cross-currency)
                          </span>
                        ) : (
                          <div className="tabular-nums text-foreground">
                            <div>
                              {formatCents(
                                match.amountVarianceCents,
                                firstCurrency,
                              )}
                            </div>
                            <div className="text-muted-foreground">
                              {formatPercent(match.amountVariancePercent)}
                            </div>
                          </div>
                        )}
                        <div className="text-muted-foreground tabular-nums">
                          Date:{" "}
                          {match.dateVarianceDays == null
                            ? "—"
                            : `${match.dateVarianceDays}d`}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {match.matchedRules.length === 0 ? (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          ) : (
                            match.matchedRules.map((rule) => (
                              <span
                                key={rule}
                                className="inline-flex rounded bg-muted px-1.5 py-0.5 text-[11px] font-mono text-foreground"
                              >
                                {rule}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
    </div>
  );
}
