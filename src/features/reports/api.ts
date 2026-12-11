import { apiDownload, apiRequest } from "@/lib/api-client";
import type {
  ExportFormat,
  ReconciliationReportResponse,
} from "@/types/api";

export interface ReconciliationReportScope {
  runId?: string;
  periodStart?: string;
  periodEnd?: string;
}

export function getReconciliationReport(
  scope: ReconciliationReportScope,
): Promise<ReconciliationReportResponse> {
  return apiRequest<ReconciliationReportResponse>("/reports/reconciliation", {
    method: "GET",
    query: scope.runId
      ? { runId: scope.runId }
      : {
          periodStart: scope.periodStart,
          periodEnd: scope.periodEnd,
        },
  });
}

export function exportReconciliationReport(
  scope: ReconciliationReportScope,
  format: ExportFormat,
): Promise<{ blob: Blob; filename: string }> {
  const fallbackName = `reconciliation-report-${scope.runId ?? `${scope.periodStart}_${scope.periodEnd}`}.${format}`;
  return apiDownload(
    "/reports/reconciliation/export",
    {
      method: "GET",
      query: {
        ...(scope.runId
          ? { runId: scope.runId }
          : {
              periodStart: scope.periodStart,
              periodEnd: scope.periodEnd,
            }),
        format,
      },
    },
    fallbackName,
  );
}
