/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useState } from "react";
import { api, getApiErrorMessage, getAuthToken, setAuthToken } from "../lib/api";

export interface UserType {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "user" | "admin" | "owner";
}

interface AppContextType {
  user: UserType | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  register: (
    name: string,
    email: string,
    password: string,
    phone?: string,
    role?: "user" | "owner"
  ) => Promise<{ ok: boolean; message?: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

interface Props {
  children: React.ReactNode;
}

export const AppContextProvider = ({ children }: Props) => {
  const [user, setUser] = useState<UserType | null>(null);
  const [token, setToken] = useState<string | null>(getAuthToken());
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setAuthModalOpen] = useState<boolean>(false);

  const applySession = (nextToken: string, nextUser: UserType) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const clearSession = () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  };

  const login = async (email: string, password: string) => {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      if (!data?.token || !data?.user) {
        return { ok: false, message: "Invalid login response from server" };
      }
      applySession(data.token, data.user);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: getApiErrorMessage(error, "Login failed") };
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    phone?: string,
    role: "user" | "owner" = "user"
  ) => {
    try {
      const { data } = await api.post("/auth/register", { name, email, password, phone, role });
      if (!data?.token || !data?.user) {
        return { ok: false, message: "Invalid registration response from server" };
      }
      applySession(data.token, data.user);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: getApiErrorMessage(error, "Registration failed") };
    }
  };

  const logout = () => {
    clearSession();
    setAuthModalOpen(false);
    window.location.href = "/";
  };

  const refreshUser = async () => {
    const currentToken = getAuthToken();
    if (!currentToken) {
      clearSession();
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      if (data?.user) {
        setUser(data.user);
        setToken(currentToken);
      } else {
        clearSession();
      }
    } catch {
      clearSession();
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      const currentToken = getAuthToken();
      if (!currentToken) {
        setLoading(false);
        return;
      }
      setAuthToken(currentToken);
      try {
        const { data } = await api.get("/auth/me");
        if (data?.user) {
          setUser(data.user);
          setToken(currentToken);
        } else {
          clearSession();
        }
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  // Global 401 handler
  useEffect(() => {
    const id = api.interceptors.response.use(
      (res) => res,
      (err) => {
        if (err?.response?.status === 401 && getAuthToken()) {
          clearSession();
        }
        return Promise.reject(err);
      }
    );
    return () => api.interceptors.response.eject(id);
  }, []);

  const value: AppContextType = {
    user,
    token,
    loading,
    isAuthenticated: !!user && !!token,
    isAuthModalOpen,
    setAuthModalOpen,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppContextProvider");
  }
  return context;
};
