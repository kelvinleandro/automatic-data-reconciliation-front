"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ErrorBanner } from "@/components/layout/error-banner";
import { StatusBadge } from "@/components/ui/status-badge";
import { ResolutionActions } from "@/features/divergences/components/resolution-actions";
import { useDivergence } from "@/features/divergences/hooks";
import { useTransactionsByIds } from "@/features/transactions/hooks";
import { formatDateTime, formatIsoDate } from "@/lib/dates";
import { formatCents } from "@/lib/money";

export default function DivergenceDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const { data: divergence, isLoading, error } = useDivergence(id);
  const { data: txMap } = useTransactionsByIds(
    divergence?.primaryTransactionId ? [divergence.primaryTransactionId] : [],
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-52 rounded bg-muted animate-pulse" />
        <div className="h-48 rounded-lg border border-border bg-card animate-pulse" />
      </div>
    );
  }

  if (error || !divergence) {
    return (
      <div className="space-y-4">
        <Link
          href="/divergences"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Divergences
        </Link>
        <ErrorBanner
          error={error ?? new Error("Divergence could not be found.")}
        />
      </div>
    );
  }

  const primaryTx = divergence.primaryTransactionId
    ? txMap?.get(divergence.primaryTransactionId)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <Link
          href="/divergences"
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Divergences
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Divergence{" "}
            <span className="font-mono text-xl">
              #{divergence.id.slice(0, 8)}
            </span>
          </h1>
          <StatusBadge value={divergence.type} />
          <StatusBadge value={divergence.status} />
        </div>
        <p className="text-xs text-muted-foreground">
          Run:{" "}
          <Link
            href={`/reconciliation/${divergence.runId}`}
            className="font-mono text-primary hover:underline"
          >
            {divergence.runId}
          </Link>{" "}
          · Created {formatDateTime(divergence.createdAt)}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">
              Divergence Metadata
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Assigned To</dt>
                <dd className="font-mono text-xs mt-0.5">
                  {divergence.assignedTo ?? "Unassigned"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Linked Match</dt>
                <dd className="font-mono text-xs mt-0.5">
                  {divergence.matchId ?? "None"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Resolved By</dt>
                <dd className="font-mono text-xs mt-0.5">
                  {divergence.resolvedBy ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Resolved At</dt>
                <dd className="text-xs mt-0.5">
                  {formatDateTime(divergence.resolvedAt)}
                </dd>
              </div>
              {divergence.justification && (
                <div className="sm:col-span-2 pt-2 border-t border-border">
                  <dt className="text-xs text-muted-foreground">
                    Recorded Justification
                  </dt>
                  <dd className="text-sm text-foreground mt-1">
                    {divergence.justification}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {primaryTx && (
            <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Primary Transaction
                </h2>
                <StatusBadge value={primaryTx.sourceType} />
              </div>

              <div className="flex items-baseline justify-between gap-4">
                <span className="text-2xl font-bold tabular-nums text-foreground">
                  {formatCents(primaryTx.amountCents, primaryTx.currencyCode)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatIsoDate(primaryTx.transactionDate)}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-border">
                <div>
                  <dt className="text-muted-foreground">Reference Code</dt>
                  <dd className="font-mono text-foreground mt-0.5">
                    {primaryTx.referenceCode || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">External ID</dt>
                  <dd className="font-mono text-foreground mt-0.5">
                    {primaryTx.externalId || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Counterparty</dt>
                  <dd className="text-foreground mt-0.5">
                    {primaryTx.counterpartyOriginal || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Description</dt>
                  <dd className="text-foreground mt-0.5">
                    {primaryTx.descriptionOriginal || "—"}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <div>
          <ResolutionActions divergence={divergence} />
        </div>
      </div>
    </div>
  );
}
