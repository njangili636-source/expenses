import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Category, Transaction, TransactionType } from "@/types/finance";
import { DEFAULT_CATEGORIES, SEED_TRANSACTIONS } from "./seed";
import {
  extractBearerToken,
  getServerSupabaseClient,
  isSupabaseConfigured,
} from "./supabase";

interface LocalDatabase {
  categories: Category[];
  transactions: Transaction[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "expensetracker-db.json");

function createInitialDb(): LocalDatabase {
  const now = new Date().toISOString();
  const transactions: Transaction[] = SEED_TRANSACTIONS.map((tx, idx) => ({
    ...tx,
    id: `tx-seed-${idx + 1}`,
    user_id: "local-demo-user",
    created_at: now,
    updated_at: now,
  }));

  return {
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions,
  };
}

function readLocalDb(): LocalDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial = createInitialDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as LocalDatabase;
    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories : DEFAULT_CATEGORIES,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return createInitialDb();
  }
}

function writeLocalDb(db: LocalDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

export interface StoreAuthContext {
  storageMode: "supabase" | "local-demo";
  userId: string | null;
  userEmail?: string;
  accessToken: string | null;
}

export async function resolveStoreContext(request: Request): Promise<StoreAuthContext> {
  if (!isSupabaseConfigured()) {
    return {
      storageMode: "local-demo",
      userId: "local-demo-user",
      userEmail: "demo@expensetracker.local",
      accessToken: null,
    };
  }

  const accessToken = extractBearerToken(request);
  const supabase = getServerSupabaseClient(accessToken);

  if (accessToken && supabase) {
    const { data, error } = await supabase.auth.getUser(accessToken);
    if (!error && data.user) {
      return {
        storageMode: "supabase",
        userId: data.user.id,
        userEmail: data.user.email,
        accessToken,
      };
    }
  }

  return {
    storageMode: "supabase",
    userId: null,
    accessToken: null,
  };
}

export interface TransactionFilters {
  type?: TransactionType | "all";
  category?: string;
  month?: string; // YYYY-MM
  search?: string;
}

export async function listTransactions(
  ctx: StoreAuthContext,
  filters: TransactionFilters = {}
): Promise<Transaction[]> {
  let rows: Transaction[] = [];

  if (ctx.storageMode === "supabase") {
    const supabase = getServerSupabaseClient(ctx.accessToken);
    if (!supabase) throw new Error("Supabase client unavailable");

    let query = supabase
      .from("transactions")
      .select("*")
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (ctx.userId) {
      query = query.eq("user_id", ctx.userId);
    }
    if (filters.type && filters.type !== "all") {
      query = query.eq("type", filters.type);
    }
    if (filters.category && filters.category !== "all") {
      query = query.eq("category", filters.category);
    }
    if (filters.month && /^\d{4}-\d{2}$/.test(filters.month)) {
      const start = `${filters.month}-01`;
      const [y, m] = filters.month.split("-").map(Number);
      const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
      query = query.gte("transaction_date", start).lt("transaction_date", nextMonth);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Supabase query failed: ${error.message}`);
    }
    rows = (data || []).map((r) => ({
      ...r,
      amount: Number(r.amount),
      notes: r.notes || "",
      payment_method: r.payment_method || "Card",
    }));
  } else {
    const db = readLocalDb();
    rows = [...db.transactions].sort((a, b) => {
      if (a.transaction_date !== b.transaction_date) {
        return b.transaction_date.localeCompare(a.transaction_date);
      }
      return b.created_at.localeCompare(a.created_at);
    });

    if (filters.type && filters.type !== "all") {
      rows = rows.filter((t) => t.type === filters.type);
    }
    if (filters.category && filters.category !== "all") {
      rows = rows.filter((t) => t.category === filters.category);
    }
    if (filters.month && /^\d{4}-\d{2}$/.test(filters.month)) {
      rows = rows.filter((t) => t.transaction_date.startsWith(filters.month!));
    }
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.notes || "").toLowerCase().includes(q) ||
        (t.payment_method || "").toLowerCase().includes(q)
    );
  }

  return rows;
}

export interface CreateTransactionInput {
  type: TransactionType;
  title: string;
  amount: number;
  category: string;
  notes?: string;
  payment_method?: string;
  transaction_date: string;
}

export async function createTransaction(
  ctx: StoreAuthContext,
  input: CreateTransactionInput
): Promise<Transaction> {
  if (ctx.storageMode === "supabase") {
    const supabase = getServerSupabaseClient(ctx.accessToken);
    if (!supabase) throw new Error("Supabase client unavailable");

    const payload: Record<string, unknown> = {
      type: input.type,
      title: input.title.trim(),
      amount: Number(input.amount),
      category: input.category.trim(),
      notes: (input.notes || "").trim(),
      payment_method: (input.payment_method || "Card").trim(),
      transaction_date: input.transaction_date,
    };
    if (ctx.userId) {
      payload.user_id = ctx.userId;
    }

    const { data, error } = await supabase
      .from("transactions")
      .insert(payload)
      .select()
      .single();

    if (error) {
      throw new Error(`Supabase insert failed: ${error.message}`);
    }
    return {
      ...data,
      amount: Number(data.amount),
      notes: data.notes || "",
    };
  }

  const db = readLocalDb();
  const now = new Date().toISOString();
  const created: Transaction = {
    id: crypto.randomUUID(),
    user_id: "local-demo-user",
    type: input.type,
    title: input.title.trim(),
    amount: Number(input.amount),
    category: input.category.trim(),
    notes: (input.notes || "").trim(),
    payment_method: (input.payment_method || "Card").trim(),
    transaction_date: input.transaction_date,
    created_at: now,
    updated_at: now,
  };
  db.transactions.unshift(created);
  writeLocalDb(db);
  return created;
}

export async function updateTransaction(
  ctx: StoreAuthContext,
  id: string,
  updates: Partial<CreateTransactionInput>
): Promise<Transaction | null> {
  if (ctx.storageMode === "supabase") {
    const supabase = getServerSupabaseClient(ctx.accessToken);
    if (!supabase) throw new Error("Supabase client unavailable");

    const payload: Record<string, unknown> = {};
    if (updates.type !== undefined) payload.type = updates.type;
    if (updates.title !== undefined) payload.title = updates.title.trim();
    if (updates.amount !== undefined) payload.amount = Number(updates.amount);
    if (updates.category !== undefined) payload.category = updates.category.trim();
    if (updates.notes !== undefined) payload.notes = updates.notes.trim();
    if (updates.payment_method !== undefined) payload.payment_method = updates.payment_method.trim();
    if (updates.transaction_date !== undefined) payload.transaction_date = updates.transaction_date;

    let query = supabase.from("transactions").update(payload).eq("id", id);
    if (ctx.userId) {
      query = query.eq("user_id", ctx.userId);
    }

    const { data, error } = await query.select().single();
    if (error) {
      throw new Error(`Supabase update failed: ${error.message}`);
    }
    return data ? { ...data, amount: Number(data.amount), notes: data.notes || "" } : null;
  }

  const db = readLocalDb();
  const index = db.transactions.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const existing = db.transactions[index];
  const updated: Transaction = {
    ...existing,
    ...updates,
    title: updates.title !== undefined ? updates.title.trim() : existing.title,
    amount: updates.amount !== undefined ? Number(updates.amount) : existing.amount,
    category: updates.category !== undefined ? updates.category.trim() : existing.category,
    notes: updates.notes !== undefined ? updates.notes.trim() : existing.notes,
    payment_method:
      updates.payment_method !== undefined
        ? updates.payment_method.trim()
        : existing.payment_method,
    updated_at: new Date().toISOString(),
  };
  db.transactions[index] = updated;
  writeLocalDb(db);
  return updated;
}

export async function deleteTransaction(ctx: StoreAuthContext, id: string): Promise<boolean> {
  if (ctx.storageMode === "supabase") {
    const supabase = getServerSupabaseClient(ctx.accessToken);
    if (!supabase) throw new Error("Supabase client unavailable");

    let query = supabase.from("transactions").delete().eq("id", id);
    if (ctx.userId) {
      query = query.eq("user_id", ctx.userId);
    }

    const { error } = await query;
    if (error) {
      throw new Error(`Supabase delete failed: ${error.message}`);
    }
    return true;
  }

  const db = readLocalDb();
  const initialLen = db.transactions.length;
  db.transactions = db.transactions.filter((t) => t.id !== id);
  if (db.transactions.length === initialLen) return false;
  writeLocalDb(db);
  return true;
}

export async function listCategories(ctx: StoreAuthContext): Promise<Category[]> {
  if (ctx.storageMode === "supabase") {
    const supabase = getServerSupabaseClient(ctx.accessToken);
    if (!supabase) return DEFAULT_CATEGORIES;

    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("type", { ascending: true })
      .order("name", { ascending: true });

    if (error || !data || data.length === 0) {
      return DEFAULT_CATEGORIES;
    }

    return data.map((c) => ({
      ...c,
      budget_limit: c.budget_limit !== null ? Number(c.budget_limit) : null,
    }));
  }

  const db = readLocalDb();
  return db.categories;
}

export async function createCategory(
  ctx: StoreAuthContext,
  input: { name: string; type: TransactionType; color: string; budget_limit?: number | null }
): Promise<Category> {
  if (ctx.storageMode === "supabase") {
    const supabase = getServerSupabaseClient(ctx.accessToken);
    if (!supabase) throw new Error("Supabase client unavailable");

    const payload: Record<string, unknown> = {
      name: input.name.trim(),
      type: input.type,
      color: input.color || "#10b981",
      budget_limit: input.budget_limit ?? null,
    };
    if (ctx.userId) payload.user_id = ctx.userId;

    const { data, error } = await supabase
      .from("categories")
      .insert(payload)
      .select()
      .single();

    if (error) {
      throw new Error(`Supabase category insert failed: ${error.message}`);
    }
    return data;
  }

  const db = readLocalDb();
  const created: Category = {
    id: crypto.randomUUID(),
    user_id: "local-demo-user",
    name: input.name.trim(),
    type: input.type,
    color: input.color || "#10b981",
    budget_limit: input.budget_limit ?? null,
  };
  db.categories.push(created);
  writeLocalDb(db);
  return created;
}

export async function seedSampleTransactions(ctx: StoreAuthContext): Promise<number> {
  if (ctx.storageMode === "supabase") {
    const supabase = getServerSupabaseClient(ctx.accessToken);
    if (!supabase) throw new Error("Supabase client unavailable");

    const payload = SEED_TRANSACTIONS.map((tx) => ({
      ...tx,
      ...(ctx.userId ? { user_id: ctx.userId } : {}),
    }));

    const { data, error } = await supabase.from("transactions").insert(payload).select("id");
    if (error) {
      throw new Error(`Supabase seed failed: ${error.message}`);
    }
    return data?.length || 0;
  }

  const fresh = createInitialDb();
  writeLocalDb(fresh);
  return fresh.transactions.length;
}
