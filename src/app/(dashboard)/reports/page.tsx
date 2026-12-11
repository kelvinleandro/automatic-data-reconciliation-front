import { Suspense } from "react";
import { ReconciliationReportView } from "@/features/reports/components/reconciliation-report-view";

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 rounded-lg border border-border bg-card animate-pulse" />
      }
    >
      <ReconciliationReportView
        title="Reconciliation Reports"
        subtitle="Inspect per-currency totals by run or date period and export detailed CSV/XLSX reports."
      />
    </Suspense>
  );
}
