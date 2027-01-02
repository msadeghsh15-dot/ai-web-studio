import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد شوید." }, { status: 401 });
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    return NextResponse.json({ error: "دسترسی فقط برای مدیر سایت مجاز است." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    assignmentId?: string;
    status?: "approved" | "rejected";
  };

  if (!body.assignmentId || (body.status !== "approved" && body.status !== "rejected")) {
    return NextResponse.json({ error: "اطلاعات ارسالی نامعتبر است." }, { status: 400 });
  }

  const { error } = await supabase
    .from("professor_courses")
    .update({ approval_status: body.status })
    .eq("id", body.assignmentId);

  if (error) {
    return NextResponse.json({ error: "خطا در تغییر وضعیت درس استاد." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
