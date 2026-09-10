import { create } from "zustand";
import { authApi } from "../services";

function loadUser() {
  try {
    const raw = localStorage.getItem("pf_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create((set, get) => ({
  user: loadUser(),
  accessToken: localStorage.getItem("pf_access_token"),
  isAuthenticated: !!localStorage.getItem("pf_access_token"),
  isLoading: false,
  error: null,

  setSession: ({ access_token, refresh_token, user }) => {
    localStorage.setItem("pf_access_token", access_token);
    localStorage.setItem("pf_refresh_token", refresh_token);
    localStorage.setItem("pf_user", JSON.stringify(user));
    set({ user, accessToken: access_token, isAuthenticated: true, error: null });
  },

  updateUser: (user) => {
    localStorage.setItem("pf_user", JSON.stringify(user));
    set({ user });
  },

  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authApi.register(payload);
      get().setSession(data);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.detail || "Registration failed. Please try again.";
      set({ error: message });
      return { success: false, error: message };
    } finally {
      set({ isLoading: false });
    }
  },

  login: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authApi.login(payload);
      get().setSession(data);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.detail || "Invalid email or password.";
      set({ error: message });
      return { success: false, error: message };
    } finally {
      set({ isLoading: false });
    }
  },

  logout: () => {
    localStorage.removeItem("pf_access_token");
    localStorage.removeItem("pf_refresh_token");
    localStorage.removeItem("pf_user");
    set({ user: null, accessToken: null, isAuthenticated: false });
  },

  clearError: () => set({ error: null }),
}));
