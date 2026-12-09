import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImportWizard } from "@/features/imports/components/import-wizard";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";

const sampleMappings = [
  {
    id: "map-1",
    name: "Bank Statement Standard",
    sourceType: "BANK_STATEMENT",
    movementType: "GENERAL",
    mappingConfig: {
      columns: {
        transactionDate: "TransactionDate",
        amount: "BankAmount",
        currencyCode: "CurrencyCode",
      },
      dateFormat: "YYYY-MM-DD",
      numberFormat: "EN_US",
    },
    createdBy: "u-1",
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  },
];

function renderWizard(onSuccess = vi.fn()) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ImportWizard open onClose={vi.fn()} onSuccess={onSuccess} />
    </QueryClientProvider>,
  );
}

describe("ImportWizard integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects unsupported file types client-side before calling the API", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(sampleMappings), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderWizard();
    await screen.findByRole("option", { name: "Bank Statement Standard" });

    const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });
    const fileInput = screen.getByLabelText(/File \(.csv or .xlsx/i);
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(
      screen.getByText(
        "Unsupported file type. Only .csv and .xlsx files are allowed.",
      ),
    ).toBeInTheDocument();
  });

  it("previews mapped/raw rows and handles 409 SHA-256 duplicate with allowDuplicate retry", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    let uploadAttempt = 0;

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        if (url.includes("/column-mappings")) {
          return new Response(JSON.stringify(sampleMappings), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url.endsWith("/imports/preview")) {
          return new Response(
            JSON.stringify({
              format: "CSV",
              headers: ["TransactionDate", "BankAmount", "CurrencyCode"],
              rawRows: [
                {
                  TransactionDate: "2025-12-07",
                  BankAmount: "71,548.47",
                  CurrencyCode: "USD",
                },
              ],
              mappedRows: [
                {
                  transactionDate: "2025-12-07",
                  amount: "71,548.47",
                  currencyCode: "USD",
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        if (url.endsWith("/imports") && init?.method === "POST") {
          uploadAttempt += 1;
          const form = init.body as FormData;
          if (uploadAttempt === 1) {
            expect(form.get("allowDuplicate")).toBeNull();
            return new Response(
              JSON.stringify({
                statusCode: 409,
                error: "Conflict",
                message: "Duplicate file hash already exists",
              }),
              { status: 409, headers: { "Content-Type": "application/json" } },
            );
          }

          expect(form.get("allowDuplicate")).toBe("true");
          return new Response(
            JSON.stringify({
              id: "job-1",
              fileName: "bank.csv",
              fileHash: "abc123",
              mimeType: "text/csv",
              storageKey: "imports/job-1/bank.csv",
              sourceType: "BANK_STATEMENT",
              movementType: "GENERAL",
              columnMappingId: "map-1",
              status: "QUEUED",
              totalRows: 0,
              processedRows: 0,
              errorRows: 0,
              errorSummary: null,
              uploadedBy: "u-1",
              createdAt: "2026-12-06T12:00:00.000Z",
              completedAt: null,
            }),
            { status: 202, headers: { "Content-Type": "application/json" } },
          );
        }

        return new Response(null, { status: 404 });
      });

    renderWizard(onSuccess);
    await screen.findByRole("option", { name: "Bank Statement Standard" });

    await user.selectOptions(
      screen.getByLabelText("Column Mapping *"),
      "map-1",
    );

    const csvFile = new File(
      ["TransactionDate,BankAmount,CurrencyCode\n2025-12-07,71548.47,USD"],
      "bank.csv",
      { type: "text/csv" },
    );
    await user.upload(screen.getByLabelText(/File \(.csv or .xlsx/i), csvFile);

    await user.click(screen.getByRole("button", { name: /Preview Mapping/i }));
    expect(await screen.findByText("71,548.47")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Start Import/i }));
    expect(
      await screen.findByText("Duplicate file detected (SHA-256)"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Re-import Anyway" }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ id: "job-1", status: "QUEUED" }),
      );
    });
    expect(fetchSpy).toHaveBeenCalled();
  });
});
