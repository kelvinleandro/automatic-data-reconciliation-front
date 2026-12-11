"use client";

import { Link2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { useAuth } from "@/features/auth/context";
import { DivergencesTable } from "@/features/divergences/components/divergences-table";
import { ManualMatchDialog } from "@/features/divergences/components/manual-match-dialog";
import { useDivergences } from "@/features/divergences/hooks";
import { canWriteOperations } from "@/lib/rbac";
import {
  DIVERGENCE_STATUSES,
  DIVERGENCE_TYPES,
  type DivergenceStatus,
  type DivergenceType,
} from "@/types/api";

const INPUT_CLASS =
  "h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function DivergencesContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const canWrite = canWriteOperations(user?.role);

  const [runId, setRunId] = useState(searchParams.get("runId") ?? "");
  const [type, setType] = useState<DivergenceType | "">("");
  const [status, setStatus] = useState<DivergenceStatus | "">("");
  const [assignedTo, setAssignedTo] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [manualMatchOpen, setManualMatchOpen] = useState(false);

  const { data, isLoading, error } = useDivergences({
    runId: runId.trim() || undefined,
    type: type || undefined,
    status: status || undefined,
    assignedTo: assignedTo.trim() || undefined,
    from: from ? new Date(from).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59.999Z`).toISOString() : undefined,
    page,
    limit: 20,
  });

  const hasFilters = Boolean(runId || type || status || assignedTo || from || to);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Divergences
          </h1>
          <p className="text-sm text-muted-foreground">
            Review, assign, and resolve unmatched transactions, variance alerts,
            and currency mismatches.
          </p>
        </div>

        {canWrite && (
          <Button type="button" onClick={() => setManualMatchOpen(true)}>
            <Link2 className="size-4" />
            Manual Match
          </Button>
        )}
      </div>

      <div className="bg-card border border-border rounded-lg shadow-xs p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input
            aria-label="Filter by run ID"
            value={runId}
            onChange={(e) => {
              setRunId(e.target.value);
              setPage(1);
            }}
            placeholder="Run ID (UUID)"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />

          <select
            aria-label="Filter by divergence type"
            value={type}
            onChange={(e) => {
              setType(e.target.value as DivergenceType | "");
              setPage(1);
            }}
            className={INPUT_CLASS}
          >
            <option value="">All Types</option>
            {DIVERGENCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by divergence status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as DivergenceStatus | "");
              setPage(1);
            }}
            className={INPUT_CLASS}
          >
            <option value="">All Statuses</option>
            {DIVERGENCE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <input
            aria-label="Filter by assignee ID"
            value={assignedTo}
            onChange={(e) => {
              setAssignedTo(e.target.value);
              setPage(1);
            }}
            placeholder="Assigned To (UUID)"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />

          <input
            aria-label="From date"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className={INPUT_CLASS}
          />

          <input
            aria-label="To date"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className={INPUT_CLASS}
          />
        </div>

        {hasFilters && (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setRunId("");
                setType("");
                setStatus("");
                setAssignedTo("");
                setFrom("");
                setTo("");
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {error ? <ErrorBanner error={error} /> : null}

      {isLoading ? (
        <div className="bg-card border border-border rounded-lg p-6 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-12 rounded bg-muted animate-pulse"
              aria-hidden="true"
            />
          ))}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
          <DivergencesTable divergences={data?.items ?? []} />
          {data && data.total > 0 && (
            <PaginationBar
              page={data.page}
              limit={data.limit}
              total={data.total}
              onPageChange={setPage}
            />
          )}
        </div>
      )}

      {canWrite && (
        <ManualMatchDialog
          open={manualMatchOpen}
          onClose={() => setManualMatchOpen(false)}
          defaultRunId={runId}
        />
      )}
    </div>
  );
}

export default function DivergencesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 rounded-lg border border-border bg-card animate-pulse" />
      }
    >
      <DivergencesContent />
    </Suspense>
  );
}
