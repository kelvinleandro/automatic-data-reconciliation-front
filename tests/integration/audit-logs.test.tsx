import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AuditLogsPage from "@/app/(dashboard)/audit-logs/page";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { AuditLogResponse } from "@/types/api";

const sampleLogs: AuditLogResponse[] = [
  {
    id: "audit-1",
    actorUserId: "user-12345678",
    action: "DIVERGENCE_RESOLVED",
    entityType: "DIVERGENCE",
    entityId: "div-9876543210",
    metadata: { justification: "Confirmed wire fee" },
    createdAt: "2026-12-06T12:00:00.000Z",
  },
];

describe("AuditLogsPage integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders audit events, filters by entityType, and opens detail drawer", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response(
        JSON.stringify({
          items: sampleLogs,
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
        <AuditLogsPage />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("DIVERGENCE_RESOLVED")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Filter by entity type"), "DIVERGENCE");

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenLastCalledWith(
        expect.stringContaining("entityType=DIVERGENCE"),
        expect.anything(),
      );
    });

    await user.click(screen.getByText("DIVERGENCE_RESOLVED"));
    expect(
      await screen.findByRole("dialog", { name: "Audit Event Details" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Confirmed wire fee/i)).toBeInTheDocument();
  });
});
