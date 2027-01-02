import React, { useState } from "react";
import { Dna, Mail, Lock, User, ArrowRight, ShieldCheck, Loader2, Cloud } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Field } from "@/components/common/ui";

export function AuthGate() {
  const { signInWithEmail, signUpWithEmail, signInWithGoogle, enterGuestMode } = useAuth();
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!email.trim() || password.length < 6) {
      setError("Enter a valid email and a password of at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signin") {
        const res = await signInWithEmail(email, password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUpWithEmail(email, password, fullName);
        if (res.error) setError(res.error);
        else if (res.needsConfirmation) {
          setMessage("Account created! Check your email inbox to confirm your address, then sign in.");
          setMode("signin");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-clip bg-background px-4 py-10">
      <div className="bt-ambient-mesh no-print" aria-hidden="true">
        <div className="bt-orb bt-orb-1" />
        <div className="bt-orb bt-orb-2" />
        <div className="bt-orb bt-orb-3" />
      </div>

      <div className="panel-hero bt-enter relative z-10 w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div
            className="bt-float flex h-12 w-12 items-center justify-center rounded-2xl text-white"
            style={{
              background: "linear-gradient(135deg, #14b8a6 0%, #06b6d4 52%, #6366f1 100%)",
              boxShadow: "0 10px 26px -8px rgba(20, 184, 166, 0.7), inset 0 1px 0 0 rgba(255,255,255,0.35)",
            }}
          >
            <Dna className="h-6 w-6" />
          </div>
          <div>
            <p className="label-mono" style={{ color: "var(--accent-teal-text)" }}>
              BioTrack · Academic &amp; Research Ledger
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {mode === "signup" ? "Create your personal account" : "Welcome back"}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Stay signed in automatically across visits and sync your academic tracker across phone &amp; laptop.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 rounded-xl border border-border bg-secondary p-1 text-xs">
          <button
            type="button"
            onClick={() => { setMode("signup"); setError(null); setMessage(null); }}
            className={`min-h-[38px] rounded-lg font-medium ${mode === "signup" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => { setMode("signin"); setError(null); setMessage(null); }}
            className={`min-h-[38px] rounded-lg font-medium ${mode === "signin" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <Field label="Full name" required>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  className="field-input pl-9"
                  required
                  placeholder="e.g. Arpit Chauhan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            </Field>
          )}
          <Field label="Email address" required>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                required
                autoComplete="email"
                className="field-input pl-9"
                placeholder="you@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </Field>
          <Field label="Password" required hint={mode === "signup" ? "Minimum 6 characters. Your session stays active automatically." : undefined}>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className="field-input pl-9"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </Field>

          {error && (
            <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-rose-400">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-primary">
              {message}
            </p>
          )}

          <button type="submit" className="btn-primary min-h-[44px] w-full" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            {mode === "signup" ? "Create Account & Personalize" : "Sign In"}
          </button>
        </form>

        <button
          type="button"
          className="btn-secondary min-h-[42px] w-full text-xs"
          onClick={async () => {
            setError(null);
            const res = await signInWithGoogle();
            if (res.error) setError(res.error);
          }}
        >
          <Cloud className="h-4 w-4 text-primary" /> Continue with Google
        </button>

        <div className="hairline pt-4 flex flex-col items-center gap-2 text-center">
          <button
            type="button"
            className="text-xs font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
            onClick={enterGuestMode}
          >
            Continue on this device without an account →
          </button>
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground/80">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Owner-only encrypted Row Level Security (RLS) via Supabase
          </p>
        </div>
      </div>
    </div>
  );
}
