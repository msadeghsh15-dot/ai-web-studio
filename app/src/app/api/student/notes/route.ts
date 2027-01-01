import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const NoteSchema = z
  .object({
    sectionId: z.string().uuid(),
    noteMd: z.string().max(5000),
  })
  .strict();

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = NoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات یادداشت نامعتبر است." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("upsert_user_note", {
    p_section_id: parsed.data.sectionId,
    p_note_md: parsed.data.noteMd,
  });

  if (error) {
    console.error("[student/notes] RPC error:", error.code);
    return NextResponse.json({ error: "ذخیره یادداشت با خطا مواجه شد." }, { status: 400 });
  }

  return NextResponse.json(data);
}
