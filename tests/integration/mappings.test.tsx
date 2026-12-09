import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ColumnMappingsPage from "@/app/(dashboard)/mappings/page";
import { AuthProvider } from "@/features/auth/context";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { ColumnMappingResponse, UserRole } from "@/types/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/mappings",
}));

const sampleMappings: ColumnMappingResponse[] = [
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
        referenceCode: "BankReference",
      },
      dateFormat: "YYYY-MM-DD",
      numberFormat: "EN_US",
    },
    createdBy: "user-1",
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  },
];

function renderMappingsPage(role: UserRole) {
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
        <ColumnMappingsPage />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("ColumnMappingsPage integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("hides create, edit, and delete controls for VIEWER", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(sampleMappings), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderMappingsPage("VIEWER");

    expect(
      await screen.findByText("Bank Statement Standard"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /New Mapping/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Edit Bank Statement Standard/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Delete Bank Statement Standard/i }),
    ).not.toBeInTheDocument();
  });

  it("validates required column headers and creates a new mapping for ANALYST", async () => {
    const user = userEvent.setup();
    const mappings = [...sampleMappings];

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        const method = init?.method ?? "GET";

        if (method === "GET" && url.includes("/column-mappings")) {
          return new Response(JSON.stringify(mappings), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }

        if (method === "POST" && url.endsWith("/column-mappings")) {
          const body = JSON.parse(String(init?.body));
          const created: ColumnMappingResponse = {
            id: "map-2",
            ...body,
            createdBy: "u-1",
            createdAt: "2026-12-07T12:00:00.000Z",
            updatedAt: "2026-12-07T12:00:00.000Z",
          };
          mappings.push(created);
          return new Response(JSON.stringify(created), {
            status: 201,
            headers: { "Content-Type": "application/json" },
          });
        }

        return new Response(null, { status: 404 });
      });

    renderMappingsPage("ANALYST");
    expect(
      await screen.findByText("Bank Statement Standard"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /New Mapping/i }));
    await user.click(screen.getByRole("button", { name: "Create Mapping" }));

    expect(
      await screen.findByText("Transaction Date column header is required"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Amount column header is required"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Currency Code column header is required"),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Template Name *"), "ERP Report V1");
    await user.type(screen.getByLabelText("Transaction Date *"), "DocDate");
    await user.type(screen.getByLabelText("Amount *"), "NetAmount");
    await user.type(screen.getByLabelText("Currency Code *"), "Curr");
    await user.click(screen.getByRole("button", { name: "Create Mapping" }));

    expect(await screen.findByText("ERP Report V1")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://localhost:3000/column-mappings",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("allows editing and deleting an existing mapping", async () => {
    const user = userEvent.setup();
    let mappings = [...sampleMappings];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (method === "GET") {
        return new Response(JSON.stringify(mappings), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (method === "PATCH" && url.endsWith("/column-mappings/map-1")) {
        const body = JSON.parse(String(init?.body));
        mappings = [{ ...mappings[0], ...body }];
        return new Response(JSON.stringify(mappings[0]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (method === "DELETE" && url.endsWith("/column-mappings/map-1")) {
        mappings = [];
        return new Response(null, { status: 204 });
      }

      return new Response(null, { status: 404 });
    });

    renderMappingsPage("ADMIN");
    expect(
      await screen.findByText("Bank Statement Standard"),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Edit Bank Statement Standard" }),
    );
    const nameInput = screen.getByLabelText("Template Name *");
    await user.clear(nameInput);
    await user.type(nameInput, "Bank Statement Updated");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(
      await screen.findByText("Bank Statement Updated"),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Delete Bank Statement Updated" }),
    );
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(screen.getByText("No column mappings found")).toBeInTheDocument();
    });
  });
});
