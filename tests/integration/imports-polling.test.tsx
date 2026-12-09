import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ImportDetailPage from "@/app/(dashboard)/imports/[id]/page";
import { AuthProvider } from "@/features/auth/context";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { ImportJobResponse, UserRole } from "@/types/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/imports/job-1",
  useParams: () => ({ id: "job-1" }),
}));

function makeJob(overrides: Partial<ImportJobResponse> = {}): ImportJobResponse {
  return {
    id: "job-1",
    fileName: "bank-december.csv",
    fileHash: "e3b0c44298fc1c149afbf4c8996fb924",
    mimeType: "text/csv",
    storageKey: "imports/job-1/bank-december.csv",
    sourceType: "BANK_STATEMENT",
    movementType: "GENERAL",
    columnMappingId: "map-1",
    status: "NORMALIZED",
    totalRows: 100,
    processedRows: 100,
    errorRows: 0,
    errorSummary: null,
    uploadedBy: "u-1",
    createdAt: "2026-12-06T12:00:00.000Z",
    completedAt: "2026-12-06T12:01:00.000Z",
    ...overrides,
  };
}

function renderImportDetail(role: UserRole) {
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
        <ImportDetailPage />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("ImportDetailPage integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("disables Reprocess while PROCESSING and shows live polling indicator", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify(
          makeJob({ status: "PROCESSING", processedRows: 45, completedAt: null }),
        ),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    renderImportDetail("ANALYST");

    expect(await screen.findByText("bank-december.csv")).toBeInTheDocument();
    expect(screen.getByText("Live polling...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Reprocess/i })).toBeDisabled();
  });

  it("triggers POST /imports/:id/reprocess for ANALYST when NORMALIZED", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        if (init?.method === "POST" && url.endsWith("/imports/job-1/reprocess")) {
          return new Response(
            JSON.stringify(makeJob({ status: "QUEUED", processedRows: 0 })),
            { status: 202, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(JSON.stringify(makeJob({ status: "NORMALIZED" })), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      });

    renderImportDetail("ANALYST");
    expect(await screen.findByText("bank-december.csv")).toBeInTheDocument();

    const reprocessBtn = screen.getByRole("button", { name: /Reprocess/i });
    expect(reprocessBtn).toBeEnabled();
    await user.click(reprocessBtn);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "http://localhost:3000/imports/job-1/reprocess",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  it("hides Reprocess button for VIEWER", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(makeJob()), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderImportDetail("VIEWER");
    expect(await screen.findByText("bank-december.csv")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Reprocess/i }),
    ).not.toBeInTheDocument();
  });
});
