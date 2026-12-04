"use client";

import React from "react";
import { Download, Printer, TrendingDown, TrendingUp } from "lucide-react";
import { MonthlyReportResponse } from "@/types/finance";
import { formatCurrency } from "@/lib/api-client";

interface MonthlyReportViewProps {
  report: MonthlyReportResponse;
  onSelectMonth: (month: string) => void;
}

export function MonthlyReportView({ report, onSelectMonth }: MonthlyReportViewProps) {
  const { currentMonthSummary, previousMonthSummary, expenseByCategory, monthlyTrend } =
    report;

  const incomeDiff = previousMonthSummary
    ? currentMonthSummary.income - previousMonthSummary.income
    : null;
  const expenseDiff = previousMonthSummary
    ? currentMonthSummary.expenses - previousMonthSummary.expenses
    : null;

  function handleExportCsv() {
    window.open(`/api/reports/export?month=${encodeURIComponent(report.selectedMonth)}`, "_blank");
  }

  return (
    <div className="space-y-6">
      {/* Report Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Monthly Financial Report — {currentMonthSummary.label}
          </h2>
          <p className="text-xs text-slate-400">
            Income, expenses, category budget utilization, and month-over-month comparison
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-white"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            Export Month CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:text-white"
          >
            <Printer className="h-4 w-4 text-sky-400" />
            Print Report
          </button>
        </div>
      </div>

      {/* Month Comparison Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-4">
          <p className="text-xs text-slate-400">Monthly Income</p>
          <p className="mt-1 text-2xl font-bold text-emerald-400 tabular-nums">
            {formatCurrency(currentMonthSummary.income)}
          </p>
          {incomeDiff !== null && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-400">
              {incomeDiff >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
              )}
              <span>
                {incomeDiff >= 0 ? "+" : ""}
                {formatCurrency(incomeDiff)} vs {previousMonthSummary?.label}
              </span>
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-4">
          <p className="text-xs text-slate-400">Monthly Expenses</p>
          <p className="mt-1 text-2xl font-bold text-rose-400 tabular-nums">
            {formatCurrency(currentMonthSummary.expenses)}
          </p>
          {expenseDiff !== null && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-400">
              {expenseDiff <= 0 ? (
                <TrendingDown className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <TrendingUp className="h-3.5 w-3.5 text-rose-400" />
              )}
              <span>
                {expenseDiff >= 0 ? "+" : ""}
                {formatCurrency(expenseDiff)} vs {previousMonthSummary?.label}
              </span>
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-4">
          <p className="text-xs text-slate-400">Net Savings</p>
          <p
            className={`mt-1 text-2xl font-bold tabular-nums ${
              currentMonthSummary.net >= 0 ? "text-sky-400" : "text-rose-400"
            }`}
          >
            {currentMonthSummary.net >= 0 ? "+" : ""}
            {formatCurrency(currentMonthSummary.net)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {currentMonthSummary.transactionCount} total entries
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-4">
          <p className="text-xs text-slate-400">Savings Rate</p>
          <p className="mt-1 text-2xl font-bold text-white tabular-nums">
            {currentMonthSummary.savingsRate}%
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            Top spend: {currentMonthSummary.topExpenseCategory || "None"}
          </p>
        </div>
      </div>

      {/* Category Budget vs Actual */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5">
        <h3 className="mb-4 text-base font-semibold text-white">
          Category Spending &amp; Budget Status ({currentMonthSummary.label})
        </h3>
        {expenseByCategory.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No expenses recorded for this month yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-4">Category</th>
                  <th className="pb-3 pr-4">Transactions</th>
                  <th className="pb-3 pr-4 text-right">Spent</th>
                  <th className="pb-3 pr-4 text-right">Monthly Budget</th>
                  <th className="pb-3 pr-4">Utilization</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {expenseByCategory.map((row) => {
                  const budget = row.budget_limit;
                  const util = budget && budget > 0 ? Math.round((row.amount / budget) * 100) : null;
                  const over = util !== null && util > 100;
                  const near = util !== null && util >= 80 && util <= 100;

                  return (
                    <tr key={row.category} className="hover:bg-slate-800/30">
                      <td className="py-3 pr-4 font-medium text-slate-200">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          {row.category}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-400 tabular-nums">{row.count}</td>
                      <td className="py-3 pr-4 text-right font-semibold text-white tabular-nums">
                        {formatCurrency(row.amount)}
                      </td>
                      <td className="py-3 pr-4 text-right text-slate-400 tabular-nums">
                        {budget ? formatCurrency(budget) : "—"}
                      </td>
                      <td className="py-3 pr-4">
                        {util !== null ? (
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className={`h-full rounded-full ${
                                  over
                                    ? "bg-rose-500"
                                    : near
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                                }`}
                                style={{ width: `${Math.min(100, util)}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-400 tabular-nums">
                              {util}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">{row.percentage}% of spend</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {over ? (
                          <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-400">
                            Over Budget
                          </span>
                        ) : near ? (
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-400">
                            Near Limit
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                            On Track
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Multi-Month Historical Ledger */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5">
        <h3 className="mb-4 text-base font-semibold text-white">
          Multi-Month Performance Summary
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4">Month</th>
                <th className="pb-3 pr-4 text-right">Income</th>
                <th className="pb-3 pr-4 text-right">Expenses</th>
                <th className="pb-3 pr-4 text-right">Net Savings</th>
                <th className="pb-3 pr-4 text-right">Savings Rate</th>
                <th className="pb-3 pr-4">Top Expense</th>
                <th className="pb-3 text-right">Entries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {[...monthlyTrend].reverse().map((m) => {
                const isSelected = m.month === report.selectedMonth;
                return (
                  <tr
                    key={m.month}
                    onClick={() => onSelectMonth(m.month)}
                    className={`cursor-pointer transition ${
                      isSelected ? "bg-emerald-500/10" : "hover:bg-slate-800/40"
                    }`}
                  >
                    <td className="py-3 pr-4 font-medium text-white">
                      {m.label}
                      {isSelected && (
                        <span className="ml-2 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right font-medium text-emerald-400 tabular-nums">
                      {formatCurrency(m.income)}
                    </td>
                    <td className="py-3 pr-4 text-right font-medium text-rose-400 tabular-nums">
                      {formatCurrency(m.expenses)}
                    </td>
                    <td
                      className={`py-3 pr-4 text-right font-semibold tabular-nums ${
                        m.net >= 0 ? "text-sky-400" : "text-rose-400"
                      }`}
                    >
                      {m.net >= 0 ? "+" : ""}
                      {formatCurrency(m.net)}
                    </td>
                    <td className="py-3 pr-4 text-right text-slate-300 tabular-nums">
                      {m.savingsRate}%
                    </td>
                    <td className="py-3 pr-4 text-slate-400">
                      {m.topExpenseCategory || "—"}
                    </td>
                    <td className="py-3 text-right text-slate-400 tabular-nums">
                      {m.transactionCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
