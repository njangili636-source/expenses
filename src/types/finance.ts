export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  user_id?: string | null;
  type: TransactionType;
  title: string;
  amount: number;
  category: string;
  notes: string;
  payment_method: string;
  transaction_date: string; // YYYY-MM-DD
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  user_id?: string | null;
  name: string;
  type: TransactionType;
  color: string;
  budget_limit: number | null;
}

export interface MonthlySummary {
  month: string; // YYYY-MM
  label: string; // e.g., "Dec 2026"
  income: number;
  expenses: number;
  net: number;
  savingsRate: number;
  transactionCount: number;
  topExpenseCategory: string | null;
}

export interface CategoryBreakdown {
  category: string;
  type: TransactionType;
  amount: number;
  percentage: number;
  color: string;
  budget_limit: number | null;
  count: number;
}

export interface DailyCashFlowPoint {
  day: string; // "01".."31"
  date: string; // YYYY-MM-DD
  income: number;
  expenses: number;
  net: number;
  cumulative: number;
}

export interface MonthlyReportResponse {
  selectedMonth: string;
  availableMonths: string[];
  currentMonthSummary: MonthlySummary;
  previousMonthSummary: MonthlySummary | null;
  allTimeTotals: {
    income: number;
    expenses: number;
    balance: number;
    savingsRate: number;
    transactionCount: number;
  };
  monthlyTrend: MonthlySummary[];
  expenseByCategory: CategoryBreakdown[];
  incomeByCategory: CategoryBreakdown[];
  dailyCashFlow: DailyCashFlowPoint[];
  storageMode: "supabase" | "local-demo";
}

export interface ApiStatus {
  ok: boolean;
  storageMode: "supabase" | "local-demo";
  supabaseConfigured: boolean;
  supabaseReachable: boolean;
  supabaseUrl: string | null;
  authenticatedUser: { id: string; email?: string } | null;
  message: string;
}
