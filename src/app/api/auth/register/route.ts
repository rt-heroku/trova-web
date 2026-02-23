import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { registerSchema } from "@/lib/validations";
import {
  apiResponse,
  apiError,
  validateBody,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";
import { rateLimit } from "@/lib/rate-limit";

export const POST = withErrorHandler(async (request: Request) => {
  const rateLimited = rateLimit(request, "register", { max: 5, windowMs: 15 * 60 * 1000 });
  if (rateLimited) return rateLimited;

  const body = await validateBody(request, registerSchema);

  // Validate invite code
  const invite = await prisma.inviteCode.findUnique({
    where: { code: body.inviteCode },
  });

  if (!invite) {
    return apiError(ErrorCode.VALIDATION_ERROR, "Invalid invite code", 400);
  }

  if (invite.usedById) {
    return apiError(ErrorCode.VALIDATION_ERROR, "Invite code already used", 400);
  }

  if (invite.expiresAt && invite.expiresAt < new Date()) {
    return apiError(ErrorCode.VALIDATION_ERROR, "Invite code expired", 400);
  }

  // Check email uniqueness
  const existingEmail = await prisma.user.findUnique({
    where: { email: body.email.toLowerCase() },
  });
  if (existingEmail) {
    return apiError(ErrorCode.CONFLICT, "Email already in use", 409);
  }

  // Check username uniqueness
  const existingUsername = await prisma.user.findUnique({
    where: { username: body.username.toLowerCase() },
  });
  if (existingUsername) {
    return apiError(ErrorCode.CONFLICT, "Username already taken", 409);
  }

  // Create user via better-auth signUp
  const result = await auth.api.signUpEmail({
    body: {
      email: body.email.toLowerCase(),
      password: body.password,
      name: body.displayName,
      username: body.username.toLowerCase(),
      displayName: body.displayName,
    },
  });

  if (!result?.user) {
    return apiError(ErrorCode.INTERNAL_ERROR, "Failed to create account", 500);
  }

  // Mark invite code as used
  await prisma.inviteCode.update({
    where: { id: invite.id },
    data: {
      usedById: result.user.id,
      usedAt: new Date(),
    },
  });

  return apiResponse(
    {
      user: {
        id: result.user.id,
        email: result.user.email,
        username: body.username.toLowerCase(),
        displayName: body.displayName,
      },
    },
    201
  );
});
