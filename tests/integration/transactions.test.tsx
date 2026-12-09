import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TransactionsPage from "@/app/(dashboard)/transactions/page";
import { fetchTransactionsByIds } from "@/features/transactions/api";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { NormalizedTransactionResponse } from "@/types/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/transactions",
  useSearchParams: () => new URLSearchParams(),
}));

const sampleTx: NormalizedTransactionResponse = {
  id: "tx-1",
  importJobId: "job-1",
  rowNumber: 2,
  sourceType: "BANK_STATEMENT",
  movementType: "GENERAL",
  externalId: "BNK00000006",
  transactionDate: "2025-12-07",
  clearingDate: "2025-12-07",
  referenceCode: "REF-2023-3",
  referenceCodeNormalized: "REF-2023-3",
  currencyCode: "USD",
  amountCents: "7154847",
  direction: "UNKNOWN",
  counterpartyOriginal: "Gardner, Robinson and Lawrence",
  counterpartyNormalized: "GARDNER, ROBINSON AND LAWRENCE",
  descriptionOriginal: "CHK REF-2023-3 Gardner, Robinson an",
  descriptionNormalized: "CHK REF-2023-3 GARDNER, ROBINSON AN",
  fingerprint: "sha256-abc",
  createdAt: "2026-12-06T12:00:00.000Z",
};

describe("Transactions module integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders formatted transactions, applies unmatched=true filter, and opens detail drawer", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response(
        JSON.stringify({
          items: [sampleTx],
          total: 1,
          page: 1,
          limit: 20,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <TransactionsPage />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("$71,548.47")).toBeInTheDocument();
    expect(screen.getByText("REF-2023-3")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText("Filter by match status"),
      "true",
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenLastCalledWith(
        expect.stringContaining("unmatched=true"),
        expect.anything(),
      );
    });

    await user.click(screen.getByText("Gardner, Robinson and Lawrence"));
    expect(
      await screen.findByRole("dialog", { name: "Transaction Details" }),
    ).toBeInTheDocument();
    expect(screen.getByText("sha256-abc")).toBeInTheDocument();
  });

  it("deduplicates and chunks fetchTransactionsByIds into batches of 100 UUIDs", async () => {
    const ids = Array.from({ length: 125 }, (_, i) => `tx-${i}`);
    ids.push("tx-0", "tx-1"); // duplicates

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = new URL(String(input));
        const requested = (url.searchParams.get("ids") ?? "").split(",");
        return new Response(
          JSON.stringify({
            items: requested.map((id) => ({ ...sampleTx, id })),
            total: requested.length,
            page: 1,
            limit: requested.length,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      });

    const resultMap = await fetchTransactionsByIds(ids);

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(resultMap.size).toBe(125);
    expect(resultMap.get("tx-124")?.id).toBe("tx-124");
  });
});
