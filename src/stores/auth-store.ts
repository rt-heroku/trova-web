import { create } from "zustand";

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
}

interface AuthSession {
  id: string;
  token: string;
  expiresAt: Date;
}

interface AuthState {
  user: AuthUser | null;
  session: AuthSession | null;
  setUser: (user: AuthUser | null) => void;
  setSession: (session: AuthSession | null) => void;
  clearUser: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  setUser: (user) => set({ user }),
  setSession: (session) => set({ session }),
  clearUser: () => set({ user: null, session: null }),
}));
