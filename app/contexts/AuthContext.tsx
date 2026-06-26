import React, { createContext, useReducer, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import api from '../api/axios';

// ── Types ────────────────────────────────────────────────────────────────────

export interface User {
  id: number;
  name: string;
  email: string;
  nim: string;
  angkatan: number;
  program_studi: string;
  photo_path: string | null;
  photoPath?: string | null;
  role: string;
  phone?: string;
  address?: string;
  status?: string;
  joined_at?: string;
  created_at?: string;
  ipk_terakhir?: string | number | null;
  ipk_lulus?: string | number | null;
  predikat_kelulusan?: string | null;
  keterangan_alumni?: string | null;
  social_instagram?: string | null;
  social_facebook?: string | null;
  social_threads?: string | null;
  social_twitter?: string | null;
  social_github?: string | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
}

type AuthAction =
  | { type: 'RESTORE_AUTH'; payload: { user: User | null; token: string | null } }
  | { type: 'LOGIN'; payload: { user: User; token: string } }
  | { type: 'LOGOUT' }
  | { type: 'SET_USER'; payload: User }
  | { type: 'SET_LOADING'; payload: boolean };

export interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<{ success: boolean; user?: User; message?: string }>;
  logout: () => Promise<void>;
  dispatch: React.Dispatch<AuthAction>;
}

// ── Context ──────────────────────────────────────────────────────────────────

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ── Reducer ──────────────────────────────────────────────────────────────────

const initialState: AuthState = {
  user: null,
  token: null,
  loading: true,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'RESTORE_AUTH':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        loading: action.payload.token ? true : false,
      };
    case 'LOGIN':
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', action.payload.token);
        localStorage.setItem('user', JSON.stringify(action.payload.user));
      }
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        loading: false,
      };
    case 'LOGOUT':
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
      return {
        ...state,
        user: null,
        token: null,
        loading: false,
      };
    case 'SET_USER':
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(action.payload));
      }
      return {
        ...state,
        user: action.payload,
        loading: false,
      };
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload,
      };
    default:
      return state;
  }
}

// ── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Restore auth from localStorage on mount (client-side only)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || 'null') as User | null;
      dispatch({ type: 'RESTORE_AUTH', payload: { token, user } });
    }
  }, []);

  // Validate token on mount / token change
  useEffect(() => {
    const verifyToken = async () => {
      if (state.token) {
        try {
          const response = await api.get('/user');
          dispatch({ type: 'SET_USER', payload: response.data.data });
        } catch (error) {
          console.error('Session validation failed:', error);
          dispatch({ type: 'LOGOUT' });
        }
      } else {
        if (state.token === null && state.loading) {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      }
    };
    verifyToken();
  }, [state.token]);

  const login = useCallback(async (email: string, password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const response = await api.post('/login', { email, password });
      const { user, token } = response.data as { user: User; token: string };
      dispatch({ type: 'LOGIN', payload: { user, token } });
      return { success: true, user };
    } catch (error: any) {
      dispatch({ type: 'SET_LOADING', payload: false });
      const message = error.response?.data?.message || 'Terjadi kesalahan saat masuk.';
      return { success: false, message };
    }
  }, []);

  const logout = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      await api.post('/logout');
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      dispatch({ type: 'LOGOUT' });
    }
  }, []);

  const value: AuthContextValue = {
    ...state,
    login,
    logout,
    dispatch,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
