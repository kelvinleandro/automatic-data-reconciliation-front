import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DashboardLayout from "@/app/(dashboard)/layout";
import { RoleGuard } from "@/components/layout/role-guard";
import { AuthProvider } from "@/features/auth/context";
import { resetApiClientState } from "@/lib/api-client";
import type { UserResponse, UserRole } from "@/types/api";

const replaceMock = vi.fn();
let mockPathname = "/dashboard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
  }),
  usePathname: () => mockPathname,
}));

function makeUser(role: UserRole): UserResponse {
  return {
    id: `user-${role.toLowerCase()}`,
    name: `${role} User`,
    email: `${role.toLowerCase()}@company.com`,
    role,
    isActive: true,
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
  };
}

function renderShell(user: UserResponse | null, children: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider initialUser={user} skipInitialRefresh>
        <DashboardLayout>{children}</DashboardLayout>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("Authenticated Shell & RBAC integration", () => {
  beforeEach(() => {
    resetApiClientState();
    replaceMock.mockReset();
    mockPathname = "/dashboard";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("redirects unauthenticated users to /login", async () => {
    renderShell(null, <div>Secret content</div>);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/login");
    });
    expect(screen.queryByText("Secret content")).not.toBeInTheDocument();
  });

  it("shows Users link for ADMIN and hides it for ANALYST and VIEWER", () => {
    const { unmount } = renderShell(makeUser("ADMIN"), <div>Home</div>);
    expect(screen.getByRole("link", { name: "Users" })).toBeInTheDocument();
    expect(screen.getByText("ADMIN")).toBeInTheDocument();
    unmount();

    const { unmount: unmountAnalyst } = renderShell(
      makeUser("ANALYST"),
      <div>Home</div>,
    );
    expect(
      screen.queryByRole("link", { name: "Users" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("ANALYST")).toBeInTheDocument();
    unmountAnalyst();

    renderShell(makeUser("VIEWER"), <div>Home</div>);
    expect(
      screen.queryByRole("link", { name: "Users" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("VIEWER")).toBeInTheDocument();
  });

  it("blocks ANALYST from ADMIN-only content via RoleGuard", () => {
    renderShell(
      makeUser("ANALYST"),
      <RoleGuard allowedRoles={["ADMIN"]}>
        <div>User Management Table</div>
      </RoleGuard>,
    );

    expect(screen.getByText("Access denied")).toBeInTheDocument();
    expect(
      screen.queryByText("User Management Table"),
    ).not.toBeInTheDocument();
  });

  it("allows ADMIN to view ADMIN-only content via RoleGuard", () => {
    renderShell(
      makeUser("ADMIN"),
      <RoleGuard allowedRoles={["ADMIN"]}>
        <div>User Management Table</div>
      </RoleGuard>,
    );

    expect(screen.getByText("User Management Table")).toBeInTheDocument();
  });

  it("logs out via /api/auth/logout and redirects to /login", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    renderShell(makeUser("ANALYST"), <div>Home</div>);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/login");
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/auth/logout",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
