"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { MatchesTable } from "@/features/reconciliation/components/matches-table";
import {
  isRunActive,
  useReconciliationRun,
} from "@/features/reconciliation/hooks";
import { formatDateTime, formatIsoDate } from "@/lib/dates";

function formatSummaryKey(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (ch) => ch.toUpperCase());
}

export default function ReconciliationRunDetailPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;

  const { data: run, isLoading, error } = useReconciliationRun(runId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 rounded bg-muted animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-lg border border-border bg-card animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !run) {
    return (
      <div className="space-y-4">
        <Link
          href="/reconciliation"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Reconciliation Runs
        </Link>
        <ErrorBanner
          error={error ?? new Error("Reconciliation run could not be found.")}
        />
      </div>
    );
  }

  const active = isRunActive(run.status);
  const summaryEntries = run.summary
    ? Object.entries(run.summary).filter(
        ([, value]) => typeof value === "number" || typeof value === "string",
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/reconciliation"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Reconciliation Runs
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Run{" "}
              <span className="font-mono text-xl">#{run.id.slice(0, 8)}</span>
            </h1>
            <StatusBadge value={run.status} />
            {active && (
              <span className="inline-flex items-center gap-1.5 text-xs text-blue-700">
                <Loader2 className="size-3.5 animate-spin" />
                Live polling...
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Period: {formatIsoDate(run.periodStart)} –{" "}
            {formatIsoDate(run.periodEnd)} · Created{" "}
            {formatDateTime(run.createdAt)}
            {run.completedAt
              ? ` · Completed ${formatDateTime(run.completedAt)}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            render={<Link href={`/divergences?runId=${run.id}`} />}
            nativeButton={false}
            variant="outline"
            size="sm"
          >
            <AlertTriangle className="size-4" />
            View Divergences
          </Button>
          <Button
            render={<Link href={`/reports?runId=${run.id}`} />}
            nativeButton={false}
            variant="outline"
            size="sm"
          >
            <BarChart3 className="size-4" />
            View Report
          </Button>
        </div>
      </div>

      {run.status === "FAILED" && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="size-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Reconciliation run failed</p>
            <p className="text-xs mt-0.5">
              Inspect backend worker logs or trigger a new run after checking
              your imports.
            </p>
          </div>
        </div>
      )}

      {summaryEntries.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {summaryEntries.map(([key, value]) => (
            <div
              key={key}
              className="bg-card border border-border rounded-lg shadow-xs p-4 space-y-1"
            >
              <p className="text-xs font-medium text-muted-foreground">
                {formatSummaryKey(key)}
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {typeof value === "number"
                  ? value.toLocaleString("en-US")
                  : value}
              </p>
            </div>
          ))}
        </div>
      )}

      <MatchesTable runId={run.id} />
    </div>
  );
}
