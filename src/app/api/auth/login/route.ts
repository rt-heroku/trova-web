import { auth } from "@/lib/auth";
import { loginSchema } from "@/lib/validations";
import {
  apiResponse,
  apiError,
  validateBody,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";
import { rateLimit } from "@/lib/rate-limit";

export const POST = withErrorHandler(async (request: Request) => {
  const rateLimited = rateLimit(request, "login", { max: 5, windowMs: 15 * 60 * 1000 });
  if (rateLimited) return rateLimited;

  const body = await validateBody(request, loginSchema);

  let result: Awaited<ReturnType<typeof auth.api.signInEmail>>;
  try {
    result = await auth.api.signInEmail({
      body: {
        email: body.email.toLowerCase(),
        password: body.password,
      },
    });
  } catch {
    return apiError(
      ErrorCode.UNAUTHORIZED,
      "Invalid email or password",
      401
    );
  }

  if (!result?.user) {
    return apiError(
      ErrorCode.UNAUTHORIZED,
      "Invalid email or password",
      401
    );
  }

  const userRecord = result.user as Record<string, unknown>;

  // Build response with Set-Cookie header from better-auth
  const response = apiResponse({
    user: {
      id: result.user.id,
      email: result.user.email,
      username: userRecord.username,
      displayName: userRecord.displayName,
      avatarUrl: userRecord.avatarUrl,
      role: userRecord.role,
    },
    token: result.token,
  });

  // Set session cookie
  response.cookies.set("better-auth.session_token", result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  return response;
});
