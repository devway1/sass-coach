'use client';

import { create } from 'zustand';
import { User, ClientProfile, Notification } from '@/types';

interface AuthState {
  user: User | null;
  profile: ClientProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** True when session hydration failed because the API is unreachable (not a 401). */
  authUnreachable: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  setUser: (user: User | null) => void;
  setProfile: (profile: ClientProfile | null) => void;
  setLoading: (loading: boolean) => void;
  setAuthUnreachable: (unreachable: boolean) => void;
  setTokens: (accessToken: string | null, refreshToken?: string | null) => void;
  logout: () => void;
}

interface UIState {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  notifications: Notification[];
  addNotification: (notification: Notification) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
  unreadNotificationsCount: number;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  isLoading: true,
  isAuthenticated: false,
  authUnreachable: false,
  accessToken: null,
  refreshToken: null,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
  setAuthUnreachable: (authUnreachable) => set({ authUnreachable }),
  setTokens: (accessToken, refreshToken) =>
    set((state) => ({
      accessToken,
      refreshToken: refreshToken === undefined ? state.refreshToken : refreshToken,
    })),
  logout: () => set({ user: null, profile: null, isAuthenticated: false, authUnreachable: false, accessToken: null, refreshToken: null }),
}));

export const useUIStore = create<UIState>((set, get) => ({
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  theme: 'system',
  setTheme: (theme) => set({ theme }),
  notifications: [],
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadNotificationsCount: state.unreadNotificationsCount + 1,
    })),
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      ),
      unreadNotificationsCount: Math.max(0, state.unreadNotificationsCount - 1),
    })),
  clearNotifications: () => set({ notifications: [], unreadNotificationsCount: 0 }),
  unreadNotificationsCount: 0,
}));
