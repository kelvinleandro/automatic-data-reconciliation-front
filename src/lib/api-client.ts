import type {
  AuthSessionResponse,
  ErrorDetail,
  StandardErrorResponse,
} from "@/types/api";

const DEFAULT_API_BASE_URL = "http://localhost:3000";

export function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || DEFAULT_API_BASE_URL
  );
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly error: string;
  public readonly requestId?: string;
  public readonly details?: ErrorDetail[];
  public readonly path?: string;

  constructor(payload: StandardErrorResponse) {
    super(payload.message || payload.error || "Request failed");
    this.name = "ApiError";
    this.statusCode = payload.statusCode;
    this.error = payload.error;
    this.requestId = payload.requestId;
    this.details = payload.details;
    this.path = payload.path;
  }
}

// In-memory access token & single-flight refresh state
let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let onSessionExpiredCallback: (() => void) | null = null;
let onSessionRefreshedCallback: ((session: AuthSessionResponse) => void) | null =
  null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function registerAuthHandlers(handlers: {
  onSessionExpired?: () => void;
  onSessionRefreshed?: (session: AuthSessionResponse) => void;
}): void {
  onSessionExpiredCallback = handlers.onSessionExpired ?? null;
  onSessionRefreshedCallback = handlers.onSessionRefreshed ?? null;
}

/**
 * Resets internal client state — intended for unit tests.
 */
export function resetApiClientState(): void {
  accessToken = null;
  refreshPromise = null;
  onSessionExpiredCallback = null;
  onSessionRefreshedCallback = null;
}

/**
 * Single-flight refresh calling the Next.js BFF route handler (/api/auth/refresh),
 * which reads and rotates the HttpOnly refreshToken cookie.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        accessToken = null;
        onSessionExpiredCallback?.();
        return null;
      }

      const data = (await response.json()) as AuthSessionResponse;
      accessToken = data.accessToken;
      onSessionRefreshedCallback?.(data);
      return data.accessToken;
    } catch {
      accessToken = null;
      onSessionExpiredCallback?.();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  const headerRequestId = response.headers.get("x-request-id") ?? undefined;
  try {
    const body = (await response.json()) as Partial<StandardErrorResponse>;
    return new ApiError({
      statusCode: body.statusCode ?? response.status,
      error: body.error ?? response.statusText ?? "Error",
      message: body.message ?? response.statusText ?? "Request failed",
      requestId: body.requestId ?? headerRequestId,
      timestamp: body.timestamp,
      path: body.path,
      details: Array.isArray(body.details) ? body.details : undefined,
    });
  } catch {
    return new ApiError({
      statusCode: response.status,
      error: response.statusText || "Error",
      message: response.statusText || "Unexpected server error",
      requestId: headerRequestId,
    });
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  skipAuth?: boolean;
  /** Internal flag to prevent infinite retry loops */
  _retried?: boolean;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  const isAbsolute = /^https?:\/\//i.test(path);
  const isLocalApi = path.startsWith("/api/");
  const base = isAbsolute || isLocalApi ? "" : getApiBaseUrl();
  const normalizedPath = path.startsWith("/") || isAbsolute ? path : `/${path}`;
  const fullUrl = `${base}${normalizedPath}`;

  if (!query) {
    return fullUrl;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }

  const qs = params.toString();
  return qs ? `${fullUrl}?${qs}` : fullUrl;
}

function buildRequestInit(options: ApiRequestOptions): RequestInit {
  const { body, headers: customHeaders, skipAuth, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (!skipAuth && accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  let serializedBody: BodyInit | undefined;
  if (body instanceof FormData || body instanceof Blob) {
    serializedBody = body;
  } else if (typeof body === "string") {
    serializedBody = body;
  } else if (body !== undefined) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    serializedBody = JSON.stringify(body);
  }

  return {
    ...rest,
    headers,
    body: serializedBody,
  };
}

async function executeFetch(
  path: string,
  options: ApiRequestOptions = {},
): Promise<Response> {
  const url = buildUrl(path, options.query);
  const response = await fetch(url, buildRequestInit(options));

  if (response.status === 401 && !options.skipAuth && !options._retried) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return executeFetch(path, {
        ...options,
        _retried: true,
      });
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const response = await executeFetch(path, options);

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  return (await response.text()) as unknown as T;
}

export function extractFilenameFromDisposition(
  header: string | null,
  fallback: string,
): string {
  if (!header) return fallback;
  const utf8Match = /filename\*=UTF-8''([^;\n]+)/i.exec(header);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1].replace(/["']/g, ""));
  }
  const plainMatch = /filename="?([^";\n]+)"?/i.exec(header);
  if (plainMatch?.[1]) {
    return plainMatch[1].trim();
  }
  return fallback;
}

export async function apiDownload(
  path: string,
  options: ApiRequestOptions = {},
  fallbackFilename = "download",
): Promise<{ blob: Blob; filename: string }> {
  const response = await executeFetch(path, options);
  const blob = await response.blob();
  const filename = extractFilenameFromDisposition(
    response.headers.get("content-disposition"),
    fallbackFilename,
  );
  return { blob, filename };
}
