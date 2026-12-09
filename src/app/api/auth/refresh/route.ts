import { NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/api-client";
import type { BackendAuthResponse } from "@/types/api";

const REFRESH_COOKIE_NAME = "adr_refresh_token";
const REFRESH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function clearRefreshCookie(response: NextResponse) {
  response.cookies.set(REFRESH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  if (!refreshToken) {
    return NextResponse.json(
      {
        statusCode: 401,
        error: "Unauthorized",
        message: "No active session",
      },
      { status: 401 },
    );
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    return NextResponse.json(
      {
        statusCode: 502,
        error: "Bad Gateway",
        message: "Unable to reach authentication service",
      },
      { status: 502 },
    );
  }

  const data = await backendResponse.json().catch(() => null);

  if (!backendResponse.ok) {
    const errorResponse = NextResponse.json(
      data ?? {
        statusCode: backendResponse.status,
        error: backendResponse.statusText,
        message: "Session expired",
      },
      { status: backendResponse.status },
    );
    clearRefreshCookie(errorResponse);
    return errorResponse;
  }

  const {
    accessToken,
    refreshToken: rotatedRefreshToken,
    user,
  } = data as BackendAuthResponse;

  const response = NextResponse.json({ accessToken, user }, { status: 200 });
  response.cookies.set(REFRESH_COOKIE_NAME, rotatedRefreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: REFRESH_COOKIE_MAX_AGE,
  });

  return response;
}
