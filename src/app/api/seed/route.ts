import { NextResponse } from "next/server";
import { resolveStoreContext, seedSampleTransactions } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const ctx = await resolveStoreContext(request);
    const count = await seedSampleTransactions(ctx);
    return NextResponse.json({ seeded: true, count, storageMode: ctx.storageMode });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to seed sample transactions" },
      { status: 500 }
    );
  }
}
