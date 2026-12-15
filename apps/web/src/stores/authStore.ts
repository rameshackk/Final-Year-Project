import { create } from 'zustand';
import { UserProfile, Role } from '@skillswap/shared-types';

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: UserProfile, accessToken: string) => void;
  updateUser: (user: Partial<UserProfile>) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => {
  const storedUser = localStorage.getItem('skillswap_user');
  const storedToken = localStorage.getItem('skillswap_access_token');

  let initialUser: UserProfile | null = null;
  if (storedUser) {
    try {
      initialUser = JSON.parse(storedUser);
    } catch {
      localStorage.removeItem('skillswap_user');
    }
  }

  return {
    user: initialUser,
    accessToken: storedToken || null,
    isAuthenticated: !!storedToken && !!initialUser,
    isLoading: false,

    setAuth: (user: UserProfile, accessToken: string) => {
      localStorage.setItem('skillswap_user', JSON.stringify(user));
      localStorage.setItem('skillswap_access_token', accessToken);
      set({ user, accessToken, isAuthenticated: true, isLoading: false });
    },

    updateUser: (updatedFields: Partial<UserProfile>) => {
      set((state) => {
        if (!state.user) return state;
        const newUser = { ...state.user, ...updatedFields };
        localStorage.setItem('skillswap_user', JSON.stringify(newUser));
        return { user: newUser };
      });
    },

    logout: () => {
      localStorage.removeItem('skillswap_user');
      localStorage.removeItem('skillswap_access_token');
      set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
    },

    setLoading: (isLoading: boolean) => set({ isLoading }),
  };
});

export const isAdmin = (user: UserProfile | null): boolean => {
  return user?.role === Role.ADMIN;
};
