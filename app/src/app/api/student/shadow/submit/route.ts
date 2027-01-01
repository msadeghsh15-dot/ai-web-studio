import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const SubmitShadowSchema = z
  .object({
    courseId: z.string().uuid(),
    questionIds: z.array(z.string().uuid()).min(1).max(100),
    sessionKey: z.string().uuid(),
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
  const parsed = SubmitShadowSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات ثبت نتیجه مسابقه نامعتبر است." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("record_shadow_battle_attempt", {
    p_course_id: parsed.data.courseId,
    p_question_ids: parsed.data.questionIds,
    p_session_key: parsed.data.sessionKey,
  });

  if (error) {
    console.error("[student/shadow/submit] RPC error:", error.code);
    const msg =
      error.message?.includes("SHADOW_COOLDOWN_ACTIVE")
        ? "لطفاً ۲ دقیقه پیش از ثبت دور بعدی حریف سایه صبر کنید."
        : error.message?.includes("STUDENT_ROLE_REQUIRED")
          ? "ثبت رکورد کلاس فقط برای حساب دانشجویان فعال است."
          : "ثبت رکورد مسابقه با خطا مواجه شد.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json(data);
}
