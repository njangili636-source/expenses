"use client";

import React, { useState } from "react";
import { Play, Terminal } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface EndpointSpec {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  description: string;
  testUrl?: string;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    method: "GET",
    path: "/api/status",
    description: "Check Supabase connectivity, storage mode, and authenticated user.",
    testUrl: "/api/status",
  },
  {
    method: "GET",
    path: "/api/transactions?month=2026-12&type=all",
    description: "List income & expense transactions with optional month, type, category, and search filters.",
    testUrl: "/api/transactions",
  },
  {
    method: "POST",
    path: "/api/transactions",
    description: "Create a new income or expense record in Supabase (or local store).",
  },
  {
    method: "PATCH",
    path: "/api/transactions/[id]",
    description: "Update an existing transaction's amount, category, date, or notes.",
  },
  {
    method: "DELETE",
    path: "/api/transactions/[id]",
    description: "Delete a transaction by ID.",
  },
  {
    method: "GET",
    path: "/api/categories",
    description: "List all income & expense categories including monthly budget limits.",
    testUrl: "/api/categories",
  },
  {
    method: "POST",
    path: "/api/categories",
    description: "Create a custom income or expense category with optional budget limit.",
  },
  {
    method: "GET",
    path: "/api/reports/monthly?month=2026-12",
    description: "Generate monthly summary, 12-month trends, category breakdown, and daily cash flow.",
    testUrl: "/api/reports/monthly?month=2026-12",
  },
  {
    method: "GET",
    path: "/api/reports/export?month=2026-12",
    description: "Download monthly (or all-time) transactions as a CSV spreadsheet.",
  },
];

const METHOD_BADGE: Record<EndpointSpec["method"], string> = {
  GET: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  POST: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  PATCH: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  DELETE: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

export function ApiDocsView({ onOpenSupabase }: { onOpenSupabase: () => void }) {
  const [activeResponse, setActiveResponse] = useState<string | null>(null);
  const [activeEndpoint, setActiveEndpoint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function runTest(url: string) {
    setLoading(true);
    setActiveEndpoint(url);
    try {
      const data = await apiFetch<unknown>(url);
      setActiveResponse(JSON.stringify(data, null, 2));
    } catch (err) {
      setActiveResponse(
        JSON.stringify({ error: err instanceof Error ? err.message : "Request failed" }, null, 2)
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5">
        <div>
          <h2 className="text-lg font-semibold text-white">
            REST API &amp; Supabase Architecture
          </h2>
          <p className="text-xs text-slate-400">
            Full-stack Next.js App Router API endpoints backed by PostgreSQL on Supabase
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSupabase}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
        >
          Configure Supabase Connection
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {ENDPOINTS.map((ep) => (
            <div
              key={ep.method + ep.path}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${METHOD_BADGE[ep.method]}`}
                  >
                    {ep.method}
                  </span>
                  <code className="font-mono text-xs text-slate-100">{ep.path}</code>
                </div>
                <p className="text-xs text-slate-400">{ep.description}</p>
              </div>

              {ep.testUrl && (
                <button
                  type="button"
                  onClick={() => runTest(ep.testUrl!)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:text-white"
                >
                  <Play className="h-3 w-3 text-emerald-400" />
                  Test Live
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0b1120] p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Terminal className="h-4 w-4 text-emerald-400" />
              <span>{activeEndpoint || "Live JSON Inspector"}</span>
            </div>
            {loading && <span className="text-[11px] text-emerald-400">Fetching...</span>}
          </div>
          <pre className="max-h-[480px] overflow-auto font-mono text-[11px] leading-relaxed text-emerald-300">
            {activeResponse ||
              '// Click "Test Live" on any GET endpoint to inspect the real API response.'}
          </pre>
        </div>
      </div>
    </div>
  );
}
