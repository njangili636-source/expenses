"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MonthlyReportResponse } from "@/types/finance";
import { formatCurrency } from "@/lib/api-client";

interface ChartsSectionProps {
  report: MonthlyReportResponse;
  onSelectMonth?: (month: string) => void;
}

export function ChartsSection({ report, onSelectMonth }: ChartsSectionProps) {
  const { monthlyTrend, expenseByCategory, incomeByCategory, dailyCashFlow } = report;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Income vs Expenses Monthly Trend */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg xl:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white">
              Income vs. Expenses Trend
            </h3>
            <p className="text-xs text-slate-400">
              Click any month bar to inspect its detailed report
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Income
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
              Expenses
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyTrend}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              onClick={(state) => {
                if (onSelectMonth && state?.activePayload?.[0]?.payload?.month) {
                  onSelectMonth(state.activePayload[0].payload.month);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "12px",
                  color: "#f8fafc",
                  fontSize: "12px",
                }}
                formatter={(value: number, name: string) => [
                  formatCurrency(value),
                  name === "income" ? "Income" : "Expenses",
                ]}
              />
              <Bar
                dataKey="income"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
                className="cursor-pointer"
              />
              <Bar
                dataKey="expenses"
                fill="#f43f5e"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
                className="cursor-pointer"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Expense Breakdown Donut */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg xl:col-span-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">
              Expense Breakdown
            </h3>
            <p className="text-xs text-slate-400">
              {report.currentMonthSummary.label} spending by category
            </p>
          </div>
          <span className="rounded-full bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-400 tabular-nums">
            {formatCurrency(report.currentMonthSummary.expenses)}
          </span>
        </div>

        {expenseByCategory.length === 0 ? (
          <div className="flex h-72 items-center justify-center text-sm text-slate-500">
            No expenses recorded for {report.currentMonthSummary.label}.
          </div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseByCategory}
                    dataKey="amount"
                    nameKey="category"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {expenseByCategory.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "12px",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {expenseByCategory.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 truncate text-slate-200">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.category}</span>
                    </span>
                    <span className="ml-2 shrink-0 font-medium text-slate-300 tabular-nums">
                      {item.percentage}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, item.percentage)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Daily Cumulative Cash Flow */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg xl:col-span-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white">
              Daily Cumulative Cash Flow
            </h3>
            <p className="text-xs text-slate-400">
              Net running balance progression across {report.currentMonthSummary.label}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${
              report.currentMonthSummary.net >= 0
                ? "bg-emerald-500/10 text-emerald-400"
                : "bg-rose-500/10 text-rose-400"
            }`}
          >
            Net: {report.currentMonthSummary.net >= 0 ? "+" : ""}
            {formatCurrency(report.currentMonthSummary.net)}
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyCashFlow} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="cashflowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="day"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                interval={2}
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `$${v >= 1000 || v <= -1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "12px",
                  color: "#f8fafc",
                  fontSize: "12px",
                }}
                labelFormatter={(day) => `${report.selectedMonth}-${day}`}
                formatter={(value: number, name: string) => [
                  formatCurrency(value),
                  name === "cumulative"
                    ? "Cumulative Net"
                    : name === "income"
                    ? "Day Income"
                    : "Day Expenses",
                ]}
              />
              <Area
                type="monotone"
                dataKey="cumulative"
                stroke="#38bdf8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#cashflowGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Income Sources */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/90 p-5 shadow-lg xl:col-span-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">Income Sources</h3>
            <p className="text-xs text-slate-400">
              {report.currentMonthSummary.label} inflows
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400 tabular-nums">
            {formatCurrency(report.currentMonthSummary.income)}
          </span>
        </div>

        {incomeByCategory.length === 0 ? (
          <div className="flex h-56 items-center justify-center text-sm text-slate-500">
            No income recorded for {report.currentMonthSummary.label}.
          </div>
        ) : (
          <div className="space-y-4">
            {incomeByCategory.map((item) => (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-200">{item.category}</span>
                  <span className="font-semibold text-emerald-400 tabular-nums">
                    {formatCurrency(item.amount)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, item.percentage)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{item.count} transaction{item.count === 1 ? "" : "s"}</span>
                  <span className="tabular-nums">{item.percentage}% of income</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
