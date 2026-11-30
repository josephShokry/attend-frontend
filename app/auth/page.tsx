"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import Script from "next/script";
import { ArrowLeft, CheckCheck } from "lucide-react";
import { request } from "../../lib/api";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
          renderButton: (element: HTMLElement, options: { theme: string; size: string; width: number; text: string }) => void;
        };
      };
    };
  }
}

type AuthResponse = { token: string };
type Mode = "login" | "signup";

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>("signup");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const googleButton = useRef<HTMLDivElement>(null);

  const completeSignIn = useCallback((token: string) => {
    localStorage.setItem("attend_token", token);
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") || "/app";
    window.location.assign(next.startsWith("/") && !next.startsWith("//") ? next : "/app");
  }, []);

  const signInWithGoogle = useCallback(async (credential: string) => {
    setBusy(true);
    setError("");
    try {
      const response = await request<AuthResponse>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
      });
      completeSignIn(response.token);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Google sign-in failed");
      setBusy(false);
    }
  }, [completeSignIn]);

  const initializeGoogle = useCallback(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || !window.google || !googleButton.current) return;
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: ({ credential }) => void signInWithGoogle(credential),
    });
    googleButton.current.replaceChildren();
    window.google.accounts.id.renderButton(googleButton.current, {
      theme: "outline",
      size: "large",
      width: Math.min(360, googleButton.current.clientWidth || 360),
      text: mode === "signup" ? "signup_with" : "signin_with",
    });
  }, [mode, signInWithGoogle]);

  useEffect(() => {
    initializeGoogle();
  }, [initializeGoogle]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await request<AuthResponse>(mode === "signup" ? "/auth/signup" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(values),
      });
      completeSignIn(response.token);
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Could not sign in");
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={initializeGoogle}
        />
      )}
      <header className="auth-nav">
        <Link className="brand" href="/">
          <span className="brand-mark"><CheckCheck size={18} /></span>
          attend<span className="brand-dot">.</span>
        </Link>
        <Link className="auth-back" href="/"><ArrowLeft size={15} /> Back</Link>
      </header>

      <section className="auth-card" aria-labelledby="auth-title">
        <span className="eyebrow">YOUR EVENTS, TOGETHER</span>
        <h1 id="auth-title">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button type="button" role="tab" aria-selected={mode === "signup"} onClick={() => setMode("signup")}>Sign up</button>
          <button type="button" role="tab" aria-selected={mode === "login"} onClick={() => setMode("login")}>Sign in</button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label>Name<input name="name" autoComplete="name" required maxLength={100} /></label>
          )}
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 8 : undefined} required /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-dark auth-submit" disabled={busy}>
            {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
          </button>
        </form>

        {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
          <>
            <div className="auth-divider"><span>or</span></div>
            <div ref={googleButton} className="google-signin" />
          </>
        )}
      </section>
    </main>
  );
}
