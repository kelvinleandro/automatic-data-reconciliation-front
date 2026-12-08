import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiDownload,
  apiRequest,
  extractFilenameFromDisposition,
  getAccessToken,
  registerAuthHandlers,
  resetApiClientState,
  setAccessToken,
} from "@/lib/api-client";

const mockUser = {
  id: "user-1",
  name: "Jane Analyst",
  email: "jane@company.com",
  role: "ANALYST" as const,
  isActive: true,
  createdAt: "2026-12-06T12:00:00.000Z",
  updatedAt: "2026-12-06T12:00:00.000Z",
};

describe("api-client", () => {
  beforeEach(() => {
    resetApiClientState();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("attaches Bearer token and serializes query parameters", async () => {
    setAccessToken("initial-token");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const data = await apiRequest<{ ok: boolean }>("/imports", {
      query: { page: 2, status: "NORMALIZED", empty: "" },
    });

    expect(data).toEqual({ ok: true });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchSpy.mock.calls[0];
    expect(calledUrl).toBe(
      "http://localhost:3000/imports?page=2&status=NORMALIZED",
    );
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer initial-token",
    );
  });

  it("performs a single-flight refresh on concurrent 401 responses and retries both", async () => {
    setAccessToken("expired-token");
    let refreshCalls = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/auth/refresh") {
        refreshCalls += 1;
        return new Response(
          JSON.stringify({ accessToken: "fresh-token", user: mockUser }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      const authHeader = new Headers(init?.headers).get("Authorization");
      if (authHeader === "Bearer expired-token") {
        return new Response(
          JSON.stringify({
            statusCode: 401,
            error: "Unauthorized",
            message: "Token expired",
          }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      return new Response(JSON.stringify({ url, token: authHeader }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const [first, second] = await Promise.all([
      apiRequest<{ url: string; token: string }>("/users/me"),
      apiRequest<{ url: string; token: string }>("/column-mappings"),
    ]);

    expect(refreshCalls).toBe(1);
    expect(getAccessToken()).toBe("fresh-token");
    expect(first.token).toBe("Bearer fresh-token");
    expect(second.token).toBe("Bearer fresh-token");
  });

  it("clears token and triggers onSessionExpired when refresh fails", async () => {
    setAccessToken("expired-token");
    const onSessionExpired = vi.fn();
    registerAuthHandlers({ onSessionExpired });

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input) === "/api/auth/refresh") {
        return new Response(null, { status: 401 });
      }
      return new Response(
        JSON.stringify({
          statusCode: 401,
          error: "Unauthorized",
          message: "Invalid token",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    });

    await expect(apiRequest("/users/me")).rejects.toBeInstanceOf(ApiError);
    expect(getAccessToken()).toBeNull();
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it("parses StandardErrorResponse preserving details and requestId", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 400,
          error: "Bad Request",
          message: "Validation failed",
          requestId: "req-123",
          details: [{ path: "email", message: "Invalid email address" }],
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      ),
    );

    try {
      await apiRequest("/users", { method: "POST", body: { email: "bad" } });
      expect.unreachable("Should have thrown ApiError");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.statusCode).toBe(400);
      expect(apiErr.requestId).toBe("req-123");
      expect(apiErr.details).toEqual([
        { path: "email", message: "Invalid email address" },
      ]);
    }
  });

  it("does not force Content-Type header when sending FormData", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ id: "job-1" }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const form = new FormData();
    form.append("sourceType", "BANK_STATEMENT");

    await apiRequest("/imports", { method: "POST", body: form });

    const [, init] = fetchSpy.mock.calls[0];
    expect(new Headers(init?.headers).has("Content-Type")).toBe(false);
    expect(init?.body).toBe(form);
  });

  it("extracts download filename from Content-Disposition", async () => {
    expect(
      extractFilenameFromDisposition(
        'attachment; filename="reconciliation-report-2025.xlsx"',
        "fallback.xlsx",
      ),
    ).toBe("reconciliation-report-2025.xlsx");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("a,b\n1,2", {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="report.csv"',
        },
      }),
    );

    const { blob, filename } = await apiDownload(
      "/reports/reconciliation/export",
      { query: { format: "csv" } },
      "fallback.csv",
    );
    expect(filename).toBe("report.csv");
    expect(blob.size).toBeGreaterThan(0);
  });
});
