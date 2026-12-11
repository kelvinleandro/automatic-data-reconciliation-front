"use client";

import { BarChart3, Download, FileSpreadsheet, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { formatEnumLabel } from "@/components/ui/status-badge";
import { useReconciliationRuns } from "@/features/reconciliation/hooks";
import { exportReconciliationReport } from "@/features/reports/api";
import { useReconciliationReport } from "@/features/reports/hooks";
import { formatIsoDate } from "@/lib/dates";
import { formatCents, formatPercent } from "@/lib/money";
import type { ExportFormat } from "@/types/api";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const INPUT_CLASS =
  "h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface ReconciliationReportViewProps {
  title: string;
  subtitle: string;
}

export function ReconciliationReportView({
  title,
  subtitle,
}: ReconciliationReportViewProps) {
  const searchParams = useSearchParams();
  const initialRunId = searchParams.get("runId") ?? "";

  const [scopeMode, setScopeMode] = useState<"run" | "period">("run");
  const [selectedRunId, setSelectedRunId] = useState(initialRunId);
  const [periodStart, setPeriodStart] = useState("2025-12-01");
  const [periodEnd, setPeriodEnd] = useState("2025-12-31");
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(
    null,
  );
  const [exportError, setExportError] = useState<unknown>(null);

  const { data: runsData } = useReconciliationRuns({
    status: "COMPLETED",
    page: 1,
    limit: 50,
  });

  const completedRuns = useMemo(
    () => runsData?.items ?? [],
    [runsData?.items],
  );
  const effectiveRunId = selectedRunId || completedRuns[0]?.id || "";

  const activeScope = useMemo(
    () =>
      scopeMode === "run"
        ? { runId: effectiveRunId || undefined }
        : { periodStart, periodEnd },
    [effectiveRunId, periodEnd, periodStart, scopeMode],
  );

  const { data: report, isLoading, error } = useReconciliationReport(activeScope);

  const typeChartData = useMemo(() => {
    if (!report) return [];
    return Object.entries(report.divergencesByType)
      .filter(([, count]) => typeof count === "number" && count > 0)
      .map(([type, count]) => ({
        name: formatEnumLabel(type),
        count: count as number,
      }));
  }, [report]);

  const statusChartData = useMemo(() => {
    if (!report) return [];
    return Object.entries(report.divergencesByStatus)
      .filter(([, count]) => typeof count === "number" && count > 0)
      .map(([status, count]) => ({
        name: formatEnumLabel(status),
        value: count as number,
      }));
  }, [report]);

  const canExport = Boolean(
    scopeMode === "run" ? effectiveRunId : periodStart && periodEnd,
  );

  async function handleExport(format: ExportFormat) {
    if (!canExport) return;
    setExportError(null);
    setExportingFormat(format);
    try {
      const { blob, filename } = await exportReconciliationReport(
        activeScope,
        format,
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err);
    } finally {
      setExportingFormat(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canExport || exportingFormat !== null}
            onClick={() => void handleExport("csv")}
          >
            {exportingFormat === "csv" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            Export CSV
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!canExport || exportingFormat !== null}
            onClick={() => void handleExport("xlsx")}
          >
            {exportingFormat === "xlsx" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="size-4" />
            )}
            Export XLSX
          </Button>
        </div>
      </div>

      {/* Scope Selector */}
      <div className="bg-card border border-border rounded-lg shadow-xs p-4 flex flex-wrap items-center gap-4">
        <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setScopeMode("run")}
            className={`rounded px-3 py-1.5 font-medium transition-colors ${
              scopeMode === "run"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            By Run
          </button>
          <button
            type="button"
            onClick={() => setScopeMode("period")}
            className={`rounded px-3 py-1.5 font-medium transition-colors ${
              scopeMode === "period"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            By Period
          </button>
        </div>

        {scopeMode === "run" ? (
          <select
            aria-label="Select reconciliation run"
            value={effectiveRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className={`${INPUT_CLASS} min-w-[260px]`}
          >
            {completedRuns.length === 0 && !effectiveRunId ? (
              <option value="">No completed runs available</option>
            ) : (
              <>
                {effectiveRunId &&
                  !completedRuns.some((r) => r.id === effectiveRunId) && (
                    <option value={effectiveRunId}>
                      Run #{effectiveRunId.slice(0, 8)}
                    </option>
                  )}
                {completedRuns.map((run) => (
                  <option key={run.id} value={run.id}>
                    Run #{run.id.slice(0, 8)} ({formatIsoDate(run.periodStart)}{" "}
                    – {formatIsoDate(run.periodEnd)})
                  </option>
                ))}
              </>
            )}
          </select>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="Report period start"
              type="date"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className={INPUT_CLASS}
            />
            <span className="text-xs text-muted-foreground">to</span>
            <input
              aria-label="Report period end"
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        )}
      </div>

      {exportError ? <ErrorBanner error={exportError} /> : null}
      {error ? <ErrorBanner error={error} /> : null}

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-24 rounded-lg border border-border bg-card animate-pulse"
              />
            ))}
          </div>
          <div className="h-56 rounded-lg border border-border bg-card animate-pulse" />
        </div>
      ) : !report ? (
        <div className="bg-card border border-border rounded-lg shadow-xs p-12 text-center space-y-2">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <BarChart3 className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            Select a completed run or date period
          </h3>
          <p className="text-xs text-muted-foreground">
            Reconciliation KPIs and per-currency totals will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* Global KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Reconciliation Rate
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums text-primary">
                {formatPercent(report.totals.reconciliationRatePercent)}
              </p>
            </div>
            <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Total Reconciled
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {report.totals.totalReconciledMatches.toLocaleString("en-US")}
              </p>
            </div>
            <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Auto-Matched
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums text-emerald-700">
                {report.totals.autoMatchedCount.toLocaleString("en-US")}
              </p>
            </div>
            <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Manual-Matched
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums text-violet-700">
                {report.totals.manualMatchedCount.toLocaleString("en-US")}
              </p>
            </div>
            <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Total Divergences
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums text-destructive">
                {report.totals.totalDivergences.toLocaleString("en-US")}
              </p>
            </div>
          </div>

          {/* Strictly Per-Currency Breakdown */}
          <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Totals by Currency
                </h2>
                <p className="text-xs text-muted-foreground">
                  Monetary amounts are strictly segregated per ISO 4217 currency
                  code and never aggregated across currencies.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-muted/50 border-b border-border text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3">Currency</th>
                    <th className="px-4 py-3 text-right">Bank Tx</th>
                    <th className="px-4 py-3 text-right">ERP Tx</th>
                    <th className="px-4 py-3 text-right">Bank Total</th>
                    <th className="px-4 py-3 text-right">Financial Total</th>
                    <th className="px-4 py-3 text-right">Reconciled Bank</th>
                    <th className="px-4 py-3 text-right">Reconciled ERP</th>
                    <th className="px-4 py-3 text-right">Pending Difference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 text-sm">
                  {report.byCurrency.map((row) => (
                    <tr
                      key={row.currencyCode}
                      className="hover:bg-muted/40 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-foreground">
                        {row.currencyCode}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {row.bankTransactionCount.toLocaleString("en-US")}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {row.financialTransactionCount.toLocaleString("en-US")}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">
                        {formatCents(row.bankTotalCents, row.currencyCode)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">
                        {formatCents(row.financialTotalCents, row.currencyCode)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-emerald-700">
                        {formatCents(row.reconciledBankCents, row.currencyCode)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-emerald-700">
                        {formatCents(
                          row.reconciledFinancialCents,
                          row.currencyCode,
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-amber-800">
                        {formatCents(
                          row.pendingDifferenceCents,
                          row.currencyCode,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-4">
              <h2 className="text-base font-semibold text-foreground">
                Divergences by Type
              </h2>
              {typeChartData.length === 0 ? (
                <p className="text-xs text-muted-foreground py-8 text-center">
                  No divergences recorded for this scope.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={typeChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 24, bottom: 4 }}
                    >
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={140}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip />
                      <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                        {typeChartData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-4">
              <h2 className="text-base font-semibold text-foreground">
                Divergences by Status
              </h2>
              {statusChartData.length === 0 ? (
                <p className="text-xs text-muted-foreground py-8 text-center">
                  No divergences recorded for this scope.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={56}
                        outerRadius={88}
                        paddingAngle={2}
                      >
                        {statusChartData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
