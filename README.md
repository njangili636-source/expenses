# ExpenseTracker – Money Management System

Full-stack personal finance web application for tracking **income**, **expenses**, **monthly financial reports**, and **interactive cash flow charts**, powered by **Next.js App Router API routes** and **Supabase (PostgreSQL + Auth + RLS)**.

## Features

- **Income & Expense Management**: Add, edit, delete, search, and filter transactions by type, category, and month.
- **Interactive Charts** (`recharts`):
  - Monthly Income vs. Expenses Bar Chart (click any bar to switch months)
  - Category Expense Breakdown Donut Chart with percentages
  - Daily Cumulative Cash Flow Area Chart
  - Income Sources Distribution
- **Monthly Financial Reports**:
  - Month-over-month comparison cards (income delta, expense delta, net savings, savings rate)
  - Category Spending vs. Monthly Budget utilization table
  - Multi-month historical ledger
  - CSV export (`/api/reports/export`) & print-ready report view
- **Supabase Integration + Local Demo Mode**:
  - Ready-to-run PostgreSQL schema (`supabase/schema.sql`) with Row Level Security (RLS), indexes, default categories, and `monthly_reports_view`.
  - Built-in Supabase Email/Password Authentication UI.
  - Works out of the box in Local Demo Mode (`data/expensetracker-db.json`) before you add Supabase keys.

## REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/status` | Check Supabase configuration & connection status |
| `GET` | `/api/transactions` | List transactions (`?month=YYYY-MM&type=income\|expense&category=...&search=...`) |
| `POST` | `/api/transactions` | Create a new income or expense transaction |
| `PATCH` | `/api/transactions/[id]` | Update a transaction |
| `DELETE` | `/api/transactions/[id]` | Delete a transaction |
| `GET` | `/api/categories` | List categories & monthly budget limits |
| `POST` | `/api/categories` | Create a custom category |
| `GET` | `/api/reports/monthly?month=YYYY-MM` | Monthly report, trends, category breakdowns, daily cash flow |
| `GET` | `/api/reports/export?month=YYYY-MM` | Download CSV export |
| `POST` | `/api/seed` | Seed sample multi-month transactions |

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run locally right away (Local Demo Mode):
   ```bash
   npm run dev
   ```
3. Connect **Supabase**:
   - Create a project on [Supabase](https://supabase.com)
   - Run `supabase/schema.sql` in the **SQL Editor**
   - Copy `.env.example` to `.env.local` and set:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
     NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
     ```
   - Restart `npm run dev` and sign up / sign in via the **Database** modal in the app.
