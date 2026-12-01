"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  onIdTokenChanged,
  type User,
  type Unsubscribe,
} from "firebase/auth";

import {
  getFirebaseAuth,
} from "../lib/firebase/client";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string | null;
}

const AuthContext =
  createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: Unsubscribe | undefined;

    async function initializeAuth() {
      try {
        await Promise.resolve();

        if (!active) return;

        unsubscribe = onIdTokenChanged(
          getFirebaseAuth(),

          (currentUser) => {
            if (!active) return;

            setUser(currentUser);
            setLoading(false);
            setError(null);
          },

          () => {
            if (!active) return;

            setUser(null);
            setLoading(false);
            setError("Authentication unavailable");
          },
        );
      } catch {
        if (!active) return;

        setUser(null);
        setLoading(false);
        setError(
          "Authentication configuration unavailable"
        );
      }
    }

    void initializeAuth();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, error }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return context;
}
