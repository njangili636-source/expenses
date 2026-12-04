import { NextResponse } from "next/server";
import { createCategory, listCategories, resolveStoreContext } from "@/lib/store";

export async function GET(request: Request) {
  try {
    const ctx = await resolveStoreContext(request);
    const categories = await listCategories(ctx);
    return NextResponse.json({ categories, storageMode: ctx.storageMode });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch categories" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await resolveStoreContext(request);
    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const type = body.type;
    const color = typeof body.color === "string" ? body.color.trim() : "#10b981";
    const budget_limit =
      body.budget_limit !== undefined && body.budget_limit !== null && body.budget_limit !== ""
        ? Number(body.budget_limit)
        : null;

    if (!name) {
      return NextResponse.json({ error: "Category name is required." }, { status: 400 });
    }
    if (type !== "income" && type !== "expense") {
      return NextResponse.json(
        { error: "Type must be 'income' or 'expense'." },
        { status: 400 }
      );
    }

    const category = await createCategory(ctx, {
      name,
      type,
      color,
      budget_limit,
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create category" },
      { status: 500 }
    );
  }
}
