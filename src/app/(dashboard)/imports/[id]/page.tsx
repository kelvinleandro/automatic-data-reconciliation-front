"use client";

import {
  AlertCircle,
  ArrowLeft,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAuth } from "@/features/auth/context";
import {
  isImportJobActive,
  useImportJob,
  useReprocessImport,
} from "@/features/imports/hooks";
import { formatDateTime } from "@/lib/dates";
import { canWriteOperations } from "@/lib/rbac";

export default function ImportDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();
  const canWrite = canWriteOperations(user?.role);

  const { data: job, isLoading, error } = useImportJob(id);
  const reprocessMutation = useReprocessImport();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 rounded bg-muted animate-pulse" />
        <div className="h-44 rounded-lg border border-border bg-card animate-pulse" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="space-y-4">
        <Link
          href="/imports"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Imports
        </Link>
        <ErrorBanner
          error={error ?? new Error("Import job could not be found.")}
        />
      </div>
    );
  }

  const isActive = isImportJobActive(job.status);
  const isReprocessBlocked =
    job.status === "PROCESSING" || job.status === "RECONCILING";
  const progressPercent =
    job.totalRows > 0
      ? Math.min(100, Math.round((job.processedRows / job.totalRows) * 100))
      : job.status === "NORMALIZED" || job.status === "COMPLETED"
        ? 100
        : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/imports"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Imports
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {job.fileName}
            </h1>
            <StatusBadge value={job.status} />
            {isActive && (
              <span className="inline-flex items-center gap-1.5 text-xs text-blue-700">
                <Loader2 className="size-3.5 animate-spin" />
                Live polling...
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-muted-foreground">
            SHA-256: {job.fileHash}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            render={<Link href={`/transactions?importJobId=${job.id}`} />}
            nativeButton={false}
            variant="outline"
            size="sm"
          >
            <FileSpreadsheet className="size-4" />
            View Transactions
          </Button>

          {canWrite && (
            <Button
              type="button"
              size="sm"
              disabled={isReprocessBlocked || reprocessMutation.isPending}
              onClick={() => reprocessMutation.mutate(job.id)}
            >
              {reprocessMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              Reprocess
            </Button>
          )}
        </div>
      </div>

      {reprocessMutation.error ? (
        <ErrorBanner error={reprocessMutation.error} />
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Total Rows
          </p>
          <p className="text-2xl font-bold tracking-tight tabular-nums">
            {job.totalRows.toLocaleString("en-US")}
          </p>
        </div>
        <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Processed Rows
          </p>
          <p className="text-2xl font-bold tracking-tight tabular-nums text-emerald-700">
            {job.processedRows.toLocaleString("en-US")}
          </p>
        </div>
        <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Error Rows
          </p>
          <p
            className={`text-2xl font-bold tracking-tight tabular-nums ${
              job.errorRows > 0 ? "text-destructive" : "text-foreground"
            }`}
          >
            {job.errorRows.toLocaleString("en-US")}
          </p>
        </div>
        <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Source / Movement
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <StatusBadge value={job.sourceType} />
            <StatusBadge value={job.movementType} />
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-foreground">
            Normalization Progress
          </span>
          <span className="tabular-nums text-muted-foreground">
            {progressPercent}%
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              job.status === "FAILED" ? "bg-destructive" : "bg-primary"
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-border text-xs">
          <div>
            <dt className="text-muted-foreground">Storage Key</dt>
            <dd className="font-mono text-foreground mt-0.5 break-all">
              {job.storageKey}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Created At</dt>
            <dd className="text-foreground mt-0.5">
              {formatDateTime(job.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Completed At</dt>
            <dd className="text-foreground mt-0.5">
              {formatDateTime(job.completedAt)}
            </dd>
          </div>
        </dl>
      </div>

      {job.errorSummary && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg p-5 space-y-2 text-red-800"
        >
          <div className="flex items-center gap-2 font-semibold text-sm">
            <AlertCircle className="size-4" />
            Error Summary
          </div>
          <pre className="text-xs font-mono whitespace-pre-wrap overflow-x-auto bg-white/80 rounded border border-red-200 p-3">
            {typeof job.errorSummary === "string"
              ? job.errorSummary
              : JSON.stringify(job.errorSummary, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
