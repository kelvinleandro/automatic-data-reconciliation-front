import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "@/app/(auth)/login/page";
import { AuthProvider } from "@/features/auth/context";
import { getAccessToken, resetApiClientState } from "@/lib/api-client";

const replaceMock = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
  }),
  useSearchParams: () => mockSearchParams,
}));

function renderLogin() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider skipInitialRefresh>
        <LoginPage />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("LoginPage integration", () => {
  beforeEach(() => {
    resetApiClientState();
    replaceMock.mockReset();
    mockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates required email and password fields client-side", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("displays an error alert on 401 unauthorized credentials", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 401,
          error: "Unauthorized",
          message: "Invalid credentials",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      ),
    );

    renderLogin();

    await user.type(screen.getByLabelText("Email"), "jane@company.com");
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText(
        "Invalid email or password, or your account is inactive.",
      ),
    ).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("stores accessToken in memory and redirects to /dashboard on successful login", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          accessToken: "jwt-access-token",
          user: {
            id: "u-1",
            name: "Jane Analyst",
            email: "jane@company.com",
            role: "ANALYST",
            isActive: true,
            createdAt: "2026-12-06T12:00:00.000Z",
            updatedAt: "2026-12-06T12:00:00.000Z",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    renderLogin();

    await user.type(screen.getByLabelText("Email"), "jane@company.com");
    await user.type(screen.getByLabelText("Password"), "StrongPassword123!");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    });
    expect(getAccessToken()).toBe("jwt-access-token");
  });

  it("shows session expired notice when redirected with reason=session_expired", () => {
    mockSearchParams = new URLSearchParams("reason=session_expired");
    renderLogin();

    expect(
      screen.getByText("Your session has expired. Please sign in again."),
    ).toBeInTheDocument();
  });
});
