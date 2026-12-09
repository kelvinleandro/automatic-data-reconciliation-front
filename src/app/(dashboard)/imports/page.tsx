"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAuth } from "@/features/auth/context";
import { ImportWizard } from "@/features/imports/components/import-wizard";
import { importKeys, useImports } from "@/features/imports/hooks";
import { formatDateTime } from "@/lib/dates";
import { canWriteOperations } from "@/lib/rbac";
import {
  IMPORT_JOB_STATUSES,
  type ImportJobStatus,
  type ImportSourceType,
} from "@/types/api";

const SELECT_CLASS =
  "h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function ImportsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canWrite = canWriteOperations(user?.role);

  const [sourceType, setSourceType] = useState<ImportSourceType | "">("");
  const [status, setStatus] = useState<ImportJobStatus | "">("");
  const [page, setPage] = useState(1);
  const [wizardOpen, setWizardOpen] = useState(false);

  const { data, isLoading, error } = useImports({
    sourceType: sourceType || undefined,
    status: status || undefined,
    page,
    limit: 20,
  });

  const hasFilters = Boolean(sourceType || status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Data Imports
          </h1>
          <p className="text-sm text-muted-foreground">
            Upload, preview, and monitor asynchronous normalization of bank
            statements and ERP financial reports.
          </p>
        </div>

        {canWrite && (
          <Button type="button" onClick={() => setWizardOpen(true)}>
            <Upload className="size-4" />
            Import File
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by source type"
          value={sourceType}
          onChange={(e) => {
            setSourceType(e.target.value as ImportSourceType | "");
            setPage(1);
          }}
          className={SELECT_CLASS}
        >
          <option value="">All Sources</option>
          <option value="BANK_STATEMENT">Bank Statement</option>
          <option value="FINANCIAL_REPORT">Financial Report</option>
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ImportJobStatus | "");
            setPage(1);
          }}
          className={SELECT_CLASS}
        >
          <option value="">All Statuses</option>
          {IMPORT_JOB_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replaceAll("_", " ")}
            </option>
          ))}
        </select>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSourceType("");
              setStatus("");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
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
            <Upload className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            No import jobs found
          </h3>
          <p className="text-xs text-muted-foreground">
            Upload a CSV or XLSX file to begin normalizing transactions.
          </p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted/50 border-b border-border text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">File Name</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Rows</th>
                  <th className="px-4 py-3 text-right">Errors</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-sm">
                {data.items.map((job) => (
                  <tr
                    key={job.id}
                    className="hover:bg-muted/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-foreground">
                      <Link
                        href={`/imports/${job.id}`}
                        className="hover:text-primary transition-colors"
                      >
                        {job.fileName}
                      </Link>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        {job.fileHash.slice(0, 12)}…
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={job.sourceType} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={job.status} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {job.processedRows.toLocaleString("en-US")} /{" "}
                      {job.totalRows.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span
                        className={
                          job.errorRows > 0
                            ? "text-destructive font-medium"
                            : "text-muted-foreground"
                        }
                      >
                        {job.errorRows.toLocaleString("en-US")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(job.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/imports/${job.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        Inspect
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
        <ImportWizard
          open={wizardOpen}
          onClose={() => setWizardOpen(false)}
          onSuccess={(job) => {
            setWizardOpen(false);
            void queryClient.invalidateQueries({ queryKey: importKeys.all });
            router.push(`/imports/${job.id}`);
          }}
        />
      )}
    </div>
  );
}
