"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getReconciliationReport,
  type ReconciliationReportScope,
} from "@/features/reports/api";

export const reportKeys = {
  all: ["reports"] as const,
  reconciliation: (scope: ReconciliationReportScope) =>
    [...reportKeys.all, "reconciliation", scope] as const,
};

export function useReconciliationReport(scope: ReconciliationReportScope) {
  const isValidScope = Boolean(
    scope.runId || (scope.periodStart && scope.periodEnd),
  );

  return useQuery({
    queryKey: reportKeys.reconciliation(scope),
    queryFn: () => getReconciliationReport(scope),
    enabled: isValidScope,
  });
}
