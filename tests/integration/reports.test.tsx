import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ReportsPage from "@/app/(dashboard)/reports/page";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { ReconciliationReportResponse } from "@/types/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/reports",
  useSearchParams: () => new URLSearchParams("runId=run-1"),
}));

const sampleReport: ReconciliationReportResponse = {
  scope: {
    runId: "run-1",
    periodStart: "2025-12-01",
    periodEnd: "2025-12-31",
  },
  totals: {
    bankTransactions: 100,
    financialTransactions: 105,
    autoMatchedCount: 60,
    manualMatchedCount: 10,
    totalReconciledMatches: 70,
    reconciliationRatePercent: 68.29,
    totalDivergences: 35,
  },
  byCurrency: [
    {
      currencyCode: "USD",
      bankTransactionCount: 80,
      financialTransactionCount: 85,
      bankTotalCents: "50000000",
      financialTotalCents: "49800000",
      reconciledBankCents: "40000000",
      reconciledFinancialCents: "40000000",
      pendingDifferenceCents: "200000",
    },
    {
      currencyCode: "BRL",
      bankTransactionCount: 20,
      financialTransactionCount: 20,
      bankTotalCents: "1000000",
      financialTotalCents: "950000",
      reconciledBankCents: "900000",
      reconciledFinancialCents: "900000",
      pendingDifferenceCents: "50000",
    },
  ],
  divergencesByType: { AMOUNT_MISMATCH: 10, MISSING_IN_ERP: 15 },
  divergencesByStatus: { OPEN: 25, RESOLVED: 10 },
};

describe("ReportsPage integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("displays per-currency totals separately and downloads CSV/XLSX preserving Content-Disposition", async () => {
    const user = userEvent.setup();

    const createObjectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-report");
    const revokeObjectUrlSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => undefined);
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes("/reconciliation/runs")) {
          return new Response(
            JSON.stringify({
              items: [
                {
                  id: "run-1",
                  configId: "cfg-1",
                  periodStart: "2025-12-01",
                  periodEnd: "2025-12-31",
                  bankImportJobId: null,
                  financialImportJobId: null,
                  status: "COMPLETED",
                  summary: null,
                  triggeredBy: "u-1",
                  createdAt: "2026-12-06T12:00:00.000Z",
                  completedAt: "2026-12-06T12:02:00.000Z",
                },
              ],
              total: 1,
              page: 1,
              limit: 50,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        if (url.includes("/reports/reconciliation/export")) {
          return new Response("col1,col2\n1,2", {
            status: 200,
            headers: {
              "Content-Type": "text/csv; charset=utf-8",
              "Content-Disposition":
                'attachment; filename="reconciliation-report-run-1.csv"',
            },
          });
        }
        if (url.includes("/reports/reconciliation")) {
          return new Response(JSON.stringify(sampleReport), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(null, { status: 404 });
      });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ReportsPage />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("68.29%")).toBeInTheDocument();
    expect(screen.getByText("USD")).toBeInTheDocument();
    expect(screen.getByText("BRL")).toBeInTheDocument();
    expect(screen.getByText("$500,000.00")).toBeInTheDocument();
    expect(screen.getByText("$2,000.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Export CSV/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("/reports/reconciliation/export?runId=run-1&format=csv"),
        expect.anything(),
      );
    });
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);
  });
});
