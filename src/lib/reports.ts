import {
  Category,
  CategoryBreakdown,
  DailyCashFlowPoint,
  MonthlyReportResponse,
  MonthlySummary,
  Transaction,
  TransactionType,
} from "@/types/finance";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function getDefaultCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function summarizeMonth(monthKey: string, txs: Transaction[]): MonthlySummary {
  let income = 0;
  let expenses = 0;
  const expenseMap = new Map<string, number>();

  for (const tx of txs) {
    if (tx.type === "income") {
      income += tx.amount;
    } else {
      expenses += tx.amount;
      expenseMap.set(tx.category, (expenseMap.get(tx.category) || 0) + tx.amount);
    }
  }

  let topExpenseCategory: string | null = null;
  let maxExpense = 0;
  for (const [cat, total] of expenseMap.entries()) {
    if (total > maxExpense) {
      maxExpense = total;
      topExpenseCategory = cat;
    }
  }

  const net = income - expenses;
  const savingsRate = income > 0 ? Math.round(((income - expenses) / income) * 1000) / 10 : 0;

  return {
    month: monthKey,
    label: formatMonthLabel(monthKey),
    income: round2(income),
    expenses: round2(expenses),
    net: round2(net),
    savingsRate,
    transactionCount: txs.length,
    topExpenseCategory,
  };
}

function buildCategoryBreakdown(
  txs: Transaction[],
  categories: Category[],
  type: TransactionType
): CategoryBreakdown[] {
  const filtered = txs.filter((t) => t.type === type);
  const total = filtered.reduce((acc, t) => acc + t.amount, 0);

  const grouped = new Map<string, { amount: number; count: number }>();
  for (const tx of filtered) {
    const prev = grouped.get(tx.category) || { amount: 0, count: 0 };
    grouped.set(tx.category, {
      amount: prev.amount + tx.amount,
      count: prev.count + 1,
    });
  }

  const catLookup = new Map(categories.filter((c) => c.type === type).map((c) => [c.name, c]));
  const fallbackColors = ["#10b981", "#3b82f6", "#f97316", "#ec4899", "#8b5cf6", "#eab308", "#14b8a6"];

  return Array.from(grouped.entries())
    .map(([category, stats], idx) => {
      const meta = catLookup.get(category);
      return {
        category,
        type,
        amount: round2(stats.amount),
        percentage: total > 0 ? Math.round((stats.amount / total) * 1000) / 10 : 0,
        color: meta?.color || fallbackColors[idx % fallbackColors.length],
        budget_limit: meta?.budget_limit ?? null,
        count: stats.count,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

function buildDailyCashFlow(monthKey: string, monthTxs: Transaction[]): DailyCashFlowPoint[] {
  const [year, month] = monthKey.split("-").map(Number);
  if (!year || !month) return [];

  const daysInMonth = new Date(year, month, 0).getDate();
  const byDay = new Map<string, { income: number; expenses: number }>();

  for (const tx of monthTxs) {
    const dayStr = tx.transaction_date.slice(8, 10);
    const prev = byDay.get(dayStr) || { income: 0, expenses: 0 };
    if (tx.type === "income") prev.income += tx.amount;
    else prev.expenses += tx.amount;
    byDay.set(dayStr, prev);
  }

  const points: DailyCashFlowPoint[] = [];
  let cumulative = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const day = String(d).padStart(2, "0");
    const date = `${monthKey}-${day}`;
    const stats = byDay.get(day) || { income: 0, expenses: 0 };
    const net = stats.income - stats.expenses;
    cumulative += net;

    points.push({
      day,
      date,
      income: round2(stats.income),
      expenses: round2(stats.expenses),
      net: round2(net),
      cumulative: round2(cumulative),
    });
  }

  return points;
}

export function generateMonthlyReport(
  transactions: Transaction[],
  categories: Category[],
  requestedMonth: string | null,
  storageMode: "supabase" | "local-demo"
): MonthlyReportResponse {
  const monthBuckets = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const m = tx.transaction_date.slice(0, 7);
    if (!monthBuckets.has(m)) monthBuckets.set(m, []);
    monthBuckets.get(m)!.push(tx);
  }

  const fallbackMonth = getDefaultCurrentMonth();
  const availableMonths = Array.from(new Set([...monthBuckets.keys(), fallbackMonth])).sort((a, b) =>
    b.localeCompare(a)
  );

  const selectedMonth =
    requestedMonth && /^\d{4}-\d{2}$/.test(requestedMonth)
      ? requestedMonth
      : availableMonths[0] || fallbackMonth;

  if (!monthBuckets.has(selectedMonth)) {
    monthBuckets.set(selectedMonth, []);
  }

  const sortedAscMonths = Array.from(monthBuckets.keys()).sort((a, b) => a.localeCompare(b));
  const monthlyTrend = sortedAscMonths
    .slice(-12)
    .map((m) => summarizeMonth(m, monthBuckets.get(m) || []));

  const selectedMonthTxs = monthBuckets.get(selectedMonth) || [];
  const currentMonthSummary = summarizeMonth(selectedMonth, selectedMonthTxs);

  const selectedIdx = sortedAscMonths.indexOf(selectedMonth);
  const prevMonthKey = selectedIdx > 0 ? sortedAscMonths[selectedIdx - 1] : null;
  const previousMonthSummary = prevMonthKey
    ? summarizeMonth(prevMonthKey, monthBuckets.get(prevMonthKey) || [])
    : null;

  let allIncome = 0;
  let allExpenses = 0;
  for (const tx of transactions) {
    if (tx.type === "income") allIncome += tx.amount;
    else allExpenses += tx.amount;
  }
  const allBalance = allIncome - allExpenses;

  return {
    selectedMonth,
    availableMonths,
    currentMonthSummary,
    previousMonthSummary,
    allTimeTotals: {
      income: round2(allIncome),
      expenses: round2(allExpenses),
      balance: round2(allBalance),
      savingsRate: allIncome > 0 ? Math.round(((allIncome - allExpenses) / allIncome) * 1000) / 10 : 0,
      transactionCount: transactions.length,
    },
    monthlyTrend,
    expenseByCategory: buildCategoryBreakdown(selectedMonthTxs, categories, "expense"),
    incomeByCategory: buildCategoryBreakdown(selectedMonthTxs, categories, "income"),
    dailyCashFlow: buildDailyCashFlow(selectedMonth, selectedMonthTxs),
    storageMode,
  };
}

export function transactionsToCsv(transactions: Transaction[]): string {
  const headers = [
    "Date",
    "Type",
    "Title",
    "Category",
    "Amount",
    "Payment Method",
    "Notes",
  ];
  const escape = (val: string | number) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((t) =>
    [
      t.transaction_date,
      t.type,
      t.title,
      t.category,
      t.amount.toFixed(2),
      t.payment_method,
      t.notes || "",
    ]
      .map(escape)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
