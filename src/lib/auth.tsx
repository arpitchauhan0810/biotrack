import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

const LOCAL_GUEST_KEY = "biotrack_guest_local_mode";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  guestMode: boolean;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (email: string, password: string, fullName?: string) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(configured);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCAL_GUEST_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    const sb = getSupabaseClient();
    if (!sb) {
      setLoading(false);
      return;
    }

    let mounted = true;
    sb.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setLoading(false);
    }).catch(() => {
      if (mounted) setLoading(false);
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      if (nextSession) {
        setGuestMode(false);
        try {
          localStorage.removeItem(LOCAL_GUEST_KEY);
        } catch {
          /* ignore */
        }
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [configured]);

  const enterGuestMode = useCallback(() => {
    setGuestMode(true);
    try {
      localStorage.setItem(LOCAL_GUEST_KEY, "true");
    } catch {
      /* ignore */
    }
  }, []);

  const exitGuestMode = useCallback(() => {
    setGuestMode(false);
    try {
      localStorage.removeItem(LOCAL_GUEST_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const sb = getSupabaseClient();
    if (!sb) return { error: "Cloud auth is not configured yet." };
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    return { error: error ? error.message : null };
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string, fullName?: string) => {
    const sb = getSupabaseClient();
    if (!sb) return { error: "Cloud auth is not configured yet." };
    const { data, error } = await sb.auth.signUp({
      email: email.trim(),
      password,
      options: fullName?.trim() ? { data: { full_name: fullName.trim() } } : undefined,
    });
    if (error) return { error: error.message };
    return { error: null, needsConfirmation: !data.session };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) return { error: "Cloud auth is not configured yet." };
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    return { error: error ? error.message : null };
  }, []);

  const signOut = useCallback(async () => {
    const sb = getSupabaseClient();
    if (sb) {
      await sb.auth.signOut();
    }
    try {
      localStorage.removeItem("biotrack_last_user_id");
    } catch {
      /* ignore */
    }
    setSession(null);
    exitGuestMode();
  }, [exitGuestMode]);

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        session,
        user: session?.user ?? null,
        guestMode,
        enterGuestMode,
        exitGuestMode,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
