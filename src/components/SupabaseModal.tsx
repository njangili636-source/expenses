"use client";

import React, { useState } from "react";
import { Check, Copy, Database, LogOut, Sparkles, X } from "lucide-react";
import { ApiStatus } from "@/types/finance";
import { getBrowserSupabaseClient } from "@/lib/supabase";
import { apiFetch } from "@/lib/api-client";

interface SupabaseModalProps {
  open: boolean;
  onClose: () => void;
  status: ApiStatus | null;
  onRefresh: () => void;
}

const ENV_SNIPPET = `NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key`;

export function SupabaseModal({
  open,
  onClose,
  status,
  onRefresh,
}: SupabaseModalProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const supabase = getBrowserSupabaseClient();

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setFeedback(null);

    try {
      if (authMode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setFeedback("Account created! Check your inbox if email confirmation is enabled, or sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setFeedback("Signed in to Supabase!");
        onRefresh();
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setFeedback("Signed out.");
    onRefresh();
  }

  async function handleSeed() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{ count: number }>("/api/seed", { method: "POST" });
      setFeedback(`Loaded ${res.count} sample transactions!`);
      onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to seed sample data");
    } finally {
      setBusy(false);
    }
  }

  function copyEnv() {
    navigator.clipboard.writeText(ENV_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-800 bg-[#0f172a] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                Supabase &amp; Storage Settings
              </h2>
              <p className="text-xs text-slate-400">
                PostgreSQL persistence, Row Level Security, and Auth
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Status Card */}
        <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Current Connection
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                status?.storageMode === "supabase"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {status?.storageMode === "supabase" ? "Supabase Live" : "Local Demo Mode"}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {status?.message || "Checking backend status..."}
          </p>
        </div>

        {/* If Supabase is configured, show Auth & Seed controls */}
        {status?.supabaseConfigured ? (
          <div className="space-y-4">
            {status.authenticatedUser ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div>
                  <p className="text-xs text-emerald-300">Signed in as</p>
                  <p className="text-sm font-semibold text-white">
                    {status.authenticatedUser.email || status.authenticatedUser.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuth} className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Supabase User Authentication
                  </h3>
                  <div className="flex rounded-lg bg-slate-950 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setAuthMode("signin")}
                      className={`rounded-md px-2.5 py-1 ${
                        authMode === "signin" ? "bg-emerald-500 text-slate-950 font-semibold" : "text-slate-400"
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode("signup")}
                      className={`rounded-md px-2.5 py-1 ${
                        authMode === "signup" ? "bg-emerald-500 text-slate-950 font-semibold" : "text-slate-400"
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>
                </div>
                <input
                  type="email"
                  required
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="password"
                  required
                  placeholder="Password (min 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {busy ? "Working..." : authMode === "signin" ? "Sign In with Supabase" : "Create Account"}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-300">
            <p className="font-semibold text-white">
              How to Connect Your Live Supabase Project:
            </p>
            <ol className="list-decimal space-y-2 pl-4 leading-relaxed">
              <li>
                Create a free project on Supabase and run{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">
                  supabase/schema.sql
                </code>{" "}
                in the Supabase SQL Editor.
              </li>
              <li>
                Copy{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">
                  .env.example
                </code>{" "}
                to{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">
                  .env.local
                </code>{" "}
                and add your Project URL &amp; Anon Key:
              </li>
            </ol>

            <div className="relative rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
              <pre className="overflow-x-auto">{ENV_SNIPPET}</pre>
              <button
                type="button"
                onClick={copyEnv}
                className="absolute right-2 top-2 rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
                title="Copy snippet"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="text-slate-400">
              3. Restart the dev server (<code className="text-slate-200">npm run dev</code>) and sign in above.
            </p>
          </div>
        )}

        {feedback && (
          <div className="mt-4 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-200">
            {feedback}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={handleSeed}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:text-white disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            {status?.storageMode === "supabase" ? "Seed Sample Data into Supabase" : "Reset Demo Sample Data"}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
