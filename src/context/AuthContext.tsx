import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserSession, RoleType } from '../types/auth';
import { authService } from '../services/auth/authService';

export interface AuthContextType {
  user: UserSession | null;
  session: UserSession | null;
  role: RoleType | undefined;
  login: (session: UserSession) => void;
  logout: () => void;
  switchRole: (role: RoleType) => void;
}

const defaultSession = authService.getSession();

const AuthContext = createContext<AuthContextType>({
  user: defaultSession,
  session: defaultSession,
  role: defaultSession?.activeRole,
  login: () => {},
  logout: () => {},
  switchRole: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<UserSession | null>(authService.getSession());

  useEffect(() => {
    return authService.subscribe((s) => {
      setSession(s);
    });
  }, []);

  const value: AuthContextType = {
    user: session,
    session,
    role: session?.activeRole,
    login: (s) => authService.loginAs(s),
    logout: () => authService.logout(),
    switchRole: (r) => authService.switchRole(r),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
