import { z } from "zod";
import { prisma } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";
import {
  apiResponse,
  validateBody,
  withErrorHandler,
} from "@/lib/api-helpers";
import { rateLimit } from "@/lib/rate-limit";
import { randomBytes } from "crypto";

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const POST = withErrorHandler(async (request: Request) => {
  const rateLimited = rateLimit(request, "forgot-password", { max: 3, windowMs: 15 * 60 * 1000 });
  if (rateLimited) return rateLimited;

  const { email } = await validateBody(request, forgotPasswordSchema);

  // Always return success to prevent email enumeration
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return apiResponse({ message: "If an account exists, a reset link has been sent." });
  }

  // Generate a secure token
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  // Remove any existing reset tokens for this email
  await prisma.verification.deleteMany({
    where: { identifier: `password-reset:${email}` },
  });

  // Store the token
  await prisma.verification.create({
    data: {
      identifier: `password-reset:${email}`,
      value: token,
      expiresAt,
    },
  });

  // Send the email
  await sendPasswordResetEmail(email, token);

  return apiResponse({ message: "If an account exists, a reset link has been sent." });
});
