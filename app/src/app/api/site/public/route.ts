import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createServerSupabase();

  const [settingsRes, announcementsRes] = await Promise.all([
    supabase.from("site_settings").select("key, value"),
    supabase
      .from("site_announcements")
      .select("id, title, body, variant, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const settings: Record<string, string> = {};
  for (const row of settingsRes.data ?? []) {
    settings[row.key] = row.value;
  }

  return NextResponse.json(
    {
      settings,
      announcements: announcementsRes.data ?? [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
