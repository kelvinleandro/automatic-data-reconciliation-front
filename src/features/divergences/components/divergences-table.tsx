"use client";

import { AlertTriangle, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { StatusBadge } from "@/components/ui/status-badge";
import { useTransactionsByIds } from "@/features/transactions/hooks";
import { formatDateTime, formatIsoDate } from "@/lib/dates";
import { formatCents } from "@/lib/money";
import type { DivergenceResponse } from "@/types/api";

interface DivergencesTableProps {
  divergences: DivergenceResponse[];
}

export function DivergencesTable({ divergences }: DivergencesTableProps) {
  const primaryTxIds = useMemo(
    () => divergences.map((d) => d.primaryTransactionId),
    [divergences],
  );
  const { data: txMap } = useTransactionsByIds(primaryTxIds);

  if (divergences.length === 0) {
    return (
      <div className="bg-card border border-border rounded-lg shadow-xs p-12 text-center space-y-2">
        <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">
          No divergences found
        </h3>
        <p className="text-xs text-muted-foreground">
          Try adjusting your filters or run a reconciliation first.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-muted/50 border-b border-border text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Primary Transaction</th>
            <th className="px-4 py-3">Run / Match</th>
            <th className="px-4 py-3">Assigned To</th>
            <th className="px-4 py-3">Created</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60 text-sm">
          {divergences.map((div) => {
            const tx = div.primaryTransactionId
              ? txMap?.get(div.primaryTransactionId)
              : undefined;

            return (
              <tr
                key={div.id}
                className="hover:bg-muted/40 transition-colors"
              >
                <td className="px-4 py-3">
                  <StatusBadge value={div.type} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge value={div.status} />
                </td>
                <td className="px-4 py-3">
                  {tx ? (
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold tabular-nums text-foreground">
                          {formatCents(tx.amountCents, tx.currencyCode)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatIsoDate(tx.transactionDate)}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate max-w-xs">
                        <span className="font-mono">
                          {tx.referenceCode || tx.externalId || tx.id.slice(0, 8)}
                        </span>
                        {tx.counterpartyOriginal
                          ? ` · ${tx.counterpartyOriginal}`
                          : ""}
                      </div>
                    </div>
                  ) : div.primaryTransactionId ? (
                    <span className="font-mono text-xs text-muted-foreground">
                      {div.primaryTransactionId.slice(0, 8)}…
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  <div>Run: {div.runId.slice(0, 8)}…</div>
                  {div.matchId && <div>Match: {div.matchId.slice(0, 8)}…</div>}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  {div.assignedTo ? `${div.assignedTo.slice(0, 8)}…` : "Unassigned"}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                  {formatDateTime(div.createdAt)}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/divergences/${div.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Resolve
                    <ArrowRight className="size-3.5" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
