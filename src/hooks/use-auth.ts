"use client";

import { authClient, useSession, signIn, signUp, signOut } from "@/lib/auth-client";

/**
 * Auth hook that wraps better-auth's React client.
 * Provides user, session, loading state, and auth actions.
 */
export function useAuth() {
  const { data: session, isPending, error } = useSession();

  return {
    user: session?.user ?? null,
    session: session?.session ?? null,
    isLoading: isPending,
    isAuthenticated: !!session?.user,
    error,
    signIn,
    signUp,
    signOut,
    authClient,
  };
}
