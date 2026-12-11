import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DivergenceDetailPage from "@/app/(dashboard)/divergences/[id]/page";
import { AuthProvider } from "@/features/auth/context";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { DivergenceResponse, UserResponse, UserRole } from "@/types/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/divergences/div-1",
  useParams: () => ({ id: "div-1" }),
}));

const sampleDivergence: DivergenceResponse = {
  id: "div-1",
  runId: "run-1",
  matchId: "match-1",
  primaryTransactionId: "tx-1",
  type: "AMOUNT_MISMATCH",
  status: "OPEN",
  assignedTo: null,
  justification: null,
  resolvedBy: null,
  resolvedAt: null,
  createdAt: "2026-12-06T12:00:00.000Z",
  updatedAt: "2026-12-06T12:00:00.000Z",
};

const sampleUsers: UserResponse[] = [
  {
    id: "u-admin",
    name: "Admin User",
    email: "admin@company.com",
    role: "ADMIN",
    isActive: true,
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  },
  {
    id: "u-analyst",
    name: "Jane Analyst",
    email: "jane@company.com",
    role: "ANALYST",
    isActive: true,
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  },
];

function renderDivergenceDetail(role: UserRole, userId = "u-analyst") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        skipInitialRefresh
        initialUser={{
          id: userId,
          name: `${role} User`,
          email: `${role.toLowerCase()}@company.com`,
          role,
          isActive: true,
          createdAt: "2026-12-06T12:00:00.000Z",
          updatedAt: "2026-12-06T12:00:00.000Z",
        }}
      >
        <DivergenceDetailPage />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("DivergenceDetailPage resolution integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows Assign to me for ANALYST without calling GET /users and confirms suggestion with justification", async () => {
    const user = userEvent.setup();
    let currentDiv = { ...sampleDivergence };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        const method = init?.method ?? "GET";

        if (url.endsWith("/users")) {
          throw new Error("ANALYST must never call GET /users");
        }
        if (url.endsWith("/divergences/div-1") && method === "GET") {
          return new Response(JSON.stringify(currentDiv), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url.includes("/transactions?")) {
          return new Response(
            JSON.stringify({ items: [], total: 0, page: 1, limit: 1 }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        if (url.endsWith("/divergences/div-1/assign") && method === "PATCH") {
          currentDiv = {
            ...currentDiv,
            assignedTo: "u-analyst",
            status: "IN_REVIEW",
          };
          return new Response(JSON.stringify(currentDiv), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (
          url.endsWith("/divergences/div-1/confirm-suggestion") &&
          method === "POST"
        ) {
          const body = JSON.parse(String(init?.body));
          currentDiv = {
            ...currentDiv,
            status: "RESOLVED",
            justification: body.justification,
          };
          return new Response(JSON.stringify(currentDiv), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }

        return new Response(null, { status: 404 });
      });

    renderDivergenceDetail("ANALYST", "u-analyst");

    const assignBtn = await screen.findByRole("button", {
      name: "Assign to me",
    });
    await user.click(assignBtn);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Assigned to you" }),
      ).toBeDisabled();
    });

    // Enforce justification >= 3 chars on Confirm Suggestion
    await user.click(
      screen.getByRole("button", { name: /Confirm Suggestion/i }),
    );
    expect(
      await screen.findByText("Justification must be at least 3 characters"),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Decision Justification/i),
      "Confirmed wire fee difference with treasury",
    );
    await user.click(
      screen.getByRole("button", { name: /Confirm Suggestion/i }),
    );

    expect(
      await screen.findByText("Confirmed wire fee difference with treasury"),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalledWith(
      "http://localhost:3000/users",
      expect.anything(),
    );
  });

  it("loads user dropdown via GET /users for ADMIN", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/divergences/div-1")) {
        return new Response(JSON.stringify(sampleDivergence), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/users")) {
        return new Response(JSON.stringify(sampleUsers), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/transactions?")) {
        return new Response(
          JSON.stringify({ items: [], total: 0, page: 1, limit: 1 }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 404 });
    });

    renderDivergenceDetail("ADMIN", "u-admin");

    expect(
      await screen.findByRole("option", { name: "Jane Analyst (ANALYST)" }),
    ).toBeInTheDocument();
  });

  it("renders read-only panel for VIEWER", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/divergences/div-1")) {
        return new Response(JSON.stringify(sampleDivergence), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({ items: [], total: 0, page: 1, limit: 1 }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    renderDivergenceDetail("VIEWER", "u-viewer");

    expect(await screen.findByText(/Read-only access/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Confirm Suggestion/i }),
    ).not.toBeInTheDocument();
  });
});
