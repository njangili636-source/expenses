import { NextResponse } from "next/server";
import { transactionsToCsv } from "@/lib/reports";
import { listTransactions, resolveStoreContext } from "@/lib/store";

export async function GET(request: Request) {
  try {
    const ctx = await resolveStoreContext(request);
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month") || undefined;

    const transactions = await listTransactions(ctx, { month });
    const csv = transactionsToCsv(transactions);
    const filename = month ? `expensetracker-${month}.csv` : "expensetracker-all.csv";

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to export CSV" },
      { status: 500 }
    );
  }
}
