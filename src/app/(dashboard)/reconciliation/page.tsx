"use client";

import { ArrowRight, GitCompareArrows, Loader2, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAuth } from "@/features/auth/context";
import { TriggerRunDialog } from "@/features/reconciliation/components/trigger-run-dialog";
import {
  isRunActive,
  useReconciliationRuns,
} from "@/features/reconciliation/hooks";
import { formatDateTime, formatIsoDate } from "@/lib/dates";
import { canWriteOperations } from "@/lib/rbac";
import {
  RECONCILIATION_RUN_STATUSES,
  type ReconciliationRunStatus,
} from "@/types/api";

const SELECT_CLASS =
  "h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function ReconciliationRunsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const canWrite = canWriteOperations(user?.role);

  const [status, setStatus] = useState<ReconciliationRunStatus | "">("");
  const [page, setPage] = useState(1);
  const [triggerOpen, setTriggerOpen] = useState(false);

  const { data, isLoading, error } = useReconciliationRuns({
    status: status || undefined,
    page,
    limit: 20,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Reconciliation Runs
          </h1>
          <p className="text-sm text-muted-foreground">
            Trigger automated 1:1, 1:N, and N:1 matching runs and inspect match
            results.
          </p>
        </div>

        {canWrite && (
          <Button type="button" onClick={() => setTriggerOpen(true)}>
            <Play className="size-4" />
            Run Reconciliation
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter runs by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ReconciliationRunStatus | "");
            setPage(1);
          }}
          className={SELECT_CLASS}
        >
          <option value="">All Statuses</option>
          {RECONCILIATION_RUN_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {status && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatus("");
              setPage(1);
            }}
          >
            Clear filter
          </Button>
        )}
      </div>

      {error ? <ErrorBanner error={error} /> : null}

      {isLoading ? (
        <div className="bg-card border border-border rounded-lg p-6 space-y-3">
          {[1, 2, 3].map((row) => (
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
            <GitCompareArrows className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            No reconciliation runs found
          </h3>
          <p className="text-xs text-muted-foreground">
            Start a reconciliation run to compare bank statements against
            financial reports.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted/50 border-b border-border text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">Run ID</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-sm">
                {data.items.map((run) => (
                  <tr
                    key={run.id}
                    className="hover:bg-muted/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-foreground">
                      <Link
                        href={`/reconciliation/${run.id}`}
                        className="hover:text-primary font-medium"
                      >
                        {run.id.slice(0, 8)}…
                      </Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">
                      {formatIsoDate(run.periodStart)} –{" "}
                      {formatIsoDate(run.periodEnd)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-2">
                        <StatusBadge value={run.status} />
                        {isRunActive(run.status) && (
                          <Loader2 className="size-3.5 animate-spin text-blue-600" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(run.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(run.completedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/reconciliation/${run.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        Inspect Matches
                        <ArrowRight className="size-3.5" />
                      </Link>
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

      {canWrite && (
        <TriggerRunDialog
          open={triggerOpen}
          onClose={() => setTriggerOpen(false)}
          onCreated={(run) => {
            setTriggerOpen(false);
            router.push(`/reconciliation/${run.id}`);
          }}
        />
      )}
    </div>
  );
}
