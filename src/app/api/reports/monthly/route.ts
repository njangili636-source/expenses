import { NextResponse } from "next/server";
import { generateMonthlyReport } from "@/lib/reports";
import { listCategories, listTransactions, resolveStoreContext } from "@/lib/store";

export async function GET(request: Request) {
  try {
    const ctx = await resolveStoreContext(request);
    const { searchParams } = new URL(request.url);
    const requestedMonth = searchParams.get("month");

    const [transactions, categories] = await Promise.all([
      listTransactions(ctx),
      listCategories(ctx),
    ]);

    const report = generateMonthlyReport(
      transactions,
      categories,
      requestedMonth,
      ctx.storageMode
    );

    return NextResponse.json(report);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate monthly report" },
      { status: 500 }
    );
  }
}
