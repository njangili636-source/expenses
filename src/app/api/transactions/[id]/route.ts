import { NextResponse } from "next/server";
import { deleteTransaction, resolveStoreContext, updateTransaction } from "@/lib/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ctx = await resolveStoreContext(request);
    const body = await request.json();

    if (body.amount !== undefined) {
      const amt = Number(body.amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        return NextResponse.json(
          { error: "Amount must be a positive number." },
          { status: 400 }
        );
      }
    }

    const updated = await updateTransaction(ctx, id, {
      type: body.type,
      title: body.title,
      amount: body.amount !== undefined ? Number(body.amount) : undefined,
      category: body.category,
      notes: body.notes,
      payment_method: body.payment_method,
      transaction_date: body.transaction_date,
    });

    if (!updated) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    return NextResponse.json({ transaction: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update transaction" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ctx = await resolveStoreContext(request);
    const removed = await deleteTransaction(ctx, id);

    if (!removed) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete transaction" },
      { status: 500 }
    );
  }
}
