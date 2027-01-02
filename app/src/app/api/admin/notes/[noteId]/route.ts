import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  const { noteId } = await context.params;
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

  const { data: note } = await supabase
    .from("course_notes")
    .select("id, storage_path")
    .eq("id", noteId)
    .maybeSingle();

  if (!note) {
    return NextResponse.json({ error: "جزوه یافت نشد." }, { status: 404 });
  }

  if (note.storage_path) {
    await supabase.storage.from("protected-notes").remove([note.storage_path]);
  }

  const { error } = await supabase.from("course_notes").delete().eq("id", noteId);
  if (error) {
    return NextResponse.json({ error: "خطا در حذف جزوه." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
