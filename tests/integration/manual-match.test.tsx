import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ManualMatchDialog } from "@/features/divergences/components/manual-match-dialog";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { NormalizedTransactionResponse } from "@/types/api";

function makeTx(
  id: string,
  sourceType: "BANK_STATEMENT" | "FINANCIAL_REPORT",
  amountCents: string,
  currencyCode: string,
  ref: string,
): NormalizedTransactionResponse {
  return {
    id,
    importJobId: "job-1",
    rowNumber: 1,
    sourceType,
    movementType: "GENERAL",
    externalId: ref,
    transactionDate: "2025-12-07",
    clearingDate: null,
    referenceCode: ref,
    referenceCodeNormalized: ref,
    currencyCode,
    amountCents,
    direction: "UNKNOWN",
    counterpartyOriginal: `Party ${ref}`,
    counterpartyNormalized: `PARTY ${ref}`,
    descriptionOriginal: null,
    descriptionNormalized: null,
    fingerprint: `fp-${id}`,
    createdAt: "2026-12-06T12:00:00.000Z",
  };
}

const bankTxs = [
  makeTx("bank-1", "BANK_STATEMENT", "100000", "USD", "BNK-1"),
  makeTx("bank-2", "BANK_STATEMENT", "50000", "BRL", "BNK-2"),
];

const erpTxs = [
  makeTx("erp-1", "FINANCIAL_REPORT", "60000", "USD", "ERP-1"),
  makeTx("erp-2", "FINANCIAL_REPORT", "40000", "USD", "ERP-2"),
];

function renderManualMatch(onClose = vi.fn()) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ManualMatchDialog open onClose={onClose} defaultRunId="run-1" />
    </QueryClientProvider>,
  );
}

describe("ManualMatchDialog integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("blocks M:N selection, warns on cross-currency, and submits valid 1:N match", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        if (url.includes("sourceType=BANK_STATEMENT")) {
          return new Response(
            JSON.stringify({
              items: bankTxs,
              total: bankTxs.length,
              page: 1,
              limit: 20,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        if (url.includes("sourceType=FINANCIAL_REPORT")) {
          return new Response(
            JSON.stringify({
              items: erpTxs,
              total: erpTxs.length,
              page: 1,
              limit: 20,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        if (
          url.endsWith("/divergences/manual-match") &&
          init?.method === "POST"
        ) {
          return new Response(
            JSON.stringify({
              matchId: "m-1",
              cardinality: "ONE_TO_MANY",
              status: "MANUAL_MATCHED",
              crossCurrency: false,
              amountVarianceCents: "0",
              amountVariancePercent: 0,
              bankTransactionIds: ["bank-1"],
              financialTransactionIds: ["erp-1", "erp-2"],
            }),
            { status: 201, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(null, { status: 404 });
      });

    renderManualMatch(onClose);

    await screen.findByText("BNK-1");
    await screen.findByText("ERP-1");

    const checkboxes = screen.getAllByRole("checkbox");
    // Select 2 bank (USD + BRL) and 2 ERP (USD) -> triggers both M:N error & cross-currency warning
    await user.click(checkboxes[0]); // bank-1 (USD)
    await user.click(checkboxes[1]); // bank-2 (BRL)
    await user.click(checkboxes[2]); // erp-1 (USD)
    await user.click(checkboxes[3]); // erp-2 (USD)

    expect(
      screen.getByText(/Many-to-many \(M:N\) matching is not allowed/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Cross-currency match detected/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Create Manual Match/i }),
    ).toBeDisabled();

    // Uncheck bank-2 -> now valid 1:N (USD homogeneous)
    await user.click(checkboxes[1]);
    expect(
      screen.queryByText(/Many-to-many \(M:N\) matching is not allowed/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Bank Subtotal:/i)).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Justification/i),
      "Single wire settling two ERP invoices",
    );
    await user.click(
      screen.getByRole("button", { name: /Create Manual Match/i }),
    );

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://localhost:3000/divergences/manual-match",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("handles 409 Conflict when a transaction already belongs to an active match", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("sourceType=BANK_STATEMENT")) {
        return new Response(
          JSON.stringify({ items: [bankTxs[0]], total: 1, page: 1, limit: 20 }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("sourceType=FINANCIAL_REPORT")) {
        return new Response(
          JSON.stringify({ items: [erpTxs[0]], total: 1, page: 1, limit: 20 }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (
        url.endsWith("/divergences/manual-match") &&
        init?.method === "POST"
      ) {
        return new Response(
          JSON.stringify({
            statusCode: 409,
            error: "Conflict",
            message: "Transaction bank-1 already belongs to an active match",
          }),
          { status: 409, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 404 });
    });

    renderManualMatch();
    await screen.findByText("BNK-1");
    await screen.findByText("ERP-1");

    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[0]);
    await user.click(checkboxes[1]);
    await user.type(
      screen.getByLabelText(/Justification/i),
      "Manual reconciliation",
    );
    await user.click(
      screen.getByRole("button", { name: /Create Manual Match/i }),
    );

    expect(
      await screen.findByText(
        "Transaction bank-1 already belongs to an active match",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Refresh Candidates/i }),
    ).toBeInTheDocument();
  });
});
