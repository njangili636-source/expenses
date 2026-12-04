"use client";

import React, { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { Category, Transaction, TransactionType } from "@/types/finance";
import { apiFetch } from "@/lib/api-client";

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  categories: Category[];
  onCategoryCreated: (cat: Category) => void;
  editingTransaction?: Transaction | null;
}

const PAYMENT_METHODS = ["Card", "Bank Transfer", "Cash", "Digital Wallet", "Other"];

export function TransactionModal({
  open,
  onClose,
  onSaved,
  categories,
  onCategoryCreated,
  editingTransaction,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Card");
  const [transactionDate, setTransactionDate] = useState("2026-12-03");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatBudget, setNewCatBudget] = useState("");

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setShowNewCat(false);

    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setPaymentMethod(editingTransaction.payment_method || "Card");
      setTransactionDate(editingTransaction.transaction_date);
      setNotes(editingTransaction.notes || "");
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setType("expense");
      setTitle("");
      setAmount("");
      const firstExpense = categories.find((c) => c.type === "expense");
      setCategory(firstExpense?.name || "Food & Dining");
      setPaymentMethod("Card");
      setTransactionDate(today);
      setNotes("");
    }
  }, [open, editingTransaction, categories]);

  useEffect(() => {
    if (!open || editingTransaction) return;
    const valid = filteredCategories.some((c) => c.name === category);
    if (!valid && filteredCategories[0]) {
      setCategory(filteredCategories[0].name);
    }
  }, [type, open, editingTransaction, filteredCategories, category]);

  if (!open) return null;

  async function handleCreateCategory() {
    if (!newCatName.trim()) return;
    try {
      const palette =
        type === "income"
          ? ["#10b981", "#06b6d4", "#3b82f6", "#8b5cf6"]
          : ["#f97316", "#ec4899", "#ef4444", "#a855f7", "#14b8a6"];
      const color = palette[Math.floor(Math.random() * palette.length)];

      const res = await apiFetch<{ category: Category }>("/api/categories", {
        method: "POST",
        body: JSON.stringify({
          name: newCatName.trim(),
          type,
          color,
          budget_limit: newCatBudget ? Number(newCatBudget) : null,
        }),
      });
      onCategoryCreated(res.category);
      setCategory(res.category.name);
      setNewCatName("");
      setNewCatBudget("");
      setShowNewCat(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const numericAmount = Number(amount);
    if (!title.trim()) {
      setError("Please enter a transaction title.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid positive amount.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type,
        title: title.trim(),
        amount: numericAmount,
        category,
        payment_method: paymentMethod,
        transaction_date: transactionDate,
        notes: notes.trim(),
      };

      if (editingTransaction) {
        await apiFetch(`/api/transactions/${editingTransaction.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/transactions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save transaction");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0f172a] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {editingTransaction ? "Edit Transaction" : "New Transaction"}
            </h2>
            <p className="text-xs text-slate-400">
              Record an income or expense entry
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                type === "expense"
                  ? "bg-rose-500 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                type === "income"
                  ? "bg-emerald-500 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Income
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Title / Description
            </label>
            <input
              type="text"
              required
              placeholder={type === "income" ? "e.g., Monthly Salary" : "e.g., Grocery Shopping"}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Amount (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Date
              </label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Category</label>
                <button
                  type="button"
                  onClick={() => setShowNewCat((s) => !s)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
                >
                  <Plus className="h-3 w-3" />
                  New
                </button>
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {showNewCat && (
            <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-3 space-y-2.5">
              <p className="text-xs font-medium text-slate-300">
                Add Custom {type === "income" ? "Income" : "Expense"} Category
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Category name"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
                {type === "expense" && (
                  <input
                    type="number"
                    placeholder="Monthly budget (optional)"
                    value={newCatBudget}
                    onChange={(e) => setNewCatBudget(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewCat(false)}
                  className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateCategory}
                  className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-500"
                >
                  Create Category
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Notes (optional)
            </label>
            <textarea
              rows={2}
              placeholder="Add receipt info, vendor, or context..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingTransaction
                ? "Save Changes"
                : "Add Transaction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
