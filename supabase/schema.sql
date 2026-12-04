-- ExpenseTracker – Money Management System
-- Supabase PostgreSQL Schema, RLS Policies, Indexes & Monthly Report Views
-- Run this script in your Supabase Dashboard -> SQL Editor

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. Categories Table
-- ============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('income', 'expense')),
  color text not null default '#10b981',
  budget_limit numeric(12, 2) default null,
  created_at timestamptz not null default now(),
  unique (user_id, name, type)
);

-- ============================================================================
-- 2. Transactions Table (Income & Expenses)
-- ============================================================================
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  title text not null check (char_length(trim(title)) > 0),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'Other',
  notes text default '',
  payment_method text not null default 'Card',
  transaction_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast filtering & monthly report aggregation
create index if not exists idx_transactions_user_date
  on public.transactions (user_id, transaction_date desc);

create index if not exists idx_transactions_type
  on public.transactions (type);

create index if not exists idx_transactions_category
  on public.transactions (category);

-- Automatically maintain updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_transactions_updated_at on public.transactions;
create trigger set_transactions_updated_at
  before update on public.transactions
  for each row
  execute function public.handle_updated_at();

-- ============================================================================
-- 3. Row Level Security (RLS) Policies
-- ============================================================================
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

-- Categories policies: users can CRUD their own categories (or shared defaults where user_id is null)
drop policy if exists "Users can view own and default categories" on public.categories;
create policy "Users can view own and default categories"
  on public.categories for select
  using (auth.uid() = user_id or user_id is null);

drop policy if exists "Users can insert own categories" on public.categories;
create policy "Users can insert own categories"
  on public.categories for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own categories" on public.categories;
create policy "Users can update own categories"
  on public.categories for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own categories" on public.categories;
create policy "Users can delete own categories"
  on public.categories for delete
  using (auth.uid() = user_id);

-- Transactions policies: users can CRUD only their own transactions
drop policy if exists "Users can view own transactions" on public.transactions;
create policy "Users can view own transactions"
  on public.transactions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own transactions" on public.transactions;
create policy "Users can insert own transactions"
  on public.transactions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own transactions" on public.transactions;
create policy "Users can update own transactions"
  on public.transactions for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own transactions" on public.transactions;
create policy "Users can delete own transactions"
  on public.transactions for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 4. Monthly Reports SQL View
-- ============================================================================
create or replace view public.monthly_reports_view as
select
  user_id,
  to_char(transaction_date, 'YYYY-MM') as month,
  coalesce(sum(case when type = 'income' then amount else 0 end), 0)::numeric(12, 2) as total_income,
  coalesce(sum(case when type = 'expense' then amount else 0 end), 0)::numeric(12, 2) as total_expenses,
  (
    coalesce(sum(case when type = 'income' then amount else 0 end), 0) -
    coalesce(sum(case when type = 'expense' then amount else 0 end), 0)
  )::numeric(12, 2) as net_savings,
  count(*)::int as transaction_count
from public.transactions
group by user_id, to_char(transaction_date, 'YYYY-MM')
order by month desc;

-- ============================================================================
-- 5. Default Global Categories Seed (user_id = null)
-- ============================================================================
insert into public.categories (user_id, name, type, color, budget_limit)
values
  (null, 'Salary', 'income', '#10b981', null),
  (null, 'Freelance', 'income', '#06b6d4', null),
  (null, 'Investments', 'income', '#3b82f6', null),
  (null, 'Bonus', 'income', '#8b5cf6', null),
  (null, 'Other Income', 'income', '#14b8a6', null),
  (null, 'Housing & Rent', 'expense', '#ef4444', 1800.00),
  (null, 'Food & Dining', 'expense', '#f97316', 650.00),
  (null, 'Groceries', 'expense', '#f59e0b', 500.00),
  (null, 'Transportation', 'expense', '#eab308', 300.00),
  (null, 'Utilities & Internet', 'expense', '#6366f1', 250.00),
  (null, 'Shopping', 'expense', '#ec4899', 400.00),
  (null, 'Healthcare', 'expense', '#14b8a6', 250.00),
  (null, 'Entertainment', 'expense', '#a855f7', 200.00),
  (null, 'Subscriptions', 'expense', '#0ea5e9', 150.00),
  (null, 'Other Expense', 'expense', '#64748b', 200.00)
on conflict do nothing;
