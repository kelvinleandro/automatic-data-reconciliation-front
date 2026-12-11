import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UsersSettingsPage from "@/app/(dashboard)/settings/users/page";
import { AuthProvider } from "@/features/auth/context";
import { resetApiClientState, setAccessToken } from "@/lib/api-client";
import type { UserResponse, UserRole } from "@/types/api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/settings/users",
}));

const initialUsers: UserResponse[] = [
  {
    id: "u-1",
    name: "System Administrator",
    email: "admin@reconciliation.local",
    role: "ADMIN",
    isActive: true,
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  },
];

function renderUsersPage(role: UserRole) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        skipInitialRefresh
        initialUser={{
          id: "u-1",
          name: `${role} User`,
          email: `${role.toLowerCase()}@company.com`,
          role,
          isActive: true,
          createdAt: "2026-12-06T12:00:00.000Z",
          updatedAt: "2026-12-06T12:00:00.000Z",
        }}
      >
        <UsersSettingsPage />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("UsersSettingsPage integration", () => {
  beforeEach(() => {
    resetApiClientState();
    setAccessToken("valid-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("blocks ANALYST access via RoleGuard", () => {
    renderUsersPage("ANALYST");
    expect(screen.getByText("Access denied")).toBeInTheDocument();
  });

  it("handles 409 duplicate email on create and allows editing user status", async () => {
    const user = userEvent.setup();
    let users = [...initialUsers];
    let createAttempt = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (method === "GET" && url.endsWith("/users")) {
        return new Response(JSON.stringify(users), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (method === "POST" && url.endsWith("/users")) {
        createAttempt += 1;
        if (createAttempt === 1) {
          return new Response(
            JSON.stringify({
              statusCode: 409,
              error: "Conflict",
              message: "Email already in use",
            }),
            { status: 409, headers: { "Content-Type": "application/json" } },
          );
        }
        const body = JSON.parse(String(init?.body));
        const created: UserResponse = {
          id: "u-2",
          name: body.name,
          email: body.email,
          role: body.role,
          isActive: true,
          createdAt: "2026-12-07T12:00:00.000Z",
          updatedAt: "2026-12-07T12:00:00.000Z",
        };
        users = [created, ...users];
        return new Response(JSON.stringify(created), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (method === "PATCH" && url.endsWith("/users/u-2")) {
        const body = JSON.parse(String(init?.body));
        users = users.map((u) => (u.id === "u-2" ? { ...u, ...body } : u));
        return new Response(JSON.stringify(users[0]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(null, { status: 404 });
    });

    renderUsersPage("ADMIN");
    expect(
      await screen.findByText("System Administrator"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /New User/i }));
    await user.type(screen.getByLabelText("Full Name *"), "Jane Analyst");
    await user.type(
      screen.getByLabelText("Email *"),
      "admin@reconciliation.local",
    );
    await user.type(
      screen.getByLabelText(/Password \(8–128 characters\)/i),
      "StrongPass123!",
    );
    await user.click(screen.getByRole("button", { name: "Create User" }));

    expect(await screen.findByText("Email already in use")).toBeInTheDocument();

    const emailInput = screen.getByLabelText("Email *");
    await user.clear(emailInput);
    await user.type(emailInput, "jane@company.com");
    await user.click(screen.getByRole("button", { name: "Create User" }));

    expect(await screen.findByText("Jane Analyst")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit Jane Analyst" }));
    await user.click(screen.getByLabelText("Active account"));
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByText("Inactive")).toBeInTheDocument();
  });
});
