import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AUTH_STORAGE_KEY = 'quecashoes_admin_session_v1';

const DEMO_ADMIN = {
  email: 'admin@quecashoes.com.ar',
  name: 'Equipo QuecaShoes',
  role: 'Administrador',
};

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const login = useCallback((email, password) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '').trim();

    if (!cleanEmail || !cleanPass) {
      return { ok: false, error: 'Completá tu email y contraseña.' };
    }

    if (cleanEmail === DEMO_ADMIN.email && cleanPass === 'queca2026') {
      setUser(DEMO_ADMIN);
      try {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(DEMO_ADMIN));
      } catch {
        // Ignore storage write issues.
      }
      return { ok: true };
    }

    return {
      ok: false,
      error: 'Credenciales inválidas. Verificá tu email y contraseña.',
    };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage issues.
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      logout,
    }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
