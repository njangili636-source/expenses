import { NextResponse } from "next/server";
import { createTransaction, listTransactions, resolveStoreContext } from "@/lib/store";
import { TransactionType } from "@/types/finance";

export async function GET(request: Request) {
  try {
    const ctx = await resolveStoreContext(request);
    const { searchParams } = new URL(request.url);

    const typeParam = searchParams.get("type");
    const type =
      typeParam === "income" || typeParam === "expense" ? typeParam : "all";
    const category = searchParams.get("category") || "all";
    const month = searchParams.get("month") || undefined;
    const search = searchParams.get("search") || undefined;

    const transactions = await listTransactions(ctx, {
      type,
      category,
      month,
      search,
    });

    return NextResponse.json({
      transactions,
      count: transactions.length,
      storageMode: ctx.storageMode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await resolveStoreContext(request);
    const body = await request.json();

    const type: TransactionType = body.type;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const amount = Number(body.amount);
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const transaction_date =
      typeof body.transaction_date === "string" ? body.transaction_date.trim() : "";

    if (type !== "income" && type !== "expense") {
      return NextResponse.json(
        { error: "Invalid type. Must be 'income' or 'expense'." },
        { status: 400 }
      );
    }
    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number." },
        { status: 400 }
      );
    }
    if (!category) {
      return NextResponse.json({ error: "Category is required." }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(transaction_date)) {
      return NextResponse.json(
        { error: "Valid transaction_date (YYYY-MM-DD) is required." },
        { status: 400 }
      );
    }

    const created = await createTransaction(ctx, {
      type,
      title,
      amount,
      category,
      notes: typeof body.notes === "string" ? body.notes : "",
      payment_method:
        typeof body.payment_method === "string" ? body.payment_method : "Card",
      transaction_date,
    });

    return NextResponse.json({ transaction: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create transaction" },
      { status: 500 }
    );
  }
}
