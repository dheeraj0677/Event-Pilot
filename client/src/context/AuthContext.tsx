import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, ensureCsrfToken } from '../lib/api';
import { User, UserRole } from '../types';

interface AuthSummary {
  registrationsCount: number;
  volunteerAssignmentsCount: number;
  judgeAssignmentsCount: number;
}

interface AuthContextValue {
  user: User | null;
  summary: AuthSummary;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  googleLogin: (idToken: string, portal: 'student' | 'club') => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    department?: string;
    rollNumber?: string;
    phone?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'club_admin':
    case 'organizer':
      return '/club';
    default:
      return '/student';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<AuthSummary>({
    registrationsCount: 0,
    volunteerAssignmentsCount: 0,
    judgeAssignmentsCount: 0,
  });
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      if (res.data.data.summary) setSummary(res.data.data.summary);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void ensureCsrfToken();
    void refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const loggedInUser = res.data.data.user as User;
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const googleLogin = useCallback(async (idToken: string, portal: 'student' | 'club') => {
    const res = await api.post('/auth/google', { idToken, portal });
    const loggedInUser = res.data.data.user as User;
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      department?: string;
      rollNumber?: string;
      phone?: string;
    }) => {
      const res = await api.post('/auth/register', payload);
      const created = res.data.data.user as User;
      setUser(created);
      return created;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, summary, loading, login, googleLogin, register, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
