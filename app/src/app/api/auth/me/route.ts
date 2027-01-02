import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { authenticated: false, role: null, email: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json(
    {
      authenticated: true,
      role: roleRow?.role ?? "student",
      email: user.email ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
