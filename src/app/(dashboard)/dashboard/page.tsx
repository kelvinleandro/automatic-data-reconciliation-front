import { Suspense } from "react";
import { ReconciliationReportView } from "@/features/reports/components/reconciliation-report-view";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 rounded-lg border border-border bg-card animate-pulse" />
      }
    >
      <ReconciliationReportView
        title="Dashboard"
        subtitle="Executive reconciliation overview with per-currency KPIs and divergence breakdown."
      />
    </Suspense>
  );
}
