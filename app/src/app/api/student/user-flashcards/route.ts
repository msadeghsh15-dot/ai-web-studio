import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const UserFlashcardSchema = z
  .object({
    courseId: z.string().uuid(),
    frontText: z.string().trim().min(2).max(1000),
    backText: z.string().trim().min(2).max(2000),
    submitOfficial: z.boolean().default(false),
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
  const parsed = UserFlashcardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "روی کارت و پشت کارت باید حداقل ۲ کاراکتر باشند." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc("create_user_flashcard", {
    p_course_id: parsed.data.courseId,
    p_front_text: parsed.data.frontText,
    p_back_text: parsed.data.backText,
    p_submit_official: parsed.data.submitOfficial,
  });

  if (error) {
    console.error("[student/user-flashcards] RPC error:", error.code);
    return NextResponse.json({ error: "ثبت فلش‌کارت شخصی با خطا مواجه شد." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, id: data });
}
