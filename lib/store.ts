import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  name: string;
  system_role: string;
}

interface Workspace {
  id: string;
  name: string;
  plan: string;
  role: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  workspace: Workspace | null;
  hydrated: boolean;
  setHydrated: (hydrated: boolean) => void;
  setAuth: (token: string, user: User, workspace: Workspace) => void;
  setWorkspace: (workspace: Workspace) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      workspace: null,
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      setAuth: (token, user, workspace) => set({ token, user, workspace }),
      setWorkspace: (workspace) => set({ workspace }),
      logout: () => set({ token: null, user: null, workspace: null }),
    }),
    {
      name: 'uni-researcher-auth',
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);
