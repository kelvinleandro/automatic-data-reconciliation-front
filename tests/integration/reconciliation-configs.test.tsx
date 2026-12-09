import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ReconciliationConfigsPage from "@/app/(dashboard)/settings/reconciliation-configs/page";
import { AuthProvider } from "@/features/auth/context";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { ReconciliationConfigResponse, UserRole } from "@/types/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/settings/reconciliation-configs",
}));

const sampleConfigs: ReconciliationConfigResponse[] = [
  {
    id: "cfg-1",
    name: "Tight Tolerance V1",
    autoMatchThreshold: 85,
    suggestionThreshold: 55,
    amountTolerancePercent: 2,
    dateWindowDays: 1,
    enableOneToMany: true,
    maxAggregateGroupSize: 3,
    isActive: true,
    rulesWeights: {
      referenceExact: 35,
      amountExact: 35,
      amountWithinTolerance: 22,
      dateExact: 20,
      dateWithinWindow: 12,
      counterpartySimilarity: 5,
      descriptionSimilarity: 5,
    },
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  },
];

function renderConfigsPage(role: UserRole) {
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
        <ReconciliationConfigsPage />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("ReconciliationConfigsPage integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders read-only list for ANALYST without create or edit buttons", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(sampleConfigs), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderConfigsPage("ANALYST");

    expect(await screen.findByText("Tight Tolerance V1")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /New Configuration/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Edit/i }),
    ).not.toBeInTheDocument();
  });

  it("validates suggestionThreshold <= autoMatchThreshold and shows atomic activation notice for ADMIN", async () => {
    const user = userEvent.setup();
    const configs = [...sampleConfigs];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (method === "GET") {
        return new Response(JSON.stringify(configs), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (method === "POST" && url.endsWith("/reconciliation/configs")) {
        const body = JSON.parse(String(init?.body));
        const created: ReconciliationConfigResponse = {
          id: "cfg-2",
          ...body,
          createdAt: "2026-12-07T12:00:00.000Z",
          updatedAt: "2026-12-07T12:00:00.000Z",
        };
        configs.unshift(created);
        return new Response(JSON.stringify(created), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(null, { status: 404 });
    });

    renderConfigsPage("ADMIN");
    expect(await screen.findByText("Tight Tolerance V1")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /New Configuration/i }),
    );

    const nameInput = screen.getByLabelText("Configuration Name *");
    const autoInput = screen.getByLabelText("Auto-Match Threshold (0–100) *");
    const suggestionInput = screen.getByLabelText(
      "Suggestion Threshold (0–100) *",
    );

    await user.type(nameInput, "Relaxed V2");
    await user.clear(autoInput);
    await user.type(autoInput, "70");
    await user.clear(suggestionInput);
    await user.type(suggestionInput, "80");

    await user.click(
      screen.getByRole("button", { name: "Create Configuration" }),
    );

    expect(
      await screen.findByText(
        "Suggestion threshold must be less than or equal to auto-match threshold",
      ),
    ).toBeInTheDocument();

    // Fix threshold and toggle isActive to verify atomic notice
    await user.clear(suggestionInput);
    await user.type(suggestionInput, "60");
    await user.click(screen.getByLabelText("Set as active configuration"));

    expect(
      screen.getByText(/atomically deactivate the currently active/i),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Create Configuration" }),
    );

    expect(await screen.findByText("Relaxed V2")).toBeInTheDocument();
  });
});
