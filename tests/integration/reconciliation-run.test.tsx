import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ReconciliationRunDetailPage from "@/app/(dashboard)/reconciliation/[id]/page";
import ReconciliationRunsPage from "@/app/(dashboard)/reconciliation/page";
import { AuthProvider } from "@/features/auth/context";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type {
  NormalizedTransactionResponse,
  ReconciliationMatchResponse,
  ReconciliationRunResponse,
  UserRole,
} from "@/types/api";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: pushMock }),
  usePathname: () => "/reconciliation/run-1",
  useParams: () => ({ id: "run-1" }),
}));

const sampleRun: ReconciliationRunResponse = {
  id: "run-1",
  configId: "cfg-1",
  periodStart: "2025-12-01",
  periodEnd: "2025-12-31",
  bankImportJobId: null,
  financialImportJobId: null,
  status: "COMPLETED",
  summary: {
    autoMatchedCount: 60,
    suggestedCount: 8,
    divergencesCreated: 12,
  },
  triggeredBy: "u-1",
  createdAt: "2026-12-06T12:00:00.000Z",
  completedAt: "2026-12-06T12:02:00.000Z",
};

const sampleMatches: ReconciliationMatchResponse[] = [
  {
    id: "match-1",
    runId: "run-1",
    cardinality: "ONE_TO_ONE",
    matchType: "NEAR_AMOUNT",
    status: "SUGGESTED",
    confidenceScore: 77,
    amountVarianceCents: "60450",
    amountVariancePercent: 0.84,
    dateVarianceDays: 0,
    matchedRules: ["REFERENCE_EXACT", "AMOUNT_WITHIN_TOLERANCE"],
    decidedBy: null,
    justification: null,
    items: [
      {
        id: "mi-1",
        transactionId: "tx-bank-1",
        side: "BANK_STATEMENT",
        isActive: true,
      },
      {
        id: "mi-2",
        transactionId: "tx-erp-1",
        side: "FINANCIAL_REPORT",
        isActive: true,
      },
    ],
    createdAt: "2026-12-06T12:01:00.000Z",
    updatedAt: "2026-12-06T12:01:00.000Z",
  },
  {
    id: "match-2",
    runId: "run-1",
    cardinality: "ONE_TO_ONE",
    matchType: "CURRENCY_MISMATCH",
    status: "SUGGESTED",
    confidenceScore: 60,
    amountVarianceCents: null,
    amountVariancePercent: null,
    dateVarianceDays: 1,
    matchedRules: ["REFERENCE_EXACT"],
    decidedBy: null,
    justification: null,
    items: [
      {
        id: "mi-3",
        transactionId: "tx-bank-2",
        side: "BANK_STATEMENT",
        isActive: true,
      },
      {
        id: "mi-4",
        transactionId: "tx-erp-2",
        side: "FINANCIAL_REPORT",
        isActive: true,
      },
    ],
    createdAt: "2026-12-06T12:01:00.000Z",
    updatedAt: "2026-12-06T12:01:00.000Z",
  },
];

const sampleTxs: NormalizedTransactionResponse[] = [
  {
    id: "tx-bank-1",
    importJobId: "job-1",
    rowNumber: 1,
    sourceType: "BANK_STATEMENT",
    movementType: "GENERAL",
    externalId: "BNK-001",
    transactionDate: "2025-12-07",
    clearingDate: "2025-12-07",
    referenceCode: "REF-100",
    referenceCodeNormalized: "REF-100",
    currencyCode: "USD",
    amountCents: "7154847",
    direction: "UNKNOWN",
    counterpartyOriginal: "Acme Bank Wire",
    counterpartyNormalized: "ACME BANK WIRE",
    descriptionOriginal: null,
    descriptionNormalized: null,
    fingerprint: "fp-1",
    createdAt: "2026-12-06T12:00:00.000Z",
  },
  {
    id: "tx-erp-1",
    importJobId: "job-2",
    rowNumber: 1,
    sourceType: "FINANCIAL_REPORT",
    movementType: "GENERAL",
    externalId: "ERP-001",
    transactionDate: "2025-12-07",
    clearingDate: null,
    referenceCode: "REF-100",
    referenceCodeNormalized: "REF-100",
    currencyCode: "USD",
    amountCents: "7094397",
    direction: "UNKNOWN",
    counterpartyOriginal: "Acme ERP Invoice",
    counterpartyNormalized: "ACME ERP INVOICE",
    descriptionOriginal: null,
    descriptionNormalized: null,
    fingerprint: "fp-2",
    createdAt: "2026-12-06T12:00:00.000Z",
  },
];

function renderWithAuth(ui: React.ReactNode, role: UserRole = "ANALYST") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        skipInitialRefresh
        initialUser={{
          id: "u-1",
          name: "Test User",
          email: "test@company.com",
          role,
          isActive: true,
          createdAt: "2026-12-06T12:00:00.000Z",
          updatedAt: "2026-12-06T12:00:00.000Z",
        }}
      >
        {ui}
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("Reconciliation runs & matches integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
    pushMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates periodStart <= periodEnd when triggering a new run", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/reconciliation/runs") && init?.method === "POST") {
        return new Response(
          JSON.stringify({ ...sampleRun, id: "run-new", status: "QUEUED" }),
          { status: 202, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/reconciliation/runs")) {
        return new Response(
          JSON.stringify({ items: [sampleRun], total: 1, page: 1, limit: 20 }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/reconciliation/configs")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/imports")) {
        return new Response(
          JSON.stringify({ items: [], total: 0, page: 1, limit: 50 }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 404 });
    });

    renderWithAuth(<ReconciliationRunsPage />, "ANALYST");
    await screen.findByText(/Dec 01, 2025/i);

    await user.click(
      screen.getByRole("button", { name: /Run Reconciliation/i }),
    );
    await user.type(screen.getByLabelText("Period Start *"), "2025-12-31");
    await user.type(screen.getByLabelText("Period End *"), "2025-12-01");
    await user.click(screen.getByRole("button", { name: /Start Run/i }));

    expect(
      await screen.findByText("End date must be on or after start date"),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Period Start *"));
    await user.type(screen.getByLabelText("Period Start *"), "2025-12-01");
    await user.clear(screen.getByLabelText("Period End *"));
    await user.type(screen.getByLabelText("Period End *"), "2025-12-31");
    await user.click(screen.getByRole("button", { name: /Start Run/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/reconciliation/run-new");
    });
  });

  it("hydrates match transactions via GET /transactions?ids=... and displays N/A (Cross-currency)", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/reconciliation/runs/run-1")) {
        return new Response(JSON.stringify(sampleRun), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/reconciliation/runs/run-1/matches")) {
        return new Response(
          JSON.stringify({
            items: sampleMatches,
            total: 2,
            page: 1,
            limit: 20,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/transactions?")) {
        return new Response(
          JSON.stringify({
            items: sampleTxs,
            total: sampleTxs.length,
            page: 1,
            limit: sampleTxs.length,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 404 });
    });

    renderWithAuth(<ReconciliationRunDetailPage />, "VIEWER");

    expect(await screen.findByText("60")).toBeInTheDocument();
    expect(await screen.findByText("$71,548.47")).toBeInTheDocument();
    expect(screen.getByText("Acme Bank Wire")).toBeInTheDocument();
    expect(screen.getByText("Acme ERP Invoice")).toBeInTheDocument();
    expect(screen.getByText("$604.50")).toBeInTheDocument();
    expect(screen.getByText("N/A (Cross-currency)")).toBeInTheDocument();
  });
});
