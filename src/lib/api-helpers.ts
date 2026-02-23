import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

// ---------------------------------------------------------------------------
// Error Codes
// ---------------------------------------------------------------------------

export const ErrorCode = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  CONFLICT: "CONFLICT",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

// ---------------------------------------------------------------------------
// Response Helpers
// ---------------------------------------------------------------------------

export function apiResponse<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiError(
  code: string,
  message: string,
  status: number
): NextResponse {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status }
  );
}

// ---------------------------------------------------------------------------
// Auth Helper
// ---------------------------------------------------------------------------

interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  avatarType: string;
  bio: string | null;
  role: string;
  trustScore: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Extract the authenticated user from the session cookie.
 *
 * Looks for the `better-auth.session_token` cookie, resolves it against the
 * sessions table, and returns the associated user. Throws a NextResponse 401
 * when not authenticated so callers can simply `const user = await getAuthUser(req)`.
 */
export async function getAuthUser(request: Request): Promise<AuthUser> {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookies = parseCookies(cookieHeader);

  const token =
    cookies["better-auth.session_token"] ??
    cookies["__Secure-better-auth.session_token"];

  if (!token) {
    throw apiError(ErrorCode.UNAUTHORIZED, "Not authenticated", 401);
  }

  // Strip the url-encoded path suffix that better-auth sometimes appends
  const cleanToken = token.split("/")[0];

  const session = await prisma.session.findUnique({
    where: { token: cleanToken },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) {
    throw apiError(ErrorCode.UNAUTHORIZED, "Session expired", 401);
  }

  if (!session.user.isActive) {
    throw apiError(ErrorCode.FORBIDDEN, "Account deactivated", 403);
  }

  return session.user as AuthUser;
}

/**
 * Optionally get the authenticated user. Returns null instead of throwing
 * when no valid session is found.
 */
export async function getOptionalAuthUser(
  request: Request
): Promise<AuthUser | null> {
  try {
    return await getAuthUser(request);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Request Validation
// ---------------------------------------------------------------------------

export async function validateBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw apiError(
      ErrorCode.VALIDATION_ERROR,
      "Invalid JSON in request body",
      400
    );
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    const message = result.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw apiError(ErrorCode.VALIDATION_ERROR, message, 400);
  }

  return result.data;
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export function getPaginationParams(searchParams: URLSearchParams): {
  page: number;
  limit: number;
  skip: number;
} {
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10) || 20)
  );
  return { page, limit, skip: (page - 1) * limit };
}

// ---------------------------------------------------------------------------
// Admin Guard
// ---------------------------------------------------------------------------

export function requireAdmin(user: AuthUser): void {
  if (user.role !== "ADMIN") {
    throw apiError(ErrorCode.FORBIDDEN, "Admin access required", 403);
  }
}

// ---------------------------------------------------------------------------
// Utility: simple cookie parser
// ---------------------------------------------------------------------------

function parseCookies(header: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const value = decodeURIComponent(part.slice(eq + 1).trim());
    cookies[key] = value;
  }
  return cookies;
}

// ---------------------------------------------------------------------------
// Wrap handler to catch thrown NextResponse errors
// ---------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRouteHandler = (...args: any[]) => Promise<NextResponse>;

export function withErrorHandler<T extends AnyRouteHandler>(handler: T): T {
  const wrapped = async (...args: Parameters<T>): Promise<NextResponse> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof NextResponse) {
        return error;
      }
      // Re-thrown apiError responses are plain NextResponse instances, but our
      // apiError returns NextResponse directly — so they will be caught above.
      // Anything else is an unexpected error.
      console.error("Unhandled API error:", error);
      return apiError(ErrorCode.INTERNAL_ERROR, "Internal server error", 500);
    }
  };
  return wrapped as T;
}
