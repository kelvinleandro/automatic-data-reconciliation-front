import { NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api-client";

const REFRESH_COOKIE_NAME = "adr_refresh_token";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  if (refreshToken) {
    try {
      await fetch(`${getApiBaseUrl()}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Logout is idempotent: clear cookie even if backend is unreachable
    }
  }

  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(REFRESH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
