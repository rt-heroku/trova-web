import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  apiResponse,
  apiError,
  validateBody,
  ErrorCode,
  withErrorHandler,
} from "@/lib/api-helpers";
import { hashPassword } from "better-auth/crypto";

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain uppercase, lowercase, and a number"
    ),
});

export const POST = withErrorHandler(async (request: Request) => {
  const { token, password } = await validateBody(request, resetPasswordSchema);

  // Find the verification record
  const verification = await prisma.verification.findFirst({
    where: {
      value: token,
      identifier: { startsWith: "password-reset:" },
    },
  });

  if (!verification || verification.expiresAt < new Date()) {
    if (verification) {
      await prisma.verification.delete({ where: { id: verification.id } });
    }
    return apiError(ErrorCode.VALIDATION_ERROR, "Invalid or expired reset token", 400);
  }

  // Extract email from identifier
  const email = verification.identifier.replace("password-reset:", "");

  // Find the user's credential account
  const account = await prisma.account.findFirst({
    where: {
      user: { email },
      providerId: "credential",
    },
  });

  if (!account) {
    return apiError(ErrorCode.NOT_FOUND, "Account not found", 404);
  }

  // Hash the new password using better-auth's hash utility
  const hashedPassword = await hashPassword(password);

  // Update the password
  await prisma.account.update({
    where: { id: account.id },
    data: { password: hashedPassword },
  });

  // Delete the used verification token
  await prisma.verification.delete({ where: { id: verification.id } });

  return apiResponse({ message: "Password has been reset successfully." });
});
