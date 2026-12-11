"use client";

import { ScrollText, X } from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { useAuditLogs } from "@/features/audit/hooks";
import { formatDateTime } from "@/lib/dates";
import type { AuditLogResponse } from "@/types/api";

const INPUT_CLASS =
  "h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function AuditLogsPage() {
  const [actorUserId, setActorUserId] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [entityId, setEntityId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLogResponse | null>(null);

  const { data, isLoading, error } = useAuditLogs({
    actorUserId: actorUserId.trim() || undefined,
    action: action.trim() || undefined,
    entityType: entityType.trim() || undefined,
    entityId: entityId.trim() || undefined,
    from: from ? new Date(from).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59.999Z`).toISOString() : undefined,
    page,
    limit: 20,
  });

  const hasFilters = Boolean(
    actorUserId || action || entityType || entityId || from || to,
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Audit Logs
        </h1>
        <p className="text-sm text-muted-foreground">
          Immutable append-only trail of reconciliation actions and financial
          decisions.
        </p>
      </div>

      <div className="bg-card border border-border rounded-lg shadow-xs p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input
            aria-label="Filter by action"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            placeholder="Action (e.g. MANUAL_MATCH)"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
          <input
            aria-label="Filter by entity type"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
            placeholder="Entity Type"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
          <input
            aria-label="Filter by entity ID"
            value={entityId}
            onChange={(e) => {
              setEntityId(e.target.value);
              setPage(1);
            }}
            placeholder="Entity ID (UUID)"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
          <input
            aria-label="Filter by actor user ID"
            value={actorUserId}
            onChange={(e) => {
              setActorUserId(e.target.value);
              setPage(1);
            }}
            placeholder="Actor User ID"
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
                setActorUserId("");
                setAction("");
                setEntityType("");
                setEntityId("");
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
              className="h-11 rounded bg-muted animate-pulse"
              aria-hidden="true"
            />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="bg-card border border-border rounded-lg shadow-xs p-12 text-center space-y-2">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ScrollText className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            No audit events found
          </h3>
          <p className="text-xs text-muted-foreground">
            Adjust your filters to inspect historical audit records.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted/50 border-b border-border text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity Type</th>
                  <th className="px-4 py-3">Entity ID</th>
                  <th className="px-4 py-3">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-sm">
                {data.items.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground">
                      {log.entityType}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {log.entityId ? `${log.entityId.slice(0, 12)}…` : "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {log.actorUserId
                        ? `${log.actorUserId.slice(0, 8)}…`
                        : "System"}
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

      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          role="dialog"
          aria-modal="true"
          aria-label="Audit Event Details"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedLog(null);
          }}
        >
          <div className="w-full max-w-lg bg-card border-l border-border shadow-xl h-full overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Audit Event Details
                </h2>
                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                  {selectedLog.id}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setSelectedLog(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Action</dt>
                <dd className="font-mono font-semibold text-foreground mt-0.5">
                  {selectedLog.action}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-muted-foreground">Entity Type</dt>
                  <dd className="font-mono text-foreground mt-0.5">
                    {selectedLog.entityType}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Entity ID</dt>
                  <dd className="font-mono text-foreground mt-0.5 break-all">
                    {selectedLog.entityId ?? "—"}
                  </dd>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-muted-foreground">Actor User ID</dt>
                  <dd className="font-mono text-foreground mt-0.5 break-all">
                    {selectedLog.actorUserId ?? "System"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Timestamp</dt>
                  <dd className="text-foreground mt-0.5">
                    {formatDateTime(selectedLog.createdAt)}
                  </dd>
                </div>
              </div>
              <div className="pt-2 border-t border-border">
                <dt className="text-muted-foreground mb-1.5">Event Payload</dt>
                <pre className="rounded-md border border-border bg-muted/40 p-3 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(
                    selectedLog.metadata ?? selectedLog.details ?? selectedLog,
                    null,
                    2,
                  )}
                </pre>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
