import { create } from 'zustand';
import type { SessionInfo, UserPublic } from '@app/shared';

interface AuthState {
  user: UserPublic | null;
  session: SessionInfo | null;
  isBootstrapped: boolean;
  setAuthenticated: (user: UserPublic, session: SessionInfo | null) => void;
  updateUser: (user: UserPublic) => void;
  clearAuth: () => void;
  markBootstrapped: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  isBootstrapped: false,
  setAuthenticated: (user, session) => set({ user, session, isBootstrapped: true }),
  updateUser: (user) => set({ user }),
  clearAuth: () => set({ user: null, session: null, isBootstrapped: true }),
  markBootstrapped: () => set({ isBootstrapped: true }),
}));
