import { NextResponse } from "next/server";
import { getPublicSupabaseConfig, getServerSupabaseClient } from "@/lib/supabase";
import { resolveStoreContext } from "@/lib/store";
import { ApiStatus } from "@/types/finance";

export async function GET(request: Request) {
  const pub = getPublicSupabaseConfig();
  const ctx = await resolveStoreContext(request);

  let supabaseReachable = false;
  let message = "Running in Local Demo Mode (data persisted in data/expensetracker-db.json). Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to connect Supabase.";

  if (pub.configured) {
    try {
      const supabase = getServerSupabaseClient(ctx.accessToken);
      if (supabase) {
        const { error } = await supabase.from("categories").select("id").limit(1);
        if (!error) {
          supabaseReachable = true;
          message = ctx.userId
            ? `Connected to Supabase Postgres as ${ctx.userEmail || ctx.userId}`
            : "Connected to Supabase Postgres. Sign in or configure service/demo policy to sync personal transactions.";
        } else {
          message = `Supabase configured, but schema check returned: ${error.message}`;
        }
      }
    } catch (err) {
      message = `Supabase unreachable: ${err instanceof Error ? err.message : "Unknown error"}`;
    }
  }

  const body: ApiStatus = {
    ok: true,
    storageMode: ctx.storageMode,
    supabaseConfigured: pub.configured,
    supabaseReachable,
    supabaseUrl: pub.url,
    authenticatedUser: ctx.userId ? { id: ctx.userId, email: ctx.userEmail } : null,
    message,
  };

  return NextResponse.json(body);
}
