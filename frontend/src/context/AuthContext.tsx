import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { loginApi, registerApi } from '../api/client';
import { User } from '../types/comic';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const STORAGE_KEY = 'komaverse_auth_v1';

/**
 * QUẢN LÝ TRẠNG THÁI ĐĂNG NHẬP TOÀN ỨNG DỤNG.
 *
 * Trên trình duyệt Web, thông tin đăng nhập được lưu nhẹ vào localStorage
 * để khi bạn nhấn F5 tải lại trang, tài khoản vẫn được giữ nguyên.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.user && parsed?.token) {
            setUser(parsed.user);
            setToken(parsed.token);
          }
        }
      } catch {
        // Bỏ qua nếu dữ liệu lưu bị hỏng
      }
    }
  }, []);

  const persistAuth = (nextUser: User | null, nextToken: string | null) => {
    setUser(nextUser);
    setToken(nextToken);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (nextUser && nextToken) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: nextUser, token: nextToken }));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
  };

  const login = async (email: string, password: string) => {
    const res = await loginApi(email, password);
    persistAuth(
      { id: res.id, fullName: res.fullName, email: res.email, role: res.role },
      res.token
    );
  };

  const register = async (fullName: string, email: string, password: string) => {
    const res = await registerApi(fullName, email, password);
    persistAuth(
      { id: res.id, fullName: res.fullName, email: res.email, role: res.role },
      res.token
    );
  };

  const logout = () => {
    persistAuth(null, null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được dùng bên trong AuthProvider');
  }
  return ctx;
}
