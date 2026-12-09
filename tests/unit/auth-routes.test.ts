import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { POST as refreshPost } from "@/app/api/auth/refresh/route";

const mockUser = {
  id: "user-1",
  name: "System Administrator",
  email: "admin@reconciliation.local",
  role: "ADMIN" as const,
  isActive: true,
  createdAt: "2026-12-06T12:00:00.000Z",
  updatedAt: "2026-12-06T12:00:00.000Z",
};

describe("/api/auth BFF route handlers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("POST /api/auth/login stores refreshToken in HttpOnly cookie and omits it from JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          accessToken: "access-123",
          refreshToken: "refresh-secret-123",
          user: mockUser,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const req = new NextRequest("http://localhost:3001/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@reconciliation.local",
        password: "Admin12345!",
      }),
    });

    const res = await loginPost(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json).toEqual({ accessToken: "access-123", user: mockUser });
    expect(json.refreshToken).toBeUndefined();

    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("adr_refresh_token=refresh-secret-123");
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");
  });

  it("POST /api/auth/login forwards 401 error payload from backend", async () => {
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

    const req = new NextRequest("http://localhost:3001/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "wrong@x.com", password: "bad" }),
    });

    const res = await loginPost(req);
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("POST /api/auth/refresh returns 401 when refresh cookie is missing", async () => {
    const req = new NextRequest("http://localhost:3001/api/auth/refresh", {
      method: "POST",
    });

    const res = await refreshPost(req);
    expect(res.status).toBe(401);
  });

  it("POST /api/auth/refresh rotates cookie and returns new accessToken without refreshToken", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          accessToken: "access-456",
          refreshToken: "refresh-rotated-456",
          user: mockUser,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const req = new NextRequest("http://localhost:3001/api/auth/refresh", {
      method: "POST",
      headers: { cookie: "adr_refresh_token=refresh-old-123" },
    });

    const res = await refreshPost(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json).toEqual({ accessToken: "access-456", user: mockUser });
    expect(json.refreshToken).toBeUndefined();

    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("adr_refresh_token=refresh-rotated-456");
    expect(setCookie.toLowerCase()).toContain("httponly");
  });

  it("POST /api/auth/refresh clears cookie on 401 from backend", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 401,
          error: "Unauthorized",
          message: "Refresh token revoked",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      ),
    );

    const req = new NextRequest("http://localhost:3001/api/auth/refresh", {
      method: "POST",
      headers: { cookie: "adr_refresh_token=revoked-token" },
    });

    const res = await refreshPost(req);
    expect(res.status).toBe(401);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("Max-Age=0");
  });

  it("POST /api/auth/logout calls backend logout, clears cookie, and returns 204", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const req = new NextRequest("http://localhost:3001/api/auth/logout", {
      method: "POST",
      headers: { cookie: "adr_refresh_token=active-token" },
    });

    const res = await logoutPost(req);
    expect(res.status).toBe(204);
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://localhost:3000/auth/logout",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ refreshToken: "active-token" }),
      }),
    );
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("Max-Age=0");
  });
});
