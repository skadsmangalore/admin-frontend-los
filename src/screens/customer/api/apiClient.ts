/**
 * Generic HTTP client the Customer Management API layer (customerApi.ts)
 * is built on. Kept separate from that file so any other module can adopt
 * the same backend-integration pattern later without duplicating this.
 *
 * Base URL comes from VITE_API_BASE_URL. When it's unset (no backend has
 * been stood up yet), every call fails fast with ApiUnavailableError so
 * callers can fall back to local/mock data instead of hanging or throwing
 * a confusing raw network error.
 */

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as
  | string
  | undefined;

export class ApiUnavailableError extends Error {
  constructor(
    message = "No backend is configured (VITE_API_BASE_URL is not set).",
  ) {
    super(message);
    this.name = "ApiUnavailableError";
  }
}

export class ApiError extends Error {
  status: number;
  errorCode?: string;
  fieldErrors?: { field: string; message: string }[];

  constructor(status: number, body: any) {
    super(body?.message || `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.errorCode = body?.errorCode;
    this.fieldErrors = body?.fieldErrors;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  /** For file uploads (e.g. CSV import) - sent as-is, no JSON stringify/Content-Type override. */
  formData?: FormData;
  /** Set when the response body is a file download (e.g. CSV export) rather than JSON. */
  expectBlob?: boolean;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  if (!API_BASE_URL) throw new ApiUnavailableError();
  const url = new URL(
    path.replace(/^\//, ""),
    API_BASE_URL.endsWith("/") ? API_BASE_URL : API_BASE_URL + "/",
  );
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined) url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  opts: RequestOptions = {},
): Promise<T> {
  const url = buildUrl(path, opts.query);

  const headers: Record<string, string> = {};

  if (!opts.formData) {
    headers["Content-Type"] = "application/json";
  }

  const savedSession = localStorage.getItem("authSession");

  if (savedSession) {
    try {
      const session = JSON.parse(savedSession);

      if (session.accessToken) {
        headers["Authorization"] =
          `${session.tokenType ?? "Bearer"} ${session.accessToken}`;
      }
    } catch (error) {
      console.error("Failed to read auth session:", error);
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: opts.method ?? "GET",
      headers,
      credentials: "include",
      body:
        opts.formData ??
        (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
      signal: opts.signal,
    });
  } catch (err) {
    // Covers "server not running" / DNS failure / CORS rejection - all the
    // ways a not-yet-built backend manifests as a network-level failure.
    throw new ApiUnavailableError(`Could not reach the API at ${url}.`);
  }

const publicAuthPaths = [
  "/api/auth/admin/signin",
  "/api/auth/admin/signup",
  "/api/auth/admin/verify-otp",
  "/api/auth/admin/signup/resend-otp",
  "/api/auth/admin/forgot-password",
  "/api/auth/admin/reset-password",
];
  const isPublicAuthPath = publicAuthPaths.some((publicPath) =>
    path.startsWith(publicPath),
  );

  if (response.status === 401 && !isPublicAuthPath) {
    localStorage.removeItem("authSession");

    window.dispatchEvent(new Event("auth:logout"));

    throw new ApiError(401, {
      message: "Session expired. Please log in again.",
    });
  }
  if (opts.expectBlob) {
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      let body: any = null;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        /* not JSON */
      }
      throw new ApiError(response.status, body);
    }
    return (await response.blob()) as unknown as T;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(response.status, data);
  }
  return data as T;
}

export const isBackendConfigured = () => Boolean(API_BASE_URL);
