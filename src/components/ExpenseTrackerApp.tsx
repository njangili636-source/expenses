"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Code2,
  Database,
  Edit3,
  FileSpreadsheet,
  LayoutDashboard,
  ListFilter,
  PiggyBank,
  Plus,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  ApiStatus,
  Category,
  MonthlyReportResponse,
  Transaction,
  TransactionType,
} from "@/types/finance";
import { apiFetch, formatCurrency } from "@/lib/api-client";
import { formatMonthLabel } from "@/lib/reports";
import { ChartsSection } from "./ChartsSection";
import { TransactionModal } from "./TransactionModal";
import { MonthlyReportView } from "./MonthlyReportView";
import { SupabaseModal } from "./SupabaseModal";
import { ApiDocsView } from "./ApiDocsView";

type TabId = "overview" | "transactions" | "reports" | "api";

export function ExpenseTrackerApp() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [selectedMonth, setSelectedMonth] = useState<string>("2026-12");
  const [report, setReport] = useState<MonthlyReportResponse | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState<ApiStatus | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Transaction table filters
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAllMonthsInList, setShowAllMonthsInList] = useState<boolean>(false);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);

  const loadData = useCallback(async (monthToLoad: string) => {
    setError(null);
    try {
      const [statusRes, catRes, reportRes, txRes] = await Promise.all([
        apiFetch<ApiStatus>("/api/status"),
        apiFetch<{ categories: Category[] }>("/api/categories"),
        apiFetch<MonthlyReportResponse>(
          `/api/reports/monthly?month=${encodeURIComponent(monthToLoad)}`
        ),
        apiFetch<{ transactions: Transaction[] }>("/api/transactions"),
      ]);

      setStatus(statusRes);
      setCategories(catRes.categories);
      setReport(reportRes);
      setTransactions(txRes.transactions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load financial data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(selectedMonth);
  }, [selectedMonth, loadData]);

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.name, c.color);
    }
    return map;
  }, [categories]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (!showAllMonthsInList && !tx.transaction_date.startsWith(selectedMonth)) {
        return false;
      }
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (categoryFilter !== "all" && tx.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          tx.title.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          (tx.notes || "").toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    transactions,
    showAllMonthsInList,
    selectedMonth,
    typeFilter,
    categoryFilter,
    searchQuery,
  ]);

  async function handleDeleteTransaction(id: string) {
    try {
      await apiFetch(`/api/transactions/${id}`, { method: "DELETE" });
      await loadData(selectedMonth);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete transaction");
    }
  }

  function openNewTransaction() {
    setEditingTx(null);
    setTxModalOpen(true);
  }

  function openEditTransaction(tx: Transaction) {
    setEditingTx(tx);
    setTxModalOpen(true);
  }

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "transactions", label: "Transactions", icon: <ListFilter className="h-4 w-4" /> },
    { id: "reports", label: "Monthly Reports", icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: "api", label: "API & Supabase", icon: <Code2 className="h-4 w-4" /> },
  ];

  const availableMonths = report?.availableMonths || [selectedMonth];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 lg:flex">
      {/* Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#0c1220] p-5 lg:flex">
        <div className="space-y-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                ExpenseTracker
              </h1>
              <p className="text-[11px] text-slate-400">Money Management</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  activeTab === item.id
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Bottom Storage Status Card */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setSupabaseModalOpen(true)}
            className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-left transition hover:border-emerald-500/40"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Database className="h-3.5 w-3.5 text-emerald-400" />
                Database
              </span>
              <span
                className={`h-2 w-2 rounded-full ${
                  status?.storageMode === "supabase" ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {status?.storageMode === "supabase"
                ? status.authenticatedUser?.email || "Supabase Connected"
                : "Local Demo Mode — Click to connect Supabase"}
            </p>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/85 px-4 py-3.5 backdrop-blur-md sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 lg:hidden">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {navItems.find((n) => n.id === activeTab)?.label}
                </h2>
                <p className="hidden text-xs text-slate-400 sm:block">
                  Track income, control expenses, and analyze monthly cash flow
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Month Picker */}
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-transparent font-medium text-slate-200 focus:outline-none"
                >
                  {availableMonths.map((m) => (
                    <option key={m} value={m} className="bg-slate-900">
                      {formatMonthLabel(m)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setSupabaseModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white lg:hidden"
              >
                <Database className="h-3.5 w-3.5 text-emerald-400" />
                {status?.storageMode === "supabase" ? "Supabase" : "Demo"}
              </button>

              <button
                type="button"
                onClick={openNewTransaction}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <Plus className="h-4 w-4" />
                Add Transaction
              </button>
            </div>
          </div>

          {/* Mobile Nav Tabs */}
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  activeTab === item.id
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-slate-900 text-slate-400"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
          {error && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
              {error}
            </div>
          )}

          {loading || !report ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
                />
              ))}
            </div>
          ) : (
            <>
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* KPI Cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">
                          Total Net Balance
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                          <Wallet className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 text-2xl font-bold text-white tabular-nums">
                        {formatCurrency(report.allTimeTotals.balance)}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Across {report.allTimeTotals.transactionCount} recorded entries
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">
                          {report.currentMonthSummary.label} Income
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 text-2xl font-bold text-emerald-400 tabular-nums">
                        {formatCurrency(report.currentMonthSummary.income)}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        All-time: {formatCurrency(report.allTimeTotals.income)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">
                          {report.currentMonthSummary.label} Expenses
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                          <ArrowDownRight className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 text-2xl font-bold text-rose-400 tabular-nums">
                        {formatCurrency(report.currentMonthSummary.expenses)}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Top:{" "}
                        {report.currentMonthSummary.topExpenseCategory || "None yet"}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">
                          Monthly Savings Rate
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                          <PiggyBank className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 text-2xl font-bold text-white tabular-nums">
                        {report.currentMonthSummary.savingsRate}%
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Net:{" "}
                        <span
                          className={
                            report.currentMonthSummary.net >= 0
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }
                        >
                          {report.currentMonthSummary.net >= 0 ? "+" : ""}
                          {formatCurrency(report.currentMonthSummary.net)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Charts */}
                  <ChartsSection
                    report={report}
                    onSelectMonth={(m) => setSelectedMonth(m)}
                  />

                  {/* Recent Transactions Preview */}
                  <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-semibold text-white">
                          Recent Transactions ({formatMonthLabel(selectedMonth)})
                        </h3>
                        <p className="text-xs text-slate-400">
                          Latest income and expense entries for the selected month
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("transactions")}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        View All
                      </button>
                    </div>

                    <TransactionTable
                      rows={filteredTransactions.slice(0, 6)}
                      categoryColorMap={categoryColorMap}
                      onEdit={openEditTransaction}
                      onDelete={handleDeleteTransaction}
                    />
                  </div>
                </div>
              )}

              {activeTab === "transactions" && (
                <div className="space-y-4">
                  {/* Filters Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search title, category, notes..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-60 rounded-xl border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>

                      <select
                        value={typeFilter}
                        onChange={(e) =>
                          setTypeFilter(e.target.value as "all" | TransactionType)
                        }
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="all">All Types</option>
                        <option value="income">Income Only</option>
                        <option value="expense">Expenses Only</option>
                      </select>

                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="all">All Categories</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name} ({c.type})
                          </option>
                        ))}
                      </select>

                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={showAllMonthsInList}
                          onChange={(e) => setShowAllMonthsInList(e.target.checked)}
                          className="accent-emerald-500"
                        />
                        Show all months
                      </label>
                    </div>

                    <span className="text-xs text-slate-400">
                      Showing {filteredTransactions.length} transaction
                      {filteredTransactions.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg">
                    <TransactionTable
                      rows={filteredTransactions}
                      categoryColorMap={categoryColorMap}
                      onEdit={openEditTransaction}
                      onDelete={handleDeleteTransaction}
                    />
                  </div>
                </div>
              )}

              {activeTab === "reports" && (
                <MonthlyReportView
                  report={report}
                  onSelectMonth={(m) => setSelectedMonth(m)}
                />
              )}

              {activeTab === "api" && (
                <ApiDocsView onOpenSupabase={() => setSupabaseModalOpen(true)} />
              )}
            </>
          )}
        </main>
      </div>

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSaved={() => loadData(selectedMonth)}
        categories={categories}
        onCategoryCreated={(cat) => setCategories((prev) => [...prev, cat])}
        editingTransaction={editingTx}
      />

      <SupabaseModal
        open={supabaseModalOpen}
        onClose={() => setSupabaseModalOpen(false)}
        status={status}
        onRefresh={() => loadData(selectedMonth)}
      />
    </div>
  );
}

function TransactionTable({
  rows,
  categoryColorMap,
  onEdit,
  onDelete,
}: {
  rows: Transaction[];
  categoryColorMap: Map<string, string>;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        No transactions match the current filter.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
            <th className="pb-3 pr-4">Date</th>
            <th className="pb-3 pr-4">Title</th>
            <th className="pb-3 pr-4">Category</th>
            <th className="pb-3 pr-4">Method</th>
            <th className="pb-3 pr-4 text-right">Amount</th>
            <th className="pb-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {rows.map((tx) => {
            const color = categoryColorMap.get(tx.category) || "#64748b";
            const isIncome = tx.type === "income";
            return (
              <tr key={tx.id} className="group hover:bg-slate-800/35">
                <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-400 tabular-nums">
                  {tx.transaction_date}
                </td>
                <td className="py-3 pr-4">
                  <p className="font-medium text-slate-100">{tx.title}</p>
                  {tx.notes && (
                    <p className="max-w-xs truncate text-xs text-slate-400">{tx.notes}</p>
                  )}
                </td>
                <td className="whitespace-nowrap py-3 pr-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900 px-2.5 py-0.5 text-xs text-slate-200">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    {tx.category}
                  </span>
                </td>
                <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-400">
                  {tx.payment_method || "Card"}
                </td>
                <td
                  className={`whitespace-nowrap py-3 pr-4 text-right font-semibold tabular-nums ${
                    isIncome ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {isIncome ? "+" : "-"}
                  {formatCurrency(tx.amount)}
                </td>
                <td className="whitespace-nowrap py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(tx)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-sky-400"
                      title="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(tx.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
