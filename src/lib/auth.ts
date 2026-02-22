import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/db";
import { headers } from "next/headers";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh session every 24 hours
  },
  user: {
    additionalFields: {
      username: { type: "string", required: true },
      displayName: { type: "string", required: false },
      avatarUrl: { type: "string", required: false },
      avatarType: { type: "string", required: false, defaultValue: "default" },
      bio: { type: "string", required: false },
      role: { type: "string", required: false, defaultValue: "USER" },
      trustScore: { type: "number", required: false, defaultValue: 0 },
      isActive: { type: "boolean", required: false, defaultValue: true },
    },
  },
});

/**
 * Get the current session in a Server Component or Route Handler.
 * Returns the session and user, or null if not authenticated.
 */
export async function getSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;
}

export type Session = typeof auth.$Infer.Session.session;
export type AuthUser = typeof auth.$Infer.Session.user;
